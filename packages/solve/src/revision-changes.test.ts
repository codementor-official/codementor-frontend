/** Admin phải thấy XP 0 → 10000 và ngôn ngữ thêm/bớt trước khi duyệt bản sửa. */
import assert from "node:assert/strict";
import { exerciseRevisionChanges, type ExerciseVersion } from "./revision-changes";

const live: ExerciseVersion = {
  title: "Tìm kiếm nhị phân",
  summary: null,
  difficulty: "easy",
  xpReward: 0,
  estimatedMinutes: 15,
  timeLimitMs: 1000,
  memoryLimitKb: 262144,
  content: { statement: "Đề", languages: [{ id: "javascript" }, { id: "python" }], testCases: [1, 2, 3] },
};

assert.deepEqual(exerciseRevisionChanges(live, live), [], "giống nhau thì không có thay đổi");

const changes = exerciseRevisionChanges(live, {
  ...live,
  xpReward: 10000,
  content: { ...live.content, languages: [{ id: "python" }, { id: "go" }, { id: "php" }] },
});
assert.deepEqual(changes, [
  { label: "XP thưởng", before: "0", after: "10000" },
  { label: "Ngôn ngữ", before: "javascript, python", after: "+go, +php, −javascript" },
]);

const edited = exerciseRevisionChanges(live, { ...live, difficulty: "hard", content: { ...live.content, statement: "Đề mới" } });
assert.deepEqual(
  edited.map((change) => change.label),
  ["Độ khó", "Đề bài"],
);
assert.equal(edited[0].after, "Nâng cao", "độ khó hiện bằng tên, không bằng mã");

console.log("revision-changes.test.ts OK");
