import test from "node:test";
import assert from "node:assert/strict";
import {
  schema,
  day,
  shift,
  weekStart,
  clock,
  selectTasks,
  percent,
  fresh,
} from "../src/model.ts";
const base = {
  id: crypto.randomUUID(),
  title: "Test",
  date: "2028-02-29",
  notes: "",
  category: "Work",
};
const event = { ...base, kind: "Event", start: "08:30", end: "09:00" };
const goal = {
  ...base,
  kind: "Goal",
  target: 100,
  current: 0,
  unit: "km",
  plan: "",
  reason: "",
};
const task = { ...base, kind: "Task", done: false, priority: "Low" };
function valid(...items) {
  return schema.safeParse({ ...fresh, items }).success;
}
test("local days and DST", () => {
  assert.equal(day(new Date(2025, 0, 1, 0, 30)), "2025-01-01");
  assert.equal(shift("2026-03-28", 2), "2026-03-30");
  assert.equal(shift("2026-10-26", -2), "2026-10-24");
});
test("clamp month ends and cross years", () => {
  assert.equal(shift("2028-01-31", 1, true), "2028-02-29");
  assert.equal(shift("2025-01-31", -1, true), "2024-12-31");
});
test("week boundaries", () => {
  assert.equal(weekStart("2026-01-04", true), "2025-12-29");
  assert.equal(weekStart("2026-01-04", false), "2026-01-04");
});
test("time formats", () => {
  assert.equal(clock("00:00", false), "12:00 AM");
  assert.equal(clock("12:30", false), "12:30 PM");
  assert.equal(clock("15:05", true), "15:05");
  assert.equal(clock("", true), "All day");
});
test("reject malformed and incompatible imports", () => {
  assert.ok(valid(task));
  assert.ok(valid({ ...task, date: "" }));
  assert.ok(!valid(task, task));
  assert.ok(!valid({ ...task, title: "  " }));
  assert.ok(!valid({ ...event, date: "2026-02-29" }));
  assert.ok(!schema.safeParse({ ...fresh, version: 2 }).success);
  assert.ok(!valid({ ...task, unknown: true }));
});
test("single day times must be paired and ordered", () => {
  assert.ok(valid(event));
  assert.ok(valid({ ...event, start: "", end: "" }));
  for (const end of ["", "08:30", "07:00", "25:30"])
    assert.ok(!valid({ ...event, end }));
});
test("goal progress cannot round up to completion", () => {
  assert.ok(valid(goal));
  assert.ok(!valid({ ...goal, target: 0 }));
  assert.ok(!valid({ ...goal, current: -1 }));
  assert.equal(percent({ ...goal, current: 99.9 }), 99);
  assert.equal(percent({ ...goal, current: 110 }), 100);
});
test("views, categories, query and priority", () => {
  const tasks = [
    task,
    { ...task, done: true },
    { ...task, date: "" },
    { ...task, date: "2028-02-28" },
    { ...task, date: "2028-03-01", category: "Home", priority: "High" },
  ];
  const list = (filter, query = "", cat = "", sort = "Due date") =>
    selectTasks(tasks, task.date, filter, query, cat, sort);
  assert.deepEqual(list("All"), [tasks[3], task, tasks[4], tasks[2]]);
  assert.deepEqual(list("Overdue"), [tasks[3]]);
  assert.deepEqual(list("Completed"), [tasks[1]]);
  assert.deepEqual(list("Upcoming"), [tasks[4]]);
  assert.deepEqual(list("Today", "tEsT", "Work"), [task]);
  assert.equal(list("All", "", "", "Priority")[0], tasks[4]);
  assert.equal(list("Today", "", "Home").length, 0);
});
import { suggestedTimes } from "../src/model.ts";
test("suggested event times stay on the selected day", () => {
  const now = new Date(2026, 5, 16, 14, 12);
  assert.deepEqual(suggestedTimes("2026-06-16", now), {
    start: "14:30",
    end: "15:30",
  });
  assert.deepEqual(suggestedTimes("2026-06-17", now), {
    start: "09:00",
    end: "10:00",
  });
  assert.deepEqual(
    suggestedTimes("2026-06-16", new Date(2026, 5, 16, 23, 55)),
    { start: "23:58", end: "23:59" },
  );
});
