const mongoose = require("mongoose");

const memorySuggestionSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      enum: [
        "personal",
        "preference",
        "learning",
        "project",
        "other",
      ],
      default: "other",
    },

    sourceConversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const MemorySuggestion = mongoose.model(
  "MemorySuggestion",
  memorySuggestionSchema
);

module.exports = MemorySuggestion;