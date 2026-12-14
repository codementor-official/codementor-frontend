import type { ExerciseContent } from "@codementor/solve/types";

/**
 * Nội dung Lecter đề xuất được THÊM vào bài, không thay bài.
 *
 * Backend gộp ở cấp trên cùng, nên một mảng gửi lên thay cả mảng cũ: nhờ Lecter "thêm Go và
 * JavaScript" là mất Python, kèm lời giải mẫu của nó — Lecter cũng không đọc được lời giải đó để
 * gửi lại. Vì vậy:
 * - trường không gửi: giữ nguyên;
 * - `languages`: gộp theo `id`; trùng id thì phần gửi lên đè từng trường, trường vắng giữ cũ;
 * - `testCases`: gộp theo `order`, cùng quy tắc;
 * - mảng khác (ràng buộc, ví dụ, gợi ý) không có khoá nên vẫn thay cả mảng khi được gửi.
 *
 * Bỏ ngôn ngữ hay test case là việc của người soạn trong studio, không phải của Lecter.
 */
export function mergeExerciseContent(
  current: ExerciseContent | null | undefined,
  incoming: ExerciseContent,
): ExerciseContent {
  const base = current ?? {};
  const merged: ExerciseContent = { ...base };
  for (const [key, value] of Object.entries(incoming)) {
    if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
  }
  if (incoming.languages) {
    merged.languages = upsert(base.languages ?? [], incoming.languages, (item) => item.id);
  }
  if (incoming.testCases) {
    merged.testCases = upsert(base.testCases ?? [], incoming.testCases, (item) => item.order).sort(
      (a, b) => a.order - b.order,
    );
  }
  return merged;
}

function upsert<T extends object>(current: T[], incoming: T[], keyOf: (item: T) => unknown): T[] {
  const result = [...current];
  for (const item of incoming) {
    const index = result.findIndex((existing) => keyOf(existing) === keyOf(item));
    if (index === -1) result.push(item);
    else result[index] = { ...result[index], ...defined(item) };
  }
  return result;
}

function defined<T extends object>(item: T): Partial<T> {
  return Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined)) as Partial<T>;
}
