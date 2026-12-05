"use client";

import Link from "next/link";
import { ArrowLeftIcon as ArrowLeft } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { SegmentedTabs, type SegmentedTabOption } from "@codementor/ui";

/**
 * The frame all three studios share: a compact header strip, then a body that fills the
 * rest of the viewport so the split panes inside it have a height to divide.
 *
 * The three pages had grown identical copies of the back link, title, status line,
 * rejection notice, error and save-notice blocks — five stacked bordered strips before any
 * content. Here they occupy one row: kết quả thao tác đã chuyển sang toast, chỉ còn lý do
 * bị trả về ở lại vì nó là trạng thái chứ không phải thông báo.
 */
/**
 * Ô `rejectionReason` chỉ là "lý do bị trả về" ở trạng thái admin đã quyết. Lúc khác nó mang
 * ghi chú gửi duyệt hoặc lý do xin gỡ của chính tác giả, hiện thành lời admin là nói sai.
 */
export function returnedReason(status: string, reason: string | null | undefined): string | null {
  return ["rejected", "changes_requested", "archived", "hidden"].includes(status) ? (reason ?? null) : null;
}

export function StudioShell({
  backHref,
  backLabel,
  title,
  slug,
  status,
  meta,
  actions,
  tabs,
  rejectionReason,
  submissionNote,
  children,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  slug: string;
  /** StatusBadge for the current workflow state. */
  status: ReactNode;
  /** One line of counts — chapters, lessons, hours. */
  meta?: string;
  actions: ReactNode;
  tabs?: { options: SegmentedTabOption[]; value: string; onChange: (value: string) => void };
  /**
   * Lý do bài bị trả về. Ở lại trong tiêu đề chứ KHÔNG thành toast: nó là trạng thái hiện
   * tại của bản ghi, người soạn cần đọc lại nó suốt lúc đang sửa — còn kết quả một thao
   * tác ("Đã lưu", "Lưu thất bại") thì trôi qua được và đi bằng `useToast`.
   */
  rejectionReason?: string | null;
  /** Ghi chú tác giả chủ động gửi kèm lần duyệt hiện tại, không phải lý do Admin trả về. */
  submissionNote?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <header className="shrink-0 border-b border-border px-3 py-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            href={backHref}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {backLabel}
          </Link>

          {/* Tối thiểu 14rem (hoặc cả hàng trên màn hẹp): thiếu chỗ thì thanh tab xuống hàng,
              không bóp tên thành "…" và cắt badge trạng thái như ở studio lộ trình trên điện thoại. */}
          <div className="min-w-[min(100%,14rem)] flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-sm font-semibold">{title}</h1>
              <span className="shrink-0">{status}</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {slug}
              {meta && ` · ${meta}`}
            </p>
          </div>

          {tabs && (
            <SegmentedTabs onChange={tabs.onChange} options={tabs.options} value={tabs.value} />
          )}
          {actions}
        </div>

        {rejectionReason && (
          <p className="mt-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
            Lý do bị trả về: {rejectionReason}
          </p>
        )}
        {submissionNote && (
          <p className="mt-2 rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
            <strong className="text-foreground">Ghi chú gửi duyệt:</strong> {submissionNote}
          </p>
        )}
      </header>

      {/* Khoá theo tab: đổi tab thì khung mount lại và chạy `panel-in` một lần. */}
      <div className="animate-panel-in min-h-0 flex-1" key={tabs?.value}>
        {children}
      </div>
    </div>
  );
}

/** Scrollable, padded region for a studio tab that is a form rather than a pane split. */
export function StudioScroll({ children }: { children: ReactNode }) {
  return <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-3 pb-8">{children}</div>;
}
