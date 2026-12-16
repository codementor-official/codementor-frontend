"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

/**
 * Tệp đính kèm chat nằm dưới `private/workspace-documents/…`: bucket chỉ mở đọc `public/*`, nên
 * URL thô lưu trong tin nhắn trả 403. Mọi chỗ vẽ link/ảnh tệp chat đi qua đây để đổi sang link ký.
 */
export const ChatSlugContext = createContext("");

const PRIVATE_PATH = "/private/workspace-documents/";
/** Link ký sống 15 phút; dùng lại 10 phút để không ký lại mỗi lần cuộn qua cùng một ảnh. */
const REUSE_MS = 10 * 60 * 1000;
const cache = new Map<string, { url: string; at: number }>();

function fresh(url: string) {
  const hit = cache.get(url);
  return hit && Date.now() - hit.at < REUSE_MS ? hit.url : null;
}

/** URL xem được cho `url`; `null` khi đang ký hoặc ký hỏng. Link ngoài trả nguyên. */
export function useViewableUrl(url: string): string | null {
  const slug = useContext(ChatSlugContext);
  const needsSigning = Boolean(slug) && url.includes(PRIVATE_PATH);
  const [signed, setSigned] = useState<string | null>(() => (needsSigning ? fresh(url) : null));

  useEffect(() => {
    if (!needsSigning || fresh(url)) return;
    let alive = true;
    api.workspaces
      .messageAttachmentView(slug, url)
      .then((result) => {
        cache.set(url, { url: result.url, at: Date.now() });
        if (alive) setSigned(result.url);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [needsSigning, slug, url]);

  if (!needsSigning) return url;
  return signed ?? fresh(url);
}

/** Link mở tệp chat ở tab mới, đã ký nếu cần. */
export function ViewableLink({
  url,
  className,
  children,
}: {
  url: string;
  className?: string;
  children: React.ReactNode;
}) {
  const href = useViewableUrl(url);
  if (!href) return <span className={className}>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}

/** Ảnh đính kèm chat. */
export function ViewableImage({ url, alt, className }: { url: string; alt: string; className?: string }) {
  const src = useViewableUrl(url);
  if (!src) return <span className={`block h-24 w-40 animate-pulse rounded-lg bg-border-soft ${className ?? ""}`} />;
  // Ảnh do thành viên tải lên, link ký của S3: next/image sẽ biến bộ tối ưu thành proxy mở.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} loading="lazy" />;
}
