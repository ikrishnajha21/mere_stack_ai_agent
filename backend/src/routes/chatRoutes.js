
const express = require("express");

const router = express.Router();

const { sendMessage } = require("../controllers/chatController");

// POST request to send a message
router.post("/", sendMessage);

module.exports = router;
