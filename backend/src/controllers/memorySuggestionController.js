const MemorySuggestion = require("../models/MemorySuggestion");
const Memory = require("../models/Memory");

// Create a memory suggestion
const createSuggestion = async (req, res) => {
  try {
    const { content, category, sourceConversationId } = req.body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid suggestion content.",
      });
    }

    const suggestion = await MemorySuggestion.create({
      content: content.trim(),
      category,
      sourceConversationId,
    });

    return res.status(201).json({
      success: true,
      suggestion,
    });
  } catch (error) {
    console.error("Create Suggestion Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create memory suggestion.",
    });
  }
};

// Get pending suggestions
const getSuggestions = async (req, res) => {
  try {
    const suggestions = await MemorySuggestion.find({
      status: "pending",
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: suggestions.length,
      suggestions,
    });
  } catch (error) {
    console.error("Get Suggestions Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve suggestions.",
    });
  }
};

// Approve a suggestion
const approveSuggestion = async (req, res) => {
  try {
    const { id } = req.params;

    const suggestion = await MemorySuggestion.findOne({
      _id: id,
      status: "pending",
    });

    if (!suggestion) {
      return res.status(404).json({
        success: false,
        message: "Pending suggestion not found.",
      });
    }

    const memory = await Memory.create({
      content: suggestion.content,
      category: suggestion.category,
      sourceConversationId: suggestion.sourceConversationId,
    });

    suggestion.status = "approved";
    await suggestion.save();

    return res.status(200).json({
      success: true,
      message: "Suggestion approved and saved as a memory.",
      memory,
      suggestion,
    });
  } catch (error) {
    console.error("Approve Suggestion Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to approve suggestion.",
    });
  }
};

// Reject a suggestion
const rejectSuggestion = async (req, res) => {
  try {
    const { id } = req.params;

    const suggestion = await MemorySuggestion.findOneAndUpdate(
      {
        _id: id,
        status: "pending",
      },
      {
        status: "rejected",
      },
      {
        new: true,
      }
    );

    if (!suggestion) {
      return res.status(404).json({
        success: false,
        message: "Pending suggestion not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Suggestion rejected successfully.",
      suggestion,
    });
  } catch (error) {
    console.error("Reject Suggestion Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reject suggestion.",
    });
  }
};

module.exports = {
  createSuggestion,
  getSuggestions,
  approveSuggestion,
  rejectSuggestion,
};