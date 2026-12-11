/** Self-check cho dữ liệu landing. Chạy: `pnpm test landing`. */
import assert from "node:assert/strict";
import type { CourseSummary, RoadmapSummary } from "@/types/catalogue";
import { pickFeatured, roadmapsByLevel, topicCategories } from "./data";

const topic = (id: string, category: string) => ({ id, slug: id, name: id.toUpperCase(), category });
const course = (id: string, topics: ReturnType<typeof topic>[]) => ({ id, topics }) as unknown as CourseSummary;

const categories = topicCategories([
  course("a", [topic("go", "foundations"), topic("loop", "algorithms")]),
  course("b", [topic("go", "foundations"), topic("x", "unknown")]),
  course("c", [topic("sort", "algorithms")]),
  course("d", []),
]);
// Thứ tự theo bảng nhãn, bỏ category lạ, đếm khóa không trùng, gom id chủ đề cho link lọc.
assert.deepEqual(categories.map((c) => [c.key, c.courseCount]), [["foundations", 2], ["algorithms", 2]]);
assert.equal(categories[1].href, "/courses?topics=loop,sort");
assert.deepEqual(categories[0].topics, ["GO"]);

const stages = roadmapsByLevel([
  { id: "1", level: "intermediate" },
  { id: "2", level: "none" },
  { id: "3", level: "mystery" },
] as RoadmapSummary[]);
assert.deepEqual(stages.map((s) => s.level), ["none", "intermediate"]);

// Slug đã chọn đi trước theo thứ tự chọn; slug không còn công khai thì API lấp chỗ trống.
const items = ["a", "b", "c", "d"].map((slug) => ({ slug }));
assert.deepEqual(pickFeatured(items, ["c", "gone", "a"], 3).map((i) => i.slug), ["c", "a", "b"]);
assert.deepEqual(pickFeatured(items, [], 2).map((i) => i.slug), ["a", "b"]);

console.log("landing data: ok");
