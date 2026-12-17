/** Self-check for hasOrdinal. Run with `pnpm test` from the repo root. */
import assert from "node:assert/strict";
import { hasOrdinal } from "./ordinal";

assert.equal(hasOrdinal("Chương 1: Nhập môn", "Chương"), true);
assert.equal(hasOrdinal("Bài 1.1. Biến", "Bài"), true);
assert.equal(hasOrdinal("Bài 2 - Vòng lặp", "Bài"), true);
assert.equal(hasOrdinal("Nhập môn", "Chương"), false);
assert.equal(hasOrdinal("Bài toán cái túi", "Bài"), false);
assert.equal(hasOrdinal("Chương 1: Nhập môn", "Bài"), false);
console.log("ok");
