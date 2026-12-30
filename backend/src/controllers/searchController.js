const { searchWeb } = require("../services/searchService");
const { generateResearchSummary } = require("../services/ollamaService");

const search = async (req, res) => {
  const query = req.body?.query;
  if (typeof query !== "string" || !query.trim() || query.trim().length > 300) {
    return res.status(400).json({
      success: false,
      message: "Enter a search query of 1 to 300 characters.",
    });
  }

  try {
    const cleanQuery = query.trim();
    const results = await searchWeb(cleanQuery);
    let summary = null;
    let summaryError = null;

    if (results.length) {
      try {
        summary = await generateResearchSummary(cleanQuery, results);
      } catch (error) {
        console.error("Research Summary Error:", error.message);
        summaryError =
          "Search results are available, but the AI summary could not be generated.";
      }
    }

    return res.status(200).json({
      success: true,
      query: cleanQuery,
      results,
      summary,
      summaryError,
      summaryBasis: "Search-result descriptions supplied by the search provider.",
    });
  } catch (error) {
    console.error("Web Search Error:", error.message);
    return res.status(error.statusCode || 503).json({
      success: false,
      message: error.message || "Web search is temporarily unavailable.",
    });
  }
};

module.exports = { search };
