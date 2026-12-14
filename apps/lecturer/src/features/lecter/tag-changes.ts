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

/**
 * Các dòng của thẻ "Sửa thông tin …". Bỏ trường không gửi và mảng rỗng (Lecter hay gửi
 * `removeTagIds: []`); chuỗi rỗng thì nói thẳng là XOÁ TRỐNG — `prerequisiteNote: ""` lưu xong là
 * mất ghi chú cũ, một dòng "prerequisiteNote:" để trống không cho ai thấy điều đó.
 */
export function metaChangeLines(changes: Record<string, unknown>): string[] {
  return Object.entries(changes).flatMap(([key, value]) => {
    if (value === undefined || (Array.isArray(value) && value.length === 0)) return [];
    if (key === "tagIds") return [`Gắn thêm chủ đề: ${(value as string[]).join(", ")} (chủ đề đang có được giữ)`];
    if (key === "removeTagIds") return [`Gỡ chủ đề: ${(value as string[]).join(", ")}`];
    if (value === "" || value === null) return [`${key}: (xoá trống)`];
    return [`${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`];
  });
}
