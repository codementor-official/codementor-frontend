"use client";

import { useState } from "react";
import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/ssr";
import { CoverImage } from "./cover-image";

export function CourseCover({
  src,
  title,
  className = "size-11",
  sizes = "320px",
}: {
  src?: string | null;
  title: string;
  className?: string;
  /** Bề rộng hiển thị, để trình tối ưu chọn cỡ ảnh. Khung lớn hơn 320px thì truyền vào. */
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground ${className}`}
    >
      {src && !failed ? (
        <CoverImage
          alt={`Ảnh bìa ${title}`}
          className="object-contain"
          onError={() => setFailed(true)}
          sizes={sizes}
          src={src}
        />
      ) : (
        <BookOpen aria-hidden="true" className="size-[42%]" />
      )}
    </span>
  );
}
