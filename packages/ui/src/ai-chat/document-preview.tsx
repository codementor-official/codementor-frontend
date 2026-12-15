"use client";

import { useEffect, useState } from "react";
import { DownloadSimpleIcon as Download, FileTextIcon as FileText } from "@phosphor-icons/react/ssr";
import { Modal } from "../modal";

export type PreviewKind = "image" | "video" | "frame" | "office" | "unsupported";

/** Cách xem một loại tệp ngay trên trang. Dùng chung với tab Tài liệu của nhóm học. */
export function previewKind(type: string): PreviewKind {
  const value = type.toLowerCase();
  if (["png", "jpg", "jpeg", "webp", "gif"].includes(value)) return "image";
  if (["mp4", "webm", "mov"].includes(value)) return "video";
  if (["doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(value)) return "office";
  if (["pdf", "txt", "md", "csv", "json", "js", "ts", "tsx", "css", "html"].includes(value)) return "frame";
  return "unsupported";
}

/** Tệp chữ thuần: vẽ bằng `<pre>` theo theme. Trong iframe, trình duyệt tô nó theo màu của HỆ
 *  ĐIỀU HÀNH chứ không theo theme của trang — nền đen giữa một dialog sáng. */
const TEXT_TYPES = ["txt", "md", "csv", "json", "js", "ts", "tsx", "css"];

export interface DocumentPreviewSource {
  /** URL đã ký, mở inline (`?preview=1`). `null` = không có tệp để xem. */
  url: string | null;
  docType: string;
  /** Dòng phụ dưới tên: loại · dung lượng… */
  meta?: string;
}

/**
 * Xem nhanh một tài liệu được đính kèm hoặc trích dẫn trong khung chat.
 * `load` chạy mỗi lần mở: URL đã ký chỉ sống vài phút, giữ lại từ lần trước là mở ra lỗi 403.
 */
export function DocumentPreviewModal({
  open,
  title,
  load,
  onClose,
}: {
  open: boolean;
  title: string;
  load: () => Promise<DocumentPreviewSource>;
  onClose: () => void;
}) {
  const [source, setSource] = useState<DocumentPreviewSource | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let alive = true;
    load()
      .then((value) => alive && setSource(value))
      .catch((cause: unknown) => alive && setError(cause instanceof Error ? cause.message : "Không mở được tài liệu."));
    return () => {
      alive = false;
      setSource(null);
      setError("");
    };
    // `load` thường là arrow dựng inline: chỉ chạy lại khi mở, không phải mỗi lần render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const kind = source ? previewKind(source.docType) : "unsupported";
  const url = source?.url ?? null;
  const download = url ? (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
    >
      <Download aria-hidden="true" className="size-3.5" />
      Mở tab mới
    </a>
  ) : null;

  return (
    <Modal open={open} onClose={onClose} title={title} description={source?.meta} width="lg" footer={download}>
      <div className="min-h-[50vh] rounded-lg bg-muted/50 p-2">
        {error ? (
          <Placeholder title={error} />
        ) : !source ? (
          <div className="h-[60vh] animate-pulse rounded-md bg-muted" aria-label="Đang tải tài liệu" />
        ) : !url ? (
          <Placeholder title="Tài liệu này không có tệp để xem trước" />
        ) : kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL S3 đã ký, host tuỳ cấu hình.
          <img src={url} alt={title} className="mx-auto max-h-[65vh] max-w-full rounded object-contain" />
        ) : kind === "video" ? (
          <video src={url} controls preload="metadata" className="mx-auto max-h-[65vh] w-full rounded bg-ink-fixed">
            Trình duyệt không hỗ trợ video.
          </video>
        ) : TEXT_TYPES.includes(source.docType.toLowerCase()) ? (
          <TextPreview url={url} title={title} />
        ) : kind === "frame" || kind === "office" ? (
          <iframe
            src={kind === "office" ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}` : url}
            title={title}
            className="h-[65vh] w-full rounded-md border border-border bg-card"
          />
        ) : (
          <Placeholder title="Định dạng này chưa xem trực tiếp được" hint="Mở ở tab mới để tải về." />
        )}
      </div>
    </Modal>
  );
}

/** Đọc chữ qua `fetch`; bucket chặn CORS thì quay về iframe — xấu màu nhưng vẫn đọc được. */
function TextPreview({ url, title }: { url: string; title: string }) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(url)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then((value) => alive && setText(value))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [url]);
  if (failed) return <iframe src={url} title={title} className="h-[65vh] w-full rounded-md border border-border bg-card" />;
  if (text === null) return <div className="h-[65vh] animate-pulse rounded-md bg-muted" aria-label="Đang tải tài liệu" />;
  return (
    <pre className="h-[65vh] overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-card p-4 font-mono text-sm leading-6 text-foreground">
      {text}
    </pre>
  );
}

function Placeholder({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <FileText aria-hidden="true" className="mb-3 size-10 text-muted-foreground/60" />
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
