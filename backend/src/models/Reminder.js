const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    taskTitle: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    timeZone: {
      type: String,
      required: true,
    },
    recurrence: {
      type: String,
      enum: ["none", "daily", "weekly"],
      default: "none",
    },
    status: {
      type: String,
      enum: ["pending", "processing", "delivered", "cancelled", "failed"],
      default: "pending",
      index: true,
    },
    deliveryAttempts: {
      type: Number,
      default: 0,
    },
    claimUntil: {
      type: Date,
      default: null,
    },
    lastDeliveredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reminderSchema.index({ status: 1, scheduledAt: 1, claimUntil: 1 });

module.exports = mongoose.model("Reminder", reminderSchema);
