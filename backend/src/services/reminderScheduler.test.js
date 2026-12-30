const assert = require("node:assert/strict");
const { test } = require("node:test");
const { nextOccurrence } = require("./reminderScheduler");

test("daily reminders retain their local time across daylight saving changes", () => {
  const next = nextOccurrence(
    "2026-03-07T14:30:00.000Z",
    "daily",
    "America/New_York",
    new Date("2026-03-08T14:00:00.000Z")
  );

  assert.equal(next.toISOString(), "2026-03-09T13:30:00.000Z");
});

test("weekly reminders move a nonexistent daylight-saving time forward", () => {
  const next = nextOccurrence(
    "2026-03-01T07:30:00.000Z",
    "weekly",
    "America/New_York",
    new Date("2026-03-07T12:00:00.000Z")
  );

  assert.equal(next.toISOString(), "2026-03-08T07:30:00.000Z");
});

test("one-time reminders have no next occurrence", () => {
  assert.equal(
    nextOccurrence(
      "2026-03-01T07:30:00.000Z",
      "none",
      "America/New_York",
      new Date("2026-03-07T12:00:00.000Z")
    ),
    null
  );
});
