import type { RevisionChange } from "@codementor/solve";
import { LEVEL_LABELS } from "@codementor/types";
import type { CoursePreview } from "./types";

const vnd = (value: number | undefined) =>
  !value ? "Miễn phí" : `${new Intl.NumberFormat("vi-VN").format(value)} ₫`;
const level = (value: string) => LEVEL_LABELS[value as keyof typeof LEVEL_LABELS] ?? value;
const text = (value: string | null | undefined) => (value?.trim() ? value : "—");

/** Bản sửa khóa học khác bản đang công khai ở thông tin chung và cây chương/bài (thêm, xóa, đổi tên). */
export function courseRevisionChanges(live: CoursePreview, revision: CoursePreview): RevisionChange[] {
  const changes: RevisionChange[] = [];
  const push = (label: string, before: string, after: string) => {
    if (before !== after) changes.push({ label, before, after });
  };
  push("Tiêu đề", live.title, revision.title);
  push("Mô tả", text(live.description), text(revision.description));
  push("Trình độ", level(live.level), level(revision.level));
  push("Giá", vnd(live.priceVnd), vnd(revision.priceVnd));
  push("Thời lượng (giờ)", String(live.durationHours ?? "—"), String(revision.durationHours ?? "—"));

  const chapters = (course: CoursePreview) => course.chapters ?? [];
  const lessons = (course: CoursePreview) => chapters(course).flatMap((chapter) => chapter.lessons);
  const diffById = (label: string, before: { id: string; title: string }[], after: { id: string; title: string }[]) => {
    const old = new Map(before.map((item) => [item.id, item.title]));
    const now = new Map(after.map((item) => [item.id, item.title]));
    const added = after.filter((item) => !old.has(item.id)).map((item) => `+ ${item.title}`);
    const removed = before.filter((item) => !now.has(item.id)).map((item) => `− ${item.title}`);
    const renamed = after.filter((item) => old.has(item.id) && old.get(item.id) !== item.title);
    if (added.length) changes.push({ label: `${label} thêm`, before: "—", after: added.join("; ") });
    if (removed.length) changes.push({ label: `${label} xóa`, before: removed.join("; "), after: "—" });
    for (const item of renamed) changes.push({ label: `${label} đổi tên`, before: old.get(item.id) ?? "", after: item.title });
  };
  diffById("Chương", chapters(live), chapters(revision));
  diffById("Bài", lessons(live), lessons(revision));
  return changes;
}
