import assert from "node:assert/strict";
import { courseRevisionChanges } from "./course-revision-changes";
import type { CoursePreview } from "./types";

const lesson = (id: string, title: string) => ({
  id, title, type: "reading", durationMinutes: null, exerciseId: null, exerciseTitle: null, exerciseStatus: null, contentRef: null,
});
const live = {
  title: "A", description: "d", level: "beginner", priceVnd: 0, durationHours: null, totalChapters: 1, totalLessons: 2,
  coverImageUrl: null, rejectionReason: null, removalRequested: false,
  chapters: [{ id: "c1", title: "C1", isOptional: false, lessons: [lesson("l1", "L1"), lesson("l2", "L2")] }],
} as CoursePreview;

assert.deepEqual(courseRevisionChanges(live, live), []);
const out = courseRevisionChanges(live, {
  ...live,
  title: "B",
  chapters: [{ id: "c1", title: "C1", isOptional: false, lessons: [lesson("l1", "L1 mới"), lesson("l3", "L3")] }],
});
assert.deepEqual(out.map((c) => c.label), ["Tiêu đề", "Bài thêm", "Bài xóa", "Bài đổi tên"]);
console.log("ok");
