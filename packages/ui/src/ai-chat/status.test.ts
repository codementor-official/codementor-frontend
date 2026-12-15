/** Self-check cho nhãn indicator. Chạy: `pnpm test ai-chat`. */
import assert from "node:assert/strict";
import { statusFromMessages, toolPhase, type PhaseMessage } from "./status";

const call = (id: string, name: string): PhaseMessage => ({
  role: "assistant",
  content: "",
  toolCalls: [{ id, function: { name } }],
});
const result = (id: string): PhaseMessage => ({ role: "tool", toolCallId: id, content: "ok" });
const user: PhaseMessage = { role: "user", content: "soạn bài" };

assert.equal(statusFromMessages([user]), "Đang suy nghĩ…");
assert.equal(statusFromMessages([user, call("a", "read_workspace_document")]), "Đang đọc tài liệu…");
assert.equal(statusFromMessages([user, call("a", "search_workspace_exercises"), result("a")]), "Đang suy nghĩ…");
assert.equal(statusFromMessages([user, call("a", "run_solution")]), "Đang chạy lời giải…");
assert.equal(
  statusFromMessages([user, call("a", "run_solution"), result("a"), call("b", "run_solution")]),
  "Đang sửa lỗi…",
);
// Lần chạy ở lượt TRƯỚC không tính.
assert.equal(
  statusFromMessages([user, call("a", "run_solution"), result("a"), user, call("b", "run_solution")]),
  "Đang chạy lời giải…",
);
assert.equal(statusFromMessages([user, { role: "assistant", content: "Đề bài…" }]), "Đang soạn…");
assert.equal(toolPhase("validate_exercise_content"), "Đang kiểm tra bài…");
assert.equal(toolPhase("la_lam"), "Đang xử lý…");

console.log("ok");
