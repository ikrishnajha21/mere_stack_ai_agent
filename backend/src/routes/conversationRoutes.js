
const express = require("express");

const router = express.Router();

const {
  createConversation,
  getConversations,
  getConversationById,
  deleteConversation,
} = require("../controllers/conversationController");

// Create a new conversation
router.post("/", createConversation);

// Get all conversations
router.get("/", getConversations);

// Get a specific conversation
router.get("/:id", getConversationById);

router.delete("/:id", deleteConversation);

module.exports = router;
