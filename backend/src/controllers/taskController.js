const mongoose = require("mongoose");
const Task = require("../models/Task");
const Reminder = require("../models/Reminder");

const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const STATUSES = ["Pending", "Scheduled", "Completed"];
const CATEGORIES = ["Intelligence", "Engineering", "Personal", "System"];

const isDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const normalizeTask = (input, existing = {}) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Provide task details as a JSON object." };
  }

  const title = input.title === undefined ? existing.title : input.title;
  const description =
    input.description === undefined ? existing.description || "" : input.description;
  const priority =
    input.priority === undefined ? existing.priority || "Medium" : input.priority;
  const status =
    input.status === undefined ? existing.status || "Pending" : input.status;
  const category =
    input.category === undefined ? existing.category || "Personal" : input.category;
  const dueDate = input.dueDate === undefined ? existing.dueDate || null : input.dueDate;

  if (typeof title !== "string" || !title.trim() || title.trim().length > 160) {
    return { error: "Task title must contain 1 to 160 characters." };
  }
  if (typeof description !== "string" || description.length > 2000) {
    return { error: "Task description must be 2000 characters or fewer." };
  }
  if (!PRIORITIES.includes(priority)) {
    return { error: "Select a valid task priority." };
  }
  if (!STATUSES.includes(status)) {
    return { error: "Select a valid task status." };
  }
  if (!CATEGORIES.includes(category)) {
    return { error: "Select a valid task category." };
  }
  if (dueDate !== null && dueDate !== "" && !isDateOnly(dueDate)) {
    return { error: "Due date must be a valid calendar date." };
  }

  return {
    value: {
      title: title.trim(),
      description: description.trim(),
      priority,
      status,
      category,
      dueDate: dueDate || null,
    },
  };
};

const isValidId = (id) => mongoose.isValidObjectId(id);

const createTask = async (req, res) => {
  const normalized = normalizeTask(req.body);
  if (normalized.error) {
    return res.status(400).json({ success: false, message: normalized.error });
  }

  try {
    const task = await Task.create(normalized.value);
    return res.status(201).json({ success: true, task });
  } catch (error) {
    console.error("Create Task Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create task.",
    });
  }
};

const getTasks = async (req, res) => {
  try {
    const filter = {};
    if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (PRIORITIES.includes(req.query.priority)) filter.priority = req.query.priority;

    const search = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const expression = new RegExp(escaped, "i");
      filter.$or = [
        { title: expression },
        { description: expression },
        { category: expression },
      ];
    }

    const tasks = await Task.find(filter).sort({ updatedAt: -1 }).limit(200);
    return res.status(200).json({ success: true, tasks });
  } catch (error) {
    console.error("Get Tasks Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve tasks.",
    });
  }
};

const updateTask = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ success: false, message: "Invalid task identifier." });
  }

  try {
    const existing = await Task.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Task not found." });
    }

    const normalized = normalizeTask(req.body, existing);
    if (normalized.error) {
      return res.status(400).json({ success: false, message: normalized.error });
    }

    Object.assign(existing, normalized.value);
    await existing.save();
    return res.status(200).json({ success: true, task: existing });
  } catch (error) {
    console.error("Update Task Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update task.",
    });
  }
};

const deleteTask = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ success: false, message: "Invalid task identifier." });
  }

  try {
    const task = await Task.findByIdAndDelete(id);
    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found." });
    }
    await Reminder.updateMany(
      { taskId: task._id, status: { $in: ["pending", "processing"] } },
      { $set: { status: "cancelled", claimUntil: null } }
    );
    return res.status(200).json({ success: true, message: "Task deleted." });
  } catch (error) {
    console.error("Delete Task Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete task.",
    });
  }
};

module.exports = {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
  isDateOnly,
  normalizeTask,
};
