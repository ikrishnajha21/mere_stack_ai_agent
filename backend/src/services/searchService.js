const BRAVE_SEARCH_URL = "https://api.search.brave.com/res/v1/web/search";
const SEARCH_TIMEOUT_MS = 10000;
const MAX_RESULTS = 8;

class SearchProviderError extends Error {
  constructor(message, statusCode = 503) {
    super(message);
    this.name = "SearchProviderError";
    this.statusCode = statusCode;
  }
}

const normalizeDate = (value) => {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
};

const normalizeResult = (result) => {
  if (
    typeof result?.title !== "string" ||
    typeof result?.url !== "string" ||
    typeof result?.description !== "string"
  ) {
    return null;
  }

  let url;
  try {
    url = new URL(result.url);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  return {
    id: result.url,
    title: result.title,
    websiteName: url.hostname.replace(/^www\./, ""),
    description: result.description,
    url: url.toString(),
    publishedAt: normalizeDate(result.page_age),
  };
};

const searchWeb = async (query) => {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY;
  if (!apiKey) {
    throw new SearchProviderError(
      "Live web search is not configured. Set BRAVE_SEARCH_API_KEY in the backend environment."
    );
  }

  const url = new URL(BRAVE_SEARCH_URL);
  url.search = new URLSearchParams({
    q: query,
    count: String(MAX_RESULTS),
    safesearch: "moderate",
    text_decorations: "false",
  }).toString();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "X-Subscription-Token": apiKey,
      },
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      throw new SearchProviderError(
        "The search provider rejected its credentials. Check BRAVE_SEARCH_API_KEY."
      );
    }
    if (response.status === 429) {
      throw new SearchProviderError(
        "The search provider rate limit was reached. Try again later.",
        429
      );
    }
    if (!response.ok) {
      throw new SearchProviderError(
        "The search provider is temporarily unavailable.",
        response.status >= 500 ? 503 : 502
      );
    }

    const data = await response.json();
    if (!Array.isArray(data?.web?.results)) {
      throw new SearchProviderError("The search provider returned an invalid response.", 502);
    }

    return data.web.results
      .map(normalizeResult)
      .filter(Boolean)
      .slice(0, MAX_RESULTS);
  } catch (error) {
    if (error instanceof SearchProviderError) throw error;
    if (error.name === "AbortError") {
      throw new SearchProviderError("The search provider timed out. Try again.", 504);
    }
    throw new SearchProviderError("Unable to reach the search provider.");
  } finally {
    clearTimeout(timeoutId);
  }
};

module.exports = { searchWeb };
