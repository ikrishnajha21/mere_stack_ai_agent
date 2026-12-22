
const { generateResponse } = require("../services/ollamaService");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Memory = require("../models/Memory");
const sendMessage = async (req, res) => {
  try {
    const { conversationId, message } = req.body;

    // Validate the user's message
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    // Find the conversation
    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    // Save the user's message
    await Message.create({
      conversationId,
      role: "user",
      content: message.trim(),
    });

    // Get previous conversation messages
    const previousMessages = await Message.find({
      conversationId,
    }).sort({
      createdAt: 1,
    });

//     // Retrieve saved long-term memories
// const memories = await Memory.find()
//   .sort({
//     updatedAt: -1,
//   })
//   .limit(10);

// Retrieve saved long-term memories
const allMemories = await Memory.find();

// Get words from the user's current message
const questionWords = message
  .toLowerCase()
  .split(/\W+/)
  .filter((word) => word.length > 2);

// Calculate relevance score for each memory
const relevantMemories = allMemories
  .map((memory) => {
    const memoryText = memory.content.toLowerCase();

    const score = questionWords.filter((word) =>
      memoryText.includes(word)
    ).length;

    return {
      memory,
      score,
    };
  })
  .filter((item) => item.score > 0)
  .sort((a, b) => b.score - a.score)
  .slice(0, 10);

// Convert relevant memories into readable context
const memoryContext = relevantMemories
  .map((item) => `- ${item.memory.content}`)
  .join("\n");

    // Prepare messages for Ollama
    const chatHistory = previousMessages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Generate AI response
    //const aiResponse = await generateResponse(chatHistory);

    // Generate AI response using conversation history and long-term memories
const aiResponse = await generateResponse(
  chatHistory,
  memoryContext
);
    // Save AI response
    await Message.create({
      conversationId,
      role: "assistant",
      content: aiResponse,
    });

    // Update conversation's last updated time
    conversation.updatedAt = new Date();
    await conversation.save();

    return res.status(200).json({
      success: true,
      conversationId,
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













// const { generateResponse } = require("../services/ollamaService");

// const sendMessage = async (req, res) => {
//   try {
//     const { message } = req.body;

//     // Validate the user's message
//     if (!message || typeof message !== "string" || !message.trim()) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide a valid message.",
//       });
//     }

//     // Send the message to Ollama
//     const aiResponse = await generateResponse([
//       {
//         role: "user",
//         content: message.trim(),
//       },
//     ]);

//     // Send the AI response back to the frontend
//     return res.status(200).json({
//       success: true,
//       userMessage: message.trim(),
//       aiResponse,
//     });

//   } catch (error) {
//     console.error("Chat Controller Error:", error.message);

//     return res.status(503).json({
//       success: false,
//       message: "NIGHT SHIELD is currently unable to generate a response.",
//     });
//   }
// };

// module.exports = { sendMessage };
