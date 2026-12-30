const mongoose = require("mongoose");

const taskProposalSchema = new mongoose.Schema(
  {
    requestText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    timeZone: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    category: {
      type: String,
      enum: ["Intelligence", "Engineering", "Personal", "System"],
      default: "Personal",
    },
    dueDate: {
      type: String,
      default: null,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("TaskProposal", taskProposalSchema);
