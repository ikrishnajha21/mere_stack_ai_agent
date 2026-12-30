const mongoose = require("mongoose");
const Task = require("../models/Task");
const TaskProposal = require("../models/TaskProposal");
const { generateTaskProposal } = require("../services/ollamaService");

const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const CATEGORIES = ["Intelligence", "Engineering", "Personal", "System"];

const getDateInTimeZone = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const createProposal = async (req, res) => {
  const requestText = req.body?.requestText;
  const timeZone = req.body?.timeZone;
  if (
    typeof requestText !== "string" ||
    !requestText.trim() ||
    requestText.trim().length > 1000
  ) {
    return res.status(400).json({
      success: false,
      message: "Describe the task in 1 to 1000 characters.",
    });
  }
  if (typeof timeZone !== "string" || timeZone.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid IANA time zone.",
    });
  }

  let referenceDate;
  try {
    referenceDate = getDateInTimeZone(new Date(), timeZone);
  } catch {
    return res.status(400).json({
      success: false,
      message: "Provide a valid IANA time zone.",
    });
  }

  let rawProposal;
  try {
    rawProposal = await generateTaskProposal({
      requestText: requestText.trim(),
      timeZone,
      referenceDate,
    });
  } catch (error) {
    console.error("Interpret Task Request Error:", error.message);
    return res.status(503).json({
      success: false,
      message: "Unable to prepare a task proposal. Check that Ollama is available and try again.",
    });
  }

  let parsed;
  try {
    parsed = JSON.parse(rawProposal);
  } catch {
    return res.status(502).json({
      success: false,
      message: "The AI returned an invalid proposal. Please revise the request and try again.",
    });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return res.status(502).json({
      success: false,
      message: "The AI returned an invalid proposal. Please revise the request and try again.",
    });
  }
  if (typeof parsed.title !== "string" || !parsed.title.trim()) {
    return res.status(200).json({
      success: true,
      proposal: null,
      clarificationQuestion:
        typeof parsed.clarificationQuestion === "string" &&
        parsed.clarificationQuestion.trim()
          ? parsed.clarificationQuestion.trim().slice(0, 300)
          : "What should the task be called?",
    });
  }
  if (parsed.title.trim().length > 160) {
    return res.status(502).json({
      success: false,
      message: "The AI proposed an invalid task title. Please revise the request.",
    });
  }
  if (
    parsed.description !== undefined &&
    (typeof parsed.description !== "string" ||
      parsed.description.length > 2000)
  ) {
    return res.status(502).json({
      success: false,
      message: "The AI returned an invalid task description.",
    });
  }
  if (
    parsed.dueDate !== null &&
    parsed.dueDate !== undefined &&
    (typeof parsed.dueDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(parsed.dueDate) ||
      Number.isNaN(new Date(`${parsed.dueDate}T00:00:00.000Z`).getTime()) ||
      new Date(`${parsed.dueDate}T00:00:00.000Z`)
        .toISOString()
        .slice(0, 10) !== parsed.dueDate)
  ) {
    return res.status(502).json({
      success: false,
      message: "The AI could not reliably interpret the due date. Please revise the request.",
    });
  }
  if (!PRIORITIES.includes(parsed.priority) || !CATEGORIES.includes(parsed.category)) {
    return res.status(502).json({
      success: false,
      message: "The AI returned invalid task details. Please revise the request.",
    });
  }

  try {
    const proposal = await TaskProposal.create({
      requestText: requestText.trim(),
      timeZone,
      title: parsed.title.trim(),
      description: (parsed.description || "").trim(),
      priority: parsed.priority,
      category: parsed.category,
      dueDate: parsed.dueDate || null,
    });
    return res.status(201).json({
      success: true,
      proposal,
      clarificationQuestion: null,
    });
  } catch (error) {
    console.error("Save Task Proposal Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to save the task proposal.",
    });
  }
};

const getProposals = async (_req, res) => {
  try {
    const proposals = await TaskProposal.find()
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ success: true, proposals });
  } catch (error) {
    console.error("Get Task Proposals Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve task proposals.",
    });
  }
};

const approveProposal = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task proposal identifier.",
    });
  }

  try {
    let proposal = await TaskProposal.findById(id);
    if (!proposal) {
      return res.status(404).json({
        success: false,
        message: "Task proposal not found.",
      });
    }
    if (proposal.status === "Rejected") {
      return res.status(409).json({
        success: false,
        message: "A rejected proposal cannot be approved.",
      });
    }

    if (proposal.status === "Pending") {
      proposal =
        (await TaskProposal.findOneAndUpdate(
          { _id: id, status: "Pending" },
          { $set: { status: "Approved" } },
          { new: true }
        )) || (await TaskProposal.findById(id));
    }
    if (!proposal) {
      return res.status(404).json({
        success: false,
        message: "Task proposal not found.",
      });
    }
    if (proposal.status !== "Approved") {
      return res.status(409).json({
        success: false,
        message: "This proposal is no longer awaiting approval.",
      });
    }

    let task = await Task.findOne({ sourceProposalId: proposal._id });
    if (!task && proposal.taskId) {
      return res.status(409).json({
        success: false,
        message: "The task created from this proposal no longer exists.",
      });
    }
    if (!task) {
      try {
        task = await Task.create({
          title: proposal.title,
          description: proposal.description,
          priority: proposal.priority,
          status: proposal.dueDate ? "Scheduled" : "Pending",
          category: proposal.category,
          dueDate: proposal.dueDate,
          sourceProposalId: proposal._id,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        task = await Task.findOne({ sourceProposalId: proposal._id });
        if (!task) throw error;
      }
    }

    if (!proposal.taskId || !proposal.taskId.equals(task._id)) {
      proposal.taskId = task._id;
      await proposal.save();
    }
    return res.status(200).json({ success: true, proposal, task });
  } catch (error) {
    console.error("Approve Task Proposal Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to approve the task proposal.",
    });
  }
};

const rejectProposal = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task proposal identifier.",
    });
  }

  try {
    const proposal = await TaskProposal.findOneAndUpdate(
      { _id: id, status: "Pending" },
      { $set: { status: "Rejected" } },
      { new: true }
    );
    if (!proposal) {
      return res.status(404).json({
        success: false,
        message: "Pending task proposal not found.",
      });
    }
    return res.status(200).json({ success: true, proposal });
  } catch (error) {
    console.error("Reject Task Proposal Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to reject the task proposal.",
    });
  }
};

module.exports = {
  createProposal,
  getProposals,
  approveProposal,
  rejectProposal,
};
