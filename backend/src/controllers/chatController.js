
const { generateResponse } = require("../services/ollamaService");

const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    // Validate the user's message
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    // Send the message to Ollama
    const aiResponse = await generateResponse([
      {
        role: "user",
        content: message.trim(),
      },
    ]);

    // Send the AI response back to the frontend
    return res.status(200).json({
      success: true,
      userMessage: message.trim(),
      aiResponse,
    });

  } catch (error) {
    console.error("Chat Controller Error:", error.message);

    return res.status(503).json({
      success: false,
      message: "NIGHT SHIELD is currently unable to generate a response.",
    });
  }
};

module.exports = { sendMessage };
