
const generateResponse = async (messages) => {
  try {
    const response = await fetch(
      `${process.env.OLLAMA_BASE_URL}/api/chat`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL,

          messages: [
            {
              role: "system",
              content:
                "You are NIGHT SHIELD, a helpful personal AI assistant. Give clear, accurate and useful answers.",
            },
            ...messages,
          ],

          stream: false,

          options: {
            num_ctx: 4096,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Ollama returned status ${response.status}`);
    }

    const data = await response.json();

    return data.message.content;
  } catch (error) {
    console.error("Ollama Service Error:", error.message);

    throw new Error("Unable to generate an AI response.");
  }
};

module.exports = { generateResponse };
