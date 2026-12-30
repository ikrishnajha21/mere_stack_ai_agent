const assert = require("node:assert/strict");
const { test } = require("node:test");
const { searchWeb } = require("./searchService");

const withSearchConfig = async (apiKey, fetchMock, run) => {
  const previousKey = process.env.BRAVE_SEARCH_API_KEY;
  const previousFetch = global.fetch;

  if (apiKey === undefined) {
    delete process.env.BRAVE_SEARCH_API_KEY;
  } else {
    process.env.BRAVE_SEARCH_API_KEY = apiKey;
  }
  global.fetch = fetchMock;

  try {
    await run();
  } finally {
    if (previousKey === undefined) {
      delete process.env.BRAVE_SEARCH_API_KEY;
    } else {
      process.env.BRAVE_SEARCH_API_KEY = previousKey;
    }
    global.fetch = previousFetch;
  }
};

test("searchWeb maps provider metadata and excludes unsafe URLs", async () => {
  await withSearchConfig(
    "test-token",
    async (url, options) => {
      const requestUrl = new URL(url);
      assert.equal(requestUrl.searchParams.get("q"), "night shield");
      assert.equal(requestUrl.searchParams.get("count"), "8");
      assert.equal(options.headers["X-Subscription-Token"], "test-token");

      return {
        ok: true,
        status: 200,
        json: async () => ({
          web: {
            results: [
              {
                title: "Example result",
                url: "https://www.example.com/article",
                description: "Search provider description.",
                page_age: "2026-12-30T10:00:00Z",
              },
              {
                title: "Unsafe result",
                url: "javascript:alert(1)",
                description: "Must not become a source link.",
              },
            ],
          },
        }),
      };
    },
    async () => {
      const results = await searchWeb("night shield");
      assert.deepEqual(results, [
        {
          id: "https://www.example.com/article",
          title: "Example result",
          websiteName: "example.com",
          description: "Search provider description.",
          url: "https://www.example.com/article",
          publishedAt: "2026-12-30",
        },
      ]);
    }
  );
});

test("searchWeb reports missing credentials without making a request", async () => {
  await withSearchConfig(
    undefined,
    async () => {
      assert.fail("Search must not run without provider credentials.");
    },
    async () => {
      await assert.rejects(searchWeb("query"), {
        message: /BRAVE_SEARCH_API_KEY/,
        statusCode: 503,
      });
    }
  );
});

test("searchWeb reports provider rate limits", async () => {
  await withSearchConfig(
    "test-token",
    async () => ({ ok: false, status: 429 }),
    async () => {
      await assert.rejects(searchWeb("query"), {
        message: /rate limit/,
        statusCode: 429,
      });
    }
  );
});
