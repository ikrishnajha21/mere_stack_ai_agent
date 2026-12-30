const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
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
      enum: ["Pending", "Scheduled", "Completed"],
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
    sourceProposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TaskProposal",
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

taskSchema.index({ status: 1, priority: 1, dueDate: 1 });

module.exports = mongoose.model("Task", taskSchema);
