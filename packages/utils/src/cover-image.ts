/**
 * Ảnh nào đi qua được trình tối ưu ảnh của Next. Phải khớp `images.remotePatterns` trong
 * next.config.ts của từng app. URL có query (presigned) đổi sau mỗi lần ký nên tối ưu chỉ tốn hạn mức;
 * host lạ do giảng viên nhập thì trình tối ưu từ chối. Cả hai tải thẳng ảnh gốc.
 */
export function canOptimizeImage(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return !src.includes("?");
  return /^https:\/\/[^/?#]+\.amazonaws\.com\/[^?#]*$/.test(src);
}
