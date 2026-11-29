"use client";

import Image from "next/image";
import { useState } from "react";
import { canOptimizeImage } from "@codementor/utils";

/**
 * Ảnh bìa lấp đầy khung cha (khung cha phải `relative`). Tối ưu hỏng thì quay về ảnh gốc; ảnh gốc
 * cũng hỏng thì gọi `onError`.
 */
export function CoverImage({
  src,
  sizes,
  alt = "",
  className,
  onError,
}: {
  src: string;
  sizes: string;
  alt?: string;
  className?: string;
  onError?: () => void;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const unoptimized = failed === src || !canOptimizeImage(src);
  return (
    <Image
      alt={alt}
      className={className}
      fill
      onError={() => (unoptimized ? onError?.() : setFailed(src))}
      sizes={sizes}
      src={src}
      unoptimized={unoptimized}
    />
  );
}
