const mongoose = require("mongoose");

const reminderNotificationSchema = new mongoose.Schema(
  {
    reminderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reminder",
      required: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    taskTitle: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    scheduledFor: {
      type: Date,
      required: true,
    },
    deliveredAt: {
      type: Date,
      required: true,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reminderNotificationSchema.index(
  { reminderId: 1, scheduledFor: 1 },
  { unique: true }
);
reminderNotificationSchema.index({ acknowledgedAt: 1, deliveredAt: -1 });

module.exports = mongoose.model(
  "ReminderNotification",
  reminderNotificationSchema
);
