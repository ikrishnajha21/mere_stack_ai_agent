
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

// Create a new conversation
const createConversation = async (req, res) => {
  try {
    const conversation = await Conversation.create({
      title: "New Conversation",
    });

    return res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Create Conversation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create conversation.",
    });
  }
};

// Get all conversations
const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find().sort({
      updatedAt: -1,
    });

    return res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error("Get Conversations Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve conversations.",
    });
  }
};

// Get one conversation with its messages
const getConversationById = async (req, res) => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const messages = await Message.find({
      conversationId: id,
    }).sort({
      createdAt: 1,
    });

    return res.status(200).json({
      success: true,
      conversation,
      messages,
    });
  } catch (error) {
    console.error("Get Conversation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve conversation.",
    });
  }
};


const deleteConversation = async (req, res) => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    await Message.deleteMany({
      conversationId: id,
    });

    await Conversation.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully.",
    });

  } catch (error) {
    console.error("Delete Conversation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete conversation.",
    });
  }
};


module.exports = {
  createConversation,
  getConversations,
  getConversationById,
  deleteConversation,
};
