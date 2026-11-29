/** Kích thước vừa trong khung `max`, giữ tỉ lệ, không phóng to. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Thu nhỏ và nén ảnh sang WebP ngay trong trình duyệt trước khi tải lên. Trả lại tệp gốc khi
 * không giải mã được, trình duyệt không xuất được WebP (Safari cũ trả về PNG) hoặc kết quả
 * không nhỏ hơn.
 */
export async function shrinkImage(file: File, max = 1600): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.webp`, { type: blob.type });
  } catch {
    return file;
  }
}
