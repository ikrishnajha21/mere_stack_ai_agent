const mongoose = require("mongoose");
const Task = require("../models/Task");
const Reminder = require("../models/Reminder");
const ReminderNotification = require("../models/ReminderNotification");

const RECURRENCES = ["none", "daily", "weekly"];

const isValidTimeZone = (timeZone) => {
  if (typeof timeZone !== "string" || timeZone.length > 100) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

const createReminder = async (req, res) => {
  const { taskId, message, scheduledAt, timeZone, recurrence = "none" } =
    req.body || {};
  if (!mongoose.isValidObjectId(taskId)) {
    return res.status(400).json({ success: false, message: "Select a valid task." });
  }
  if (
    typeof scheduledAt !== "string" ||
    !/(Z|[+-]\d{2}:\d{2})$/i.test(scheduledAt) ||
    Number.isNaN(new Date(scheduledAt).getTime())
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid reminder date and time with a time-zone offset.",
    });
  }
  if (!isValidTimeZone(timeZone)) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid IANA time zone.",
    });
  }
  if (!RECURRENCES.includes(recurrence)) {
    return res.status(400).json({
      success: false,
      message: "Select a valid reminder recurrence.",
    });
  }
  if (
    message !== undefined &&
    (typeof message !== "string" || message.trim().length > 500)
  ) {
    return res.status(400).json({
      success: false,
      message: "Reminder message must be 500 characters or fewer.",
    });
  }

  try {
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: "Task not found." });
    }

    const reminder = await Reminder.create({
      taskId: task._id,
      taskTitle: task.title,
      message: message?.trim() || `Reminder: ${task.title}`,
      scheduledAt: new Date(scheduledAt),
      timeZone,
      recurrence,
    });
    return res.status(201).json({ success: true, reminder });
  } catch (error) {
    console.error("Create Reminder Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to schedule the reminder.",
    });
  }
};

const getReminders = async (_req, res) => {
  try {
    const reminders = await Reminder.find()
      .sort({ scheduledAt: 1 })
      .limit(200);
    return res.status(200).json({ success: true, reminders });
  } catch (error) {
    console.error("Get Reminders Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve reminders.",
    });
  }
};

const cancelReminder = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid reminder identifier.",
    });
  }

  try {
    const reminder = await Reminder.findOneAndUpdate(
      { _id: id, status: "pending" },
      { $set: { status: "cancelled" } },
      { new: true }
    );
    if (!reminder) {
      return res.status(409).json({
        success: false,
        message: "This reminder is already processing or is no longer pending.",
      });
    }
    return res.status(200).json({ success: true, reminder });
  } catch (error) {
    console.error("Cancel Reminder Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to cancel the reminder.",
    });
  }
};

const getNotifications = async (_req, res) => {
  try {
    const notifications = await ReminderNotification.find({
      acknowledgedAt: null,
    })
      .sort({ deliveredAt: -1 })
      .limit(50);
    return res.status(200).json({ success: true, notifications });
  } catch (error) {
    console.error("Get Reminder Notifications Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve reminder notifications.",
    });
  }
};

const acknowledgeNotification = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid reminder notification identifier.",
    });
  }

  try {
    const notification = await ReminderNotification.findOneAndUpdate(
      { _id: id, acknowledgedAt: null },
      { $set: { acknowledgedAt: new Date() } },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Unacknowledged reminder notification not found.",
      });
    }
    return res.status(200).json({ success: true, notification });
  } catch (error) {
    console.error("Acknowledge Reminder Notification Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to acknowledge the reminder notification.",
    });
  }
};

module.exports = {
  createReminder,
  getReminders,
  cancelReminder,
  getNotifications,
  acknowledgeNotification,
};
