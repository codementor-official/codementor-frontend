/**
 * Self-check ngưỡng màu của vòng tròn lượt hỏi. Chạy thẳng:
 *
 *   npx tsx apps/client/src/features/ai-tutor/usage-tone.test.ts
 */
import assert from "node:assert/strict";
import { usageTone } from "./usage-tone";

assert.equal(usageTone(0, 50), "ok");
assert.equal(usageTone(34, 50), "ok");
assert.equal(usageTone(35, 50), "warn"); // 70%
assert.equal(usageTone(44, 50), "warn");
assert.equal(usageTone(45, 50), "danger"); // 90%
assert.equal(usageTone(50, 50), "danger");
assert.equal(usageTone(0, 0), "danger"); // không có hạn mức thì coi như hết

console.log("usage-tone: ok");
