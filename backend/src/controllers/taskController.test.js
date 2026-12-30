const assert = require("node:assert/strict");
const { test } = require("node:test");
const { isDateOnly, normalizeTask } = require("./taskController");

test("task validation accepts optional dates and returns only approved task fields", () => {
  const result = normalizeTask({
    title: "Revise Java",
    description: "Review collections",
    priority: "High",
    status: "Pending",
    category: "Engineering",
    dueDate: "2026-12-31",
    ownerId: "attacker-controlled",
  });

  assert.deepEqual(result, {
    value: {
      title: "Revise Java",
      description: "Review collections",
      priority: "High",
      status: "Pending",
      category: "Engineering",
      dueDate: "2026-12-31",
    },
  });
});

test("task validation rejects empty titles and invalid calendar dates", () => {
  assert.match(normalizeTask({ title: "  " }).error, /title/);
  assert.equal(isDateOnly("2026-02-30"), false);
  assert.equal(isDateOnly("2026-02-28"), true);
  assert.match(
    normalizeTask({ title: "Revise Java", dueDate: "2026-02-30" }).error,
    /calendar date/
  );
});
