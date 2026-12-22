const express = require("express");

const router = express.Router();

const {
  createMemory,
  getMemories,
  updateMemory,
  deleteMemory,
} = require("../controllers/memoryController");

// Create a new memory
router.post("/", createMemory);

// Get all memories
router.get("/", getMemories);

// Update a memory
router.put("/:id", updateMemory);

// Delete a memory
router.delete("/:id", deleteMemory);

module.exports = router;