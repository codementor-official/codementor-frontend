/**
 * Self-check cho phần áp đề nghị của Lecter vào form. Repo chưa có test runner, chạy thẳng:
 *
 *   npx tsx apps/client/src/features/workspace/lecter/patch.test.ts
 *
 * Ca quan trọng nhất: patch chỉ có `statement` KHÔNG được xoá bộ test case đang có. Đó là toàn
 * bộ lý do tồn tại của kiểu "sửa từng phần"; làm sai thì mỗi lần nhờ sửa một câu là mất bài.
 */
import assert from "node:assert/strict";
import type { ExerciseDraft } from "@codementor/solve";
import { appliedResult, applyPatch, changedFields, draftSummary, overwrites, patchEntries, patchLines } from "./patch";

const draft: ExerciseDraft = {
  slug: "two-sum",
  title: "Two Sum",
  summary: "Tìm cặp có tổng bằng K",
  difficulty: "easy",
  tagIds: ["tag-1"],
  estimatedMinutes: "30",
  timeLimitMs: "1000",
  memoryLimitKb: "262144",
  content: {
    statement: "Đề cũ",
    ioMode: "stdin_stdout",
    testCases: [{ order: 1, input: "1", expected: "1", visibility: "public" }],
    languages: [{ id: "python", label: "Python", referenceSolution: "print(1)" }],
    evaluation: { checker: "trimmed", stopOnFirstFailure: false },
  },
} as ExerciseDraft;

// 1. Sửa một phần thì phần còn lại phải nguyên vẹn.
const rewritten = applyPatch(draft, { content: { statement: "Đề mới" } });
assert.equal(rewritten.content.statement, "Đề mới");
assert.equal(rewritten.content.testCases?.length, 1, "test case không được biến mất");
assert.equal(rewritten.title, "Two Sum");
assert.equal(rewritten.slug, "two-sum", "slug không đổi theo patch");

// 2. Test case gộp theo order, ngôn ngữ gộp theo id: đề nghị là THÊM, không thay cả bài.
const recased = applyPatch(draft, {
  content: { testCases: [{ order: 1, input: "2", expected: "2", visibility: "hidden" }] },
});
assert.equal(recased.content.testCases?.length, 1, "cùng order thì sửa case đó");
assert.equal(recased.content.testCases?.[0].visibility, "hidden");
const withGo = applyPatch(draft, {
  content: { languages: [{ id: "go", label: "Go", referenceSolution: "package main" }] },
});
assert.deepEqual(
  withGo.content.languages?.map((language) => language.id),
  ["python", "go"],
  "thêm Go không được xoá Python",
);
assert.deepEqual(
  overwrites(draft, { content: { languages: [{ id: "go", label: "Go", referenceSolution: "x" }] } }),
  [],
  "thêm ngôn ngữ mới không phải ghi đè",
);
assert.deepEqual(
  overwrites(draft, { content: { languages: [{ id: "python", label: "Python", referenceSolution: "print(2)" }] } }),
  ["Ngôn ngữ và lời giải mẫu"],
  "sửa lời giải của ngôn ngữ đang có thì cảnh báo ghi đè",
);

// 2b. Chuỗi/mảng rỗng của model là "không gửi", không phải "xoá trắng".
const blanked = applyPatch(draft, { title: "", summary: " ", content: { statement: "", testCases: [] } });
assert.equal(blanked.title, "Two Sum", "tiêu đề không bị xoá trắng");
assert.equal(blanked.content.statement, "Đề cũ", "đề bài không bị xoá trắng");
assert.equal(blanked.content.testCases?.length, 1);
assert.deepEqual(changedFields({ title: "", content: { statement: "" } }), [], "ô rỗng không hiện là thay đổi");

// 3. Số đi vào form dưới dạng chuỗi — <input> không nhận number.
const retimed = applyPatch(draft, { timeLimitMs: 2000 });
assert.equal(retimed.timeLimitMs, "2000");
assert.equal(retimed.estimatedMinutes, "30");

// 4. Nhãn cho thẻ xác nhận.
// Mảng rỗng là "không gửi" (luật gộp: không xoá được test case qua Lecter), nên chỉ còn tiêu đề.
assert.deepEqual(changedFields({ title: "x", content: { testCases: [] } }), ["Tiêu đề"]);

// 5. Chỉ cảnh báo ghi đè khi form ĐANG có nội dung khác.
assert.deepEqual(overwrites(draft, { content: { statement: "Đề mới" } }), ["Đề bài"]);
assert.deepEqual(overwrites(draft, { content: { statement: "Đề cũ" } }), [], "giống hệt thì không phải ghi đè");
assert.deepEqual(
  overwrites({ ...draft, content: { ...draft.content, statement: "" } }, { content: { statement: "Đề mới" } }),
  [],
  "ô rỗng thì điền vào chứ không phải ghi đè",
);

// 6. Thẻ xác nhận phải đọc được NỘI DUNG, không chỉ tên trường.
const entries = patchEntries(draft, {
  content: {
    statement: "Đề mới",
    testCases: [
      { order: 1, input: "1", expected: "1", visibility: "public" },
      { order: 2, input: "2", expected: "2", visibility: "hidden" },
    ],
    languages: [{ id: "javascript", label: "JavaScript", referenceSolution: "console.log(1)" }],
  },
});
const byKey = Object.fromEntries(entries.map((entry) => [entry.key, entry]));
assert.equal(byKey.statement.preview, "Đề mới");
assert.equal(byKey.statement.current, "Đề cũ", "phần bị ghi đè phải mang theo bản đang có");
assert.match(byKey.testCases.preview, /^2 case \(1 công khai\)/);
assert.match(byKey.testCases.preview, /#2 \[hidden\] 2 → 2/);
assert.match(byKey.languages.preview, /javascript \(JavaScript\)\nconsole\.log\(1\)/);

// Ô trống thì không phải "ghi đè" — không mang bản cũ theo.
const filling = patchEntries({ ...draft, summary: "" } as ExerciseDraft, { summary: "Tóm tắt mới" });
assert.equal(filling[0].current, undefined);

// 7. Lecter phải đọc được biểu mẫu, nếu không nó bắt người soạn chép tay đề bài vào khung chat.
const summary = draftSummary(draft);
assert.match(summary, /## Tiêu đề \(title\)\nTwo Sum/);
assert.match(summary, /## Đề bài \(statement\)\nĐề cũ/);
assert.match(summary, /## Test case \(testCases\)\n1 case \(1 công khai\)/);
assert.ok(!summary.includes("(hints)"), "ô trống thì bỏ hẳn, đừng dạy model rằng form nào cũng rỗng");

const blank: ExerciseDraft = {
  slug: "",
  title: "",
  summary: "",
  difficulty: "",
  estimatedMinutes: "",
  timeLimitMs: "",
  memoryLimitKb: "",
  content: {} as ExerciseDraft["content"],
};
assert.match(draftSummary(blank), /TRỐNG/, "form trống phải nói thẳng là trống");

// XP: Lecter gửi số, form giữ chuỗi; không gửi thì giữ nguyên.
assert.equal(applyPatch({ ...draft, xpReward: "100" }, { xpReward: 250 }).xpReward, "250");
assert.equal(applyPatch({ ...draft, xpReward: "100" }, { title: "Mới" }).xpReward, "100");
assert.ok(patchEntries({ ...draft, xpReward: "100" }, { xpReward: 250 }).some((entry) => entry.label === "XP thưởng"));

// Tóm tắt kiểu thẻ đề xuất của giảng viên.
assert.deepEqual(
  patchLines({
    xpReward: 250,
    difficulty: "hard",
    content: {
      statement: "Đề mới",
      testCases: [
        { order: 1, input: "1", expected: "1", visibility: "public" },
        { order: 2, input: "2", expected: "2", visibility: "hidden" },
      ],
      languages: [{ id: "go", label: "Go" }],
    } as never,
  }),
  [
    "Độ khó: Khó",
    "XP thưởng: 250",
    "Đề bài: viết lại",
    "Thêm/sửa 2 test case (1 công khai)",
    "Thêm/cập nhật ngôn ngữ: go (ngôn ngữ đang có được giữ)",
  ],
);
// Chuỗi rỗng từ model = không gửi: không thành dòng nào.
assert.deepEqual(patchLines({ title: "", content: { statement: "" } as never }), []);

// Chủ đề bịa (không phải UUID) không được vào form: backend trả 400 lúc lưu mà form không hiện gì.
const topic = "f2c270cd-7c7f-4367-8509-c3114b57dfd4";
assert.deepEqual(applyPatch(draft, { tagIds: ["queue", topic] }).tagIds, [topic]);
assert.equal(applyPatch(draft, { tagIds: Array(9).fill(topic) }).tagIds?.length, 8, "backend nhận tối đa 8 chủ đề");
assert.deepEqual(applyPatch(draft, { tagIds: ["queue"] }).tagIds, ["tag-1"], "bỏ hết thì giữ chủ đề cũ");
const applied = appliedResult(draft, {
  tagIds: ["queue"],
  content: { languages: [{ id: "go", label: "Go" }] } as never,
});
assert.deepEqual(applied.ignoredTagIds, ["queue"]);
assert.deepEqual(applied.languagesInForm, [
  { id: "python", hasReferenceSolution: true },
  { id: "go", hasReferenceSolution: false },
]);

console.log("patch.test.ts OK");
