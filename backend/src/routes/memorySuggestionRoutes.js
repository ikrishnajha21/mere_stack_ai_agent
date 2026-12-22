const express = require("express");

const router = express.Router();

const {
  createSuggestion,
  getSuggestions,
  approveSuggestion,
  rejectSuggestion,
} = require("../controllers/memorySuggestionController");

// Create a suggestion
router.post("/", createSuggestion);

// Get pending suggestions
router.get("/", getSuggestions);

// Approve a suggestion
router.patch("/:id/approve", approveSuggestion);

// Reject a suggestion
router.patch("/:id/reject", rejectSuggestion);

module.exports = router;