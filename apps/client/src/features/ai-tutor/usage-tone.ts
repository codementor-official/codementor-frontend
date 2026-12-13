/** Xanh khi còn nhiều, vàng từ 70%, đỏ từ 90%: đổi màu trước khi hết hẳn để người học kịp liệu. */
export function usageTone(used: number, limit: number): "ok" | "warn" | "danger" {
  const ratio = limit > 0 ? used / limit : 1;
  return ratio >= 0.9 ? "danger" : ratio >= 0.7 ? "warn" : "ok";
}
