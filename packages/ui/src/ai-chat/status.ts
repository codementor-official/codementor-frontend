/** Nhãn của AiStatus: suy ra pha hiện tại từ các tin AG-UI. Không phụ thuộc React. */

const TOOL_PHASES: [RegExp, string][] = [
  [/^generate_starter$/, "Đang viết code mẫu…"],
  [/^run_solution$/, "Đang chạy lời giải…"],
  [/^validate_/, "Đang kiểm tra bài…"],
  [/document|lesson_content/, "Đang đọc tài liệu…"],
  [/^read_/, "Đang đọc nội dung…"],
  [/^(search_|list_)/, "Đang tìm nội dung…"],
  [/^(save_|create_|update_|attach_|apply_)/, "Đang chờ bạn duyệt…"],
];

/** Nhãn cho một tool đang chạy; tool lạ thì "Đang xử lý…". */
export function toolPhase(name: string): string {
  return TOOL_PHASES.find(([pattern]) => pattern.test(name))?.[1] ?? "Đang xử lý…";
}

/** Hình dạng tối thiểu của tin AG-UI mà `statusFromMessages` cần. */
export interface PhaseMessage {
  role: string;
  content?: unknown;
  toolCalls?: { id: string; function: { name: string } }[];
  toolCallId?: string;
}

/**
 * Nhãn indicator suy ra từ các tin SAU tin người dùng cuối cùng:
 * tool còn chờ kết quả → nhãn của tool đó (chạy lại lời giải sau một lần hỏng là "sửa lỗi");
 * trợ lý đã có chữ → "Đang soạn"; chưa có gì → "Đang suy nghĩ".
 */
export function statusFromMessages(messages: readonly PhaseMessage[]): string {
  let start = messages.length;
  while (start > 0 && messages[start - 1]!.role !== "user") start -= 1;
  const turn = messages.slice(start);
  const answered = new Set(turn.filter((m) => m.role === "tool" && m.toolCallId).map((m) => m.toolCallId));
  const calls = turn.flatMap((m) => (m.role === "assistant" ? (m.toolCalls ?? []) : []));
  const pending = calls.filter((call) => !answered.has(call.id)).at(-1);
  if (pending) {
    const name = pending.function.name;
    // Chạy ngôn ngữ thứ hai không phải sửa lỗi: chỉ tính khi lần chạy gần nhất đã hỏng.
    const runs = new Set(calls.filter((c) => c.function.name === "run_solution").map((c) => c.id));
    const lastRun = turn.findLast((m) => m.role === "tool" && m.toolCallId && runs.has(m.toolCallId));
    if (name === "run_solution" && /^(verdict=(?!accepted)|CHƯA CHẠY)/.test(String(lastRun?.content ?? "")))
      return "Đang sửa lỗi…";
    return toolPhase(name);
  }
  const last = turn.at(-1);
  if (last?.role === "assistant" && typeof last.content === "string" && last.content.trim()) return "Đang soạn…";
  return "Đang suy nghĩ…";
}
