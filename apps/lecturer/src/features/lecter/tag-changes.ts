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
