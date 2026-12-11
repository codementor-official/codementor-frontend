import assert from "node:assert/strict";
import { dueLabel, selectPlan, selectPrimaryAction } from "./dashboard-priority";
import type { DashboardData } from "./dashboard-service";

const now = Date.parse("2026-12-11T12:00:00Z");
const tz = "Asia/Ho_Chi_Minh";

// Deadlines read in the learner's time zone.
assert.equal(dueLabel("2026-12-11T10:00:00Z", now, tz).overdue, true);
assert.equal(dueLabel("2026-12-09T10:00:00Z", now, tz).text, "Quá hạn 2 ngày");
assert.deepEqual(
  { ...dueLabel("2026-12-11T13:00:00Z", now, tz), text: "" },
  { text: "", overdue: false, soon: true },
);
assert.match(dueLabel("2026-12-12T13:00:00Z", now, tz).text, /^Hạn ngày mai/);
assert.equal(dueLabel("2026-12-20T13:00:00Z", now, tz).soon, false);

const data = {
  fetchedAt: now,
  learning: {
    timezone: tz,
    courses: [{ id: "e1", courseId: "c1", title: "Python", status: "active", progressPercent: 0, completedLessons: 0, totalLessons: 8, startedAt: "2026-12-10T00:00:00Z", lastActivityAt: null }],
    roadmaps: [],
    activities: [],
    calendar: null,
    totalStudySeconds: 0,
  },
  assignments: [
    { id: "a1", exerciseTitle: "Two sum", workspaceName: "Lớp A", workspaceSlug: "lop-a", status: "todo", dueAt: "2026-12-10T00:00:00Z" },
    { id: "a2", exerciseTitle: "BFS", workspaceName: "Lớp A", workspaceSlug: "lop-a", status: "inprogress", dueAt: "2026-12-20T00:00:00Z" },
  ],
  stats: null,
  preferences: null,
  topics: null,
} as unknown as DashboardData;

// An overdue assignment is urgent, leads the page, and keeps its overdue flag (it used to be dropped).
const primary = selectPrimaryAction(data, null);
assert.equal(primary.id, "a1");
assert.equal(primary.overdue, true);

// A course at 0% is not "in progress".
const plan = selectPlan(data, null, primary);
assert.equal(plan.learning[0].label, "Khóa học mới ghi danh");
assert.equal(plan.learning[0].cta, "Bắt đầu học");

// Two assignments of one group share a link but are different work: only the primary one is removed.
assert.deepEqual(plan.assignments.map((item) => item.id), ["a2"]);
assert.equal(plan.coach.length, 0);
console.log("ok");
