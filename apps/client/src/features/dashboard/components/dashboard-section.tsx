import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** A quiet text link for section headers: ink, never orange (orange is kept for the one action). */
export function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="shrink-0 rounded-sm text-xs font-medium text-text-muted underline-offset-4 transition-colors duration-150 hover:text-navy hover:underline">{children}</Link>;
}

/** Section title row. Sections are separated by space, not boxes; the title sits on the content. */
export function SectionHeading({ id, title, meta, children }: { id?: string; title: string; meta?: ReactNode; children?: ReactNode }) {
  return <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
    <h2 id={id} className="flex min-w-0 items-baseline gap-2 text-base font-semibold text-navy">
      {title}
      {meta != null && <span className="text-xs font-normal tabular-nums text-text-muted">{meta}</span>}
    </h2>
    {children}
  </div>;
}

export function DashboardEmpty({ text, href, action }: { text: string; href?: string; action?: string }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
    <p className="text-sm text-text-muted">{text}</p>
    {href && <Button href={href} size="sm" variant="outline">{action ?? 'Khám phá'}</Button>}
  </div>;
}

/** A failed section says which one, keeps the rest of the page usable, and offers a retry. */
export function DashboardUnavailable({ what, onRetry }: { what: string; onRetry: () => void }) {
  return <div role="status" className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
    <p className="text-sm text-text-muted">Chưa tải được {what}. Các phần khác vẫn dùng được.</p>
    <Button size="sm" variant="outline" onClick={onRetry}>Thử lại</Button>
  </div>;
}
