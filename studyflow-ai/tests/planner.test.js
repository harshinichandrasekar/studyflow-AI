import { test } from "node:test";
import assert from "node:assert/strict";
import { generateRulePlan, splitIntoSessions, overloadedDays, dayLoads } from "../src/planner/rulePlanner.js";
import { addDays, weekday } from "../src/core/dates.js";

const today = "2026-12-14"; // a Monday
const prefs = { dailyHours: 3, studyDays: [1, 2, 3, 4, 5], maxSessionHours: 2, bufferDays: 1 };
const A = (id, due, hours, difficulty = "medium", extra = {}) => ({ id, title: id, subject: "S", dueDate: addDays(today, due), estimatedHours: hours, difficulty, completed: false, ...extra });
let n = 0;
const makeId = () => `s${n++}`;

test("splits work into half-hour sessions no longer than the max", () => {
  assert.deepEqual(splitIntoSessions(5, 2), [2, 1.5, 1.5]);
  assert.deepEqual(splitIntoSessions(1, 2), [1]);
  assert.deepEqual(splitIntoSessions(0.2, 2), [0.5]);
});

test("schedules every remaining hour before the deadline buffer on preferred days", () => {
  const plan = generateRulePlan({ assignments: [A("a", 8, 6, "hard"), A("b", 3, 4)], prefs, today, makeId });
  const loads = dayLoads(plan.sessions);
  for (const s of plan.sessions) {
    assert.ok([1, 2, 3, 4, 5].includes(weekday(s.date)), "preferred day");
    assert.ok(s.date >= today);
    assert.ok(s.reason.length >= 2, "has explanation");
  }
  const byA = (id) => plan.sessions.filter((s) => s.assignmentId === id);
  assert.equal(byA("a").reduce((x, s) => x + s.hours, 0), 6);
  assert.equal(byA("b").reduce((x, s) => x + s.hours, 0), 4);
  assert.ok(byA("b").every((s) => s.date <= addDays(today, 2)), "buffer day respected");
  assert.ok(byA("a").every((s) => s.hours <= 1.5), "hard work uses shorter blocks");
  assert.ok(Object.values(loads).every((h) => h <= 3), "daily limit respected");
  assert.equal(plan.overloaded.length, 0);
});

test("prioritizes the earliest deadline", () => {
  const plan = generateRulePlan({ assignments: [A("late", 10, 2), A("soon", 2, 2)], prefs, today, makeId });
  const first = plan.sessions[0];
  assert.equal(first.assignmentId, "soon");
});

test("flags overload when work cannot fit", () => {
  const plan = generateRulePlan({ assignments: [A("big", 1, 10, "hard")], prefs, today, makeId });
  assert.ok(plan.overloaded.length > 0);
  assert.ok(plan.sessions.some((s) => s.overload));
  assert.ok(plan.notes.some((x) => x.type === "warning"));
});

test("preserves completed sessions and plans only what is left", () => {
  const done = { id: "keep", assignmentId: "a", date: today, hours: 2, completed: true, part: 1, parts: 3, reason: [] };
  const plan = generateRulePlan({ assignments: [A("a", 8, 5)], sessions: [done, { ...done, id: "drop", completed: false }], prefs, today, makeId });
  assert.ok(plan.sessions.find((s) => s.id === "keep"));
  assert.ok(!plan.sessions.find((s) => s.id === "drop"));
  const newHours = plan.sessions.filter((s) => !s.completed).reduce((x, s) => x + s.hours, 0);
  assert.equal(newHours, 3);
});

test("skips completed assignments", () => {
  const plan = generateRulePlan({ assignments: [A("a", 5, 3, "easy", { completed: true })], prefs, today, makeId });
  assert.equal(plan.sessions.length, 0);
});

test("overloadedDays reports days above the limit", () => {
  assert.deepEqual(overloadedDays([{ date: today, hours: 2 }, { date: today, hours: 2 }], { dailyHours: 3 }), [today]);
});
