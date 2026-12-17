import { UUID } from "./curriculum-payload";

/**
 * Chủ đề sau khi áp đề xuất của Lecter: THÊM `add`, bỏ đúng `remove`, giữ phần còn lại.
 *
 * Trước đây `tagIds` thay cả tập: Lecter gắn thêm một chủ đề là mất hết chủ đề cũ, cùng kiểu lỗi
 * "thêm Go thì mất Python" của bài code. `undefined` = đề xuất không đụng tới chủ đề.
 */
export function nextTagIds(current: string[], add?: string[], remove?: string[]): string[] | undefined {
  if (!add?.length && !remove?.length) return undefined;
  const removed = new Set(remove ?? []);
  return [...new Set([...current.filter((id) => !removed.has(id)), ...(add ?? [])])];
}

/** Id chủ đề dùng được khi tạo bài: bỏ id tự đặt kiểu "queue", tối đa 8 như backend. */
export function realTagIds(tagIds: string[] | undefined): string[] {
  return [...new Set((tagIds ?? []).filter((id) => UUID.test(id)))].slice(0, 8);
}

/**
 * Trường Lecter THỰC SỰ muốn đổi. Model hay điền `""` hoặc `[]` cho mọi tham số tuỳ chọn nó không
 * dùng — đã thấy trên prod: nhờ gắn một chủ đề, đề xuất kèm `title: ""` và `description: ""`, bấm
 * lưu là xoá trắng tên khoá học. Chuỗi rỗng và mảng rỗng vì thế coi như KHÔNG GỬI; muốn xoá
 * một ô thì người soạn tự xoá trong studio.
 */
export function sentChanges<T extends Record<string, unknown>>(changes: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(changes).filter(
      ([, value]) =>
        value !== undefined &&
        value !== null &&
        !(typeof value === "string" && value.trim() === "") &&
        !(Array.isArray(value) && value.length === 0),
    ),
  ) as Partial<T>;
}

/** Các dòng của thẻ "Sửa thông tin …" — chỉ những trường `sentChanges` giữ lại. */
export function metaChangeLines(changes: Record<string, unknown>): string[] {
  return Object.entries(sentChanges(changes)).map(([key, value]) => {
    if (key === "tagIds") return `Gắn thêm chủ đề: ${(value as string[]).join(", ")} (chủ đề đang có được giữ)`;
    if (key === "removeTagIds") return `Gỡ chủ đề: ${(value as string[]).join(", ")}`;
    return `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`;
  });
}
