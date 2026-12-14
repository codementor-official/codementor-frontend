/**
 * Bài do Lecter soạn lưu label đẹp ("Python 3.11"); trang giải bài phải vẫn chỉ hiện đúng các
 * ngôn ngữ của bài, kèm template. Trước đây khớp theo label nên rơi về cả 8 ngôn ngữ, rỗng.
 */
import assert from "node:assert/strict";
import type { ExerciseDetail } from "@/types/catalogue";
import { problemFromExercise } from "./problem-from-exercise";

const exercise = {
  slug: "tim-kiem-nhi-phan",
  title: "Tìm kiếm nhị phân",
  difficulty: "easy",
  xpReward: 50,
  timeLimitMs: 1000,
  memoryLimitKb: 262144,
  content: {
    statement: "",
    testCases: [],
    languages: [
      { id: "python", label: "Python 3.11", starterCode: "def binary_search(): pass" },
      { id: "go", label: "Go 1.22", starterCode: "package main" },
      { id: "cobol", label: "COBOL", starterCode: "IDENTIFICATION DIVISION." },
    ],
  },
} as unknown as ExerciseDetail;

const problem = problemFromExercise(exercise);

assert.deepEqual(
  problem.languages,
  [
    { id: "python", label: "Python" },
    { id: "go", label: "Go" },
  ],
  "chỉ ngôn ngữ của bài, tên chuẩn theo id, bỏ id lạ",
);
assert.equal(problem.starter.Python, "def binary_search(): pass", "template khoá theo tên chuẩn");
assert.equal(problem.starter.Go, "package main");
assert.equal(Object.keys(problem.starter).length, 2);

assert.equal(problem.solved, false, "chưa có tiến độ thì chưa giải");
assert.equal(
  problemFromExercise({ ...exercise, viewerProgress: "solved" } as ExerciseDetail).solved,
  true,
  "đã giải thì trang không hứa thêm XP",
);

console.log("problem-from-exercise.test.ts OK");
