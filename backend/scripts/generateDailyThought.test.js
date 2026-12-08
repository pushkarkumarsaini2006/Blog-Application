const assert = require("node:assert/strict");
const test = require("node:test");
const {
  getDateKey,
  parseGeneratedThought,
} = require("./generateDailyThought");

test("daily date key advances at midnight in the configured timezone", () => {
  const beforeMidnight = getDateKey(
    new Date("2026-12-08T18:29:59Z"),
    "Asia/Kolkata"
  );
  const atMidnight = getDateKey(
    new Date("2026-12-08T18:30:00Z"),
    "Asia/Kolkata"
  );

  assert.equal(beforeMidnight, "2026-12-08");
  assert.equal(atMidnight, "2026-12-09");
});

test("generated thought parser accepts fenced JSON", () => {
  const thought = parseGeneratedThought(
    '```json\n{"title":"Small Steps","content":"Make progress visible."}\n```'
  );

  assert.deepEqual(thought, {
    title: "Small Steps",
    content: "Make progress visible.",
  });
});

test("generated thought parser rejects missing or oversized content", () => {
  assert.throws(() =>
    parseGeneratedThought(JSON.stringify({ title: "", content: "thought" }))
  );
  assert.throws(() =>
    parseGeneratedThought(
      JSON.stringify({ title: "Title", content: "x".repeat(1201) })
    )
  );
});
