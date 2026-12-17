import assert from "node:assert/strict";
import type { TestCase, TypeIR } from "./types";
import { remapTestCaseArgs } from "./signature-args";

const int: TypeIR = { kind: "int" };
const str: TypeIR = { kind: "string" };
const defaults = (type: TypeIR) => (type.kind === "string" ? "" : 0);
const a = { name: "a", type: int };
const b = { name: "b", type: str };
const cases: TestCase[] = [
  { order: 1, visibility: "public", args: [1, "x"], expected: 1 },
  { order: 2, visibility: "hidden", args: [2, "y"], expected: 2 },
];

// Xoá tham số đầu: giá trị của `b` không được trượt sang `a`.
const removed = remapTestCaseArgs([a, b], [b], cases, defaults);
assert.deepEqual(removed.testCases.map((c) => c.args), [["x"], ["y"]]);
assert.deepEqual(removed.reset, []);

// Xoá tham số cuối.
assert.deepEqual(remapTestCaseArgs([a, b], [a], cases, defaults).testCases.map((c) => c.args), [[1], [2]]);

// Thêm tham số: cột mới nhận mặc định và được báo là đã đặt lại.
const added = remapTestCaseArgs([a, b], [a, b, { name: "c", type: int }], cases, defaults);
assert.deepEqual(added.testCases.map((c) => c.args), [[1, "x", 0], [2, "y", 0]]);
assert.deepEqual(added.reset, ["c"]);

// Đổi kiểu của `a` sang chuỗi: đặt lại cột đó, cột kia giữ nguyên.
const retyped = remapTestCaseArgs([a, b], [{ name: "a", type: str }, b], cases, defaults);
assert.deepEqual(retyped.testCases.map((c) => c.args), [["", "x"], ["", "y"]]);
assert.deepEqual(retyped.reset, ["a"]);

// Chỉ đổi tên: giữ giá trị.
const renamed = remapTestCaseArgs([a, b], [{ name: "n", type: int }, b], cases, defaults);
assert.deepEqual(renamed.testCases.map((c) => c.args), [[1, "x"], [2, "y"]]);
assert.deepEqual(renamed.reset, []);

console.log("ok");
