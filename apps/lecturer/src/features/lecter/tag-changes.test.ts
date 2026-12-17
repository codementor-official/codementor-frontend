/** Lecter gắn thêm chủ đề không được xoá chủ đề đang có. */
import assert from "node:assert/strict";
import { metaChangeLines, onlyChangedMeta, nextTagIds, realTagIds, sentChanges } from "./tag-changes";

assert.equal(nextTagIds(["a", "b"]), undefined, "không gửi gì thì không đụng tới chủ đề");
assert.deepEqual(nextTagIds(["a", "b"], ["c"]), ["a", "b", "c"], "thêm thì giữ chủ đề cũ");
assert.deepEqual(nextTagIds(["a", "b"], ["b", "c"]), ["a", "b", "c"], "không nhân đôi");
assert.deepEqual(nextTagIds(["a", "b"], undefined, ["a"]), ["b"], "bỏ đúng chủ đề được nêu");
assert.deepEqual(nextTagIds(["a"], ["b"], ["a"]), ["b"]);

assert.deepEqual(
  metaChangeLines({ title: "A", prerequisiteNote: "", tagIds: ["t1"], removeTagIds: [], level: undefined }),
  ["Tiêu đề: A", "Gắn thêm chủ đề: t1 (chủ đề đang có được giữ)"],
  "bỏ mảng rỗng, chuỗi rỗng và trường vắng",
);
assert.deepEqual(
  sentChanges({ title: "", description: " ", level: "basic", tagIds: ["t1"], removeTagIds: [] }),
  { level: "basic", tagIds: ["t1"] },
  "Lecter điền chuỗi rỗng cho trường không dùng: không được xoá trắng tên khoá học",
);

const topic = "f2c270cd-7c7f-4367-8509-c3114b57dfd4";
assert.deepEqual(realTagIds(["queue", topic, topic]), [topic], "id bịa và id trùng bị bỏ");
assert.deepEqual(realTagIds(undefined), []);

assert.deepEqual(metaChangeLines({ difficulty: "medium" }), ["Độ khó: Trung bình"]);
assert.deepEqual(
  onlyChangedMeta({ difficulty: "medium", xpReward: 0, estimatedMinutes: 0, timeLimitMs: 0, title: "A" }, { title: "A", xpReward: 0 }),
  { difficulty: "medium" },
  "bỏ số 0 ở trường đòi >= 1 và giá trị trùng bản đang có",
);

console.log("tag-changes.test.ts OK");
