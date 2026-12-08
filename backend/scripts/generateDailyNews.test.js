const assert = require("node:assert/strict");
const test = require("node:test");
const { parseGroundedNews } = require("./generateDailyNews");

const now = new Date("2026-12-08T18:45:00.000Z");
const groundingChunks = [
  { web: { uri: "https://example.com/news/one", title: "Original article one" } },
  { web: { uri: "https://example.org/news/two", title: "Original article two" } },
  { web: { uri: "https://example.net/news/three", title: "Original article three" } },
];

const buildStories = () => ({
  stories: groundingChunks.map(({ web }, index) => ({
    title: `Original technology report ${index + 1}`,
    summary: `A short original summary of report ${index + 1}.`,
    sourceUrl: web.uri,
    publishedAt: "2026-12-08T12:00:00.000Z",
  })),
});

test("news parser keeps three recent stories backed by grounding citations", () => {
  const stories = parseGroundedNews(
    JSON.stringify(buildStories()),
    groundingChunks,
    { now }
  );

  assert.equal(stories.length, 3);
  assert.equal(stories[0].sourceName, "example.com");
  assert.equal(stories[0].sourcePublishedAt.toISOString(), "2026-12-08T12:00:00.000Z");
});

test("news parser rejects ungrounded and stale stories", () => {
  const ungrounded = buildStories();
  ungrounded.stories[0].sourceUrl = "https://unverified.example/story";
  assert.throws(() =>
    parseGroundedNews(JSON.stringify(ungrounded), groundingChunks, { now })
  );

  const stale = buildStories();
  stale.stories[0].publishedAt = "2026-12-01T12:00:00.000Z";
  assert.throws(() =>
    parseGroundedNews(JSON.stringify(stale), groundingChunks, { now })
  );
});
