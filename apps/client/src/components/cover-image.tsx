"use client";

import Image from "next/image";
import { useState } from "react";
import { canOptimizeImage } from "@/lib/cover-image";

/** Ảnh bìa lấp đầy khung cha (khung cha phải `relative`). Tối ưu hỏng thì quay về ảnh gốc. */
export function CoverImage({ src, sizes, className }: { src: string; sizes: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <Image
      alt=""
      className={className}
      fill
      onError={() => setFailed(src)}
      sizes={sizes}
      src={src}
      unoptimized={failed === src || !canOptimizeImage(src)}
    />
  );
}
