/** Lecter gắn thêm chủ đề không được xoá chủ đề đang có. */
import assert from "node:assert/strict";
import { metaChangeLines, nextTagIds } from "./tag-changes";

assert.equal(nextTagIds(["a", "b"]), undefined, "không gửi gì thì không đụng tới chủ đề");
assert.deepEqual(nextTagIds(["a", "b"], ["c"]), ["a", "b", "c"], "thêm thì giữ chủ đề cũ");
assert.deepEqual(nextTagIds(["a", "b"], ["b", "c"]), ["a", "b", "c"], "không nhân đôi");
assert.deepEqual(nextTagIds(["a", "b"], undefined, ["a"]), ["b"], "bỏ đúng chủ đề được nêu");
assert.deepEqual(nextTagIds(["a"], ["b"], ["a"]), ["b"]);

assert.deepEqual(
  metaChangeLines({ title: "A", prerequisiteNote: "", tagIds: ["t1"], removeTagIds: [], level: undefined }),
  ["title: A", "prerequisiteNote: (xoá trống)", "Gắn thêm chủ đề: t1 (chủ đề đang có được giữ)"],
  "bỏ mảng rỗng và trường vắng, nói rõ chuỗi rỗng là xoá trống",
);

console.log("tag-changes.test.ts OK");
