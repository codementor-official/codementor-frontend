/**
 * Lecter được nhờ "thêm Go và JavaScript" từng xoá mất Python (cùng lời giải mẫu) vì mảng
 * `languages` gửi lên thay cả mảng cũ. Đề xuất của Lecter phải là THÊM.
 */
import assert from "node:assert/strict";
import type { ExerciseContent } from "@codementor/solve/types";
import { mergeExerciseContent } from "./merge-content";

const current: ExerciseContent = {
  statement: "Đề cũ",
  languages: [{ id: "python", label: "Python", starterCode: "def f(): pass", referenceSolution: "def f(): return 1" }],
  testCases: [
    { order: 1, input: "1", expected: "1", visibility: "public" },
    { order: 2, input: "2", expected: "2", visibility: "hidden" },
  ],
};

const added = mergeExerciseContent(current, {
  languages: [
    { id: "go", label: "Go", referenceSolution: "package main" },
    { id: "javascript", label: "JavaScript", referenceSolution: "function f() {}" },
  ],
});
assert.deepEqual(
  added.languages?.map((language) => language.id),
  ["python", "go", "javascript"],
  "thêm ngôn ngữ không được xoá Python",
);
assert.equal(added.languages?.[0].referenceSolution, "def f(): return 1", "giữ lời giải mẫu của Python");
assert.equal(added.statement, "Đề cũ", "trường không gửi thì giữ nguyên");
assert.equal(added.testCases?.length, 2);

const updated = mergeExerciseContent(current, {
  languages: [{ id: "python", label: "Python", starterCode: "def g(): pass" }],
  testCases: [
    { order: 2, input: "22", expected: "22", visibility: "hidden" },
    { order: 3, input: "3", expected: "3", visibility: "public" },
  ],
});
assert.equal(updated.languages?.length, 1);
assert.equal(updated.languages?.[0].starterCode, "def g(): pass", "cùng id thì đè trường được gửi");
assert.equal(updated.languages?.[0].referenceSolution, "def f(): return 1", "trường vắng giữ giá trị cũ");
assert.deepEqual(
  updated.testCases?.map((testCase) => [testCase.order, testCase.input]),
  [
    [1, "1"],
    [2, "22"],
    [3, "3"],
  ],
  "test case gộp theo order",
);

assert.deepEqual(mergeExerciseContent(null, { statement: "Mới" }), { statement: "Mới" }, "bài chưa có nội dung");

console.log("merge-content.test.ts OK");
