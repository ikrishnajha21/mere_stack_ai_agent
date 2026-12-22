const Memory = require("../models/Memory");

// Create a new memory
const createMemory = async (req, res) => {
  try {
    const { content, category, sourceConversationId } = req.body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid memory content.",
      });
    }

    const memory = await Memory.create({
      content: content.trim(),
      category,
      sourceConversationId,
    });

    return res.status(201).json({
      success: true,
      memory,
    });

  } catch (error) {
    console.error("Create Memory Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create memory.",
    });
  }
};

// Get all memories
const getMemories = async (req, res) => {
  try {
    const memories = await Memory.find().sort({
      updatedAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: memories.length,
      memories,
    });

  } catch (error) {
    console.error("Get Memories Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve memories.",
    });
  }
};

// Update an existing memory
const updateMemory = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, category } = req.body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid memory content.",
      });
    }

    const memory = await Memory.findByIdAndUpdate(
      id,
      {
        content: content.trim(),
        category,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!memory) {
      return res.status(404).json({
        success: false,
        message: "Memory not found.",
      });
    }

    return res.status(200).json({
      success: true,
      memory,
    });

  } catch (error) {
    console.error("Update Memory Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update memory.",
    });
  }
};

// Delete a memory
const deleteMemory = async (req, res) => {
  try {
    const { id } = req.params;

    const memory = await Memory.findByIdAndDelete(id);

    if (!memory) {
      return res.status(404).json({
        success: false,
        message: "Memory not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Memory deleted successfully.",
    });

  } catch (error) {
    console.error("Delete Memory Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete memory.",
    });
  }
};

module.exports = {
  createMemory,
  getMemories,
  updateMemory,
  deleteMemory,
};