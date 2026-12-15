"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject, type TextareaHTMLAttributes } from "react";
import {
  ArrowUpIcon as ArrowUp,
  BookOpenIcon as BookOpen,
  CheckIcon as Check,
  CircleNotchIcon as Loader,
  CodeIcon as Code,
  FileTextIcon as FileText,
  PathIcon as Route,
  SquareIcon as Square,
  WarningIcon as Warning,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import type { AttachmentKind } from "./attachments";

/**
 * Bộ khung chung của bốn trợ lý AI (Lecter nhóm học, Lecter giảng viên, Tutor, Codey).
 *
 * Chỉ phần trình bày, không biết gì về CopilotKit: Lecter nối vào qua slot của CopilotChat,
 * Tutor và Codey dùng thẳng. Chỉ dùng token màu có ở CẢ client lẫn lecturer (`foreground`,
 * `muted`, `muted-foreground`, `border`, `card`, `primary`, `destructive`, `success`) — token
 * riêng của client như `navy` hay `text-faint` không tồn tại bên lecturer.
 */

const KIND_ICONS: Record<AttachmentKind, typeof FileText> = {
  document: FileText,
  exercise: Code,
  course: BookOpen,
  roadmap: Route,
};

export type AttachmentState = "ready" | "uploading" | "indexing" | "failed";

/** Một mục đính kèm: icon theo loại + tên. Bấm để xem, × để bỏ. */
export function AttachmentChip({
  kind = "document",
  title,
  state = "ready",
  error,
  suffix,
  onOpen,
  onRemove,
  removeDisabled,
}: {
  kind?: AttachmentKind;
  title: string;
  state?: AttachmentState;
  /** Lý do hỏng, hiện khi rê chuột và cho trình đọc màn hình. */
  error?: string;
  /** Chữ phụ mờ sau tên, ví dụ "· 3 đoạn". */
  suffix?: string;
  onOpen?: () => void;
  onRemove?: () => void;
  removeDisabled?: boolean;
}) {
  const Icon = KIND_ICONS[kind];
  const busy = state === "uploading" || state === "indexing";
  const failed = state === "failed";
  const note = state === "uploading" ? "đang tải…" : state === "indexing" ? "đang xử lý…" : failed ? "lỗi" : suffix;
  const body = (
    <>
      {busy ? (
        <Loader aria-hidden="true" className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
      ) : (
        <Icon aria-hidden="true" className={`size-3.5 shrink-0 ${failed ? "text-destructive" : "text-muted-foreground"}`} />
      )}
      <span className="truncate">{title}</span>
      {note && <span className={`shrink-0 ${failed ? "" : "text-muted-foreground"}`}>{note}</span>}
    </>
  );
  return (
    <span
      title={failed && error ? error : title}
      className={`inline-flex h-7 max-w-full items-center gap-1.5 rounded-lg border bg-card text-xs transition-colors ${
        failed ? "border-destructive/40 text-destructive" : "border-border text-foreground"
      } ${onOpen ? "hover:border-primary/60" : ""}`}
    >
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Xem ${title}`}
          className={`flex min-w-0 items-center gap-1.5 py-1 pl-2 ${onRemove ? "pr-0.5" : "pr-2"} text-left`}
        >
          {body}
        </button>
      ) : (
        <span className={`flex min-w-0 items-center gap-1.5 py-1 pl-2 ${onRemove ? "pr-0.5" : "pr-2"}`}>{body}</span>
      )}
      {failed && error && <span className="sr-only">{error}</span>}
      {onRemove && (
        <button
          type="button"
          aria-label={`Bỏ đính kèm ${title}`}
          disabled={removeDisabled}
          onClick={onRemove}
          className="mr-1 flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <X aria-hidden="true" className="size-3" />
        </button>
      )}
    </span>
  );
}

/** Nút vuông nhỏ trên hàng công cụ của composer (nút `+`…). */
export const composerIconButtonClass =
  "flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

/** Trần chiều cao: quá mức này thì textarea tự cuộn, không đẩy khung chat ra khỏi màn hình. */
const MAX_HEIGHT = 160;

/**
 * Ô soạn chung: thẻ bo 16px, chip đính kèm ở trên, textarea tự giãn, hàng nút ở dưới.
 * Gửi và Dừng chỉ có icon, cùng một chỗ.
 */
export function AiComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  running = false,
  canSend,
  placeholder,
  chips,
  leading,
  trailing,
  footnote,
  compact = false,
  disabled = false,
  textareaRef,
  textareaProps,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  running?: boolean;
  canSend: boolean;
  placeholder: string;
  chips?: ReactNode;
  /** Bên trái hàng nút, thường là nút `+`. */
  leading?: ReactNode;
  /** Bên phải, ngay trước nút Gửi (vòng hạn mức…). */
  trailing?: ReactNode;
  /** Dòng chữ nhỏ dưới thẻ. */
  footnote?: ReactNode;
  /** Bản hẹp cho panel cạnh trình soạn code (Codey). */
  compact?: boolean;
  disabled?: boolean;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  textareaProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange" | "placeholder" | "disabled">;
}) {
  const own = useRef<HTMLTextAreaElement | null>(null);
  const inner = textareaRef ?? own;

  /**
   * Phải đặt `height = "auto"` trước khi đọc `scrollHeight`: `scrollHeight` không bao giờ nhỏ
   * hơn chiều cao đang đặt, nên bỏ dòng đó thì ô nhập giữ nguyên độ cao của câu dài vừa gửi đi.
   */
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
    el.style.overflowY = el.scrollHeight > MAX_HEIGHT ? "auto" : "hidden";
  }, [inner, value]);

  const button = compact ? "size-7" : "size-8";
  return (
    <div>
      <div
        className={`border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors focus-within:border-muted-foreground/50 ${
          compact ? "rounded-xl p-1.5" : "rounded-2xl p-2"
        }`}
        onClick={(event) => {
          if (event.target === event.currentTarget) inner.current?.focus();
        }}
      >
        {chips && <div className="flex flex-wrap gap-1.5 px-0.5 pb-1.5">{chips}</div>}
        <textarea
          {...textareaProps}
          ref={inner}
          rows={1}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            textareaProps?.onKeyDown?.(event);
            if (event.defaultPrevented || event.key !== "Enter" || event.shiftKey) return;
            // Bộ gõ tiếng Việt dựng từ bằng nhiều phím: Enter lúc đang ghép chữ là để CHỌN từ.
            if (event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (canSend && !running) onSubmit();
          }}
          className={`block w-full min-w-0 resize-none border-0 bg-transparent px-1.5 py-1 text-foreground outline-none placeholder:text-muted-foreground/70 disabled:opacity-60 ${
            compact ? "text-xs leading-5" : "text-sm leading-6"
          }`}
        />
        <div className="mt-1 flex items-center gap-1.5">
          {leading}
          <div className="ml-auto flex items-center gap-1.5">
            {trailing}
            {running && onStop ? (
              <button
                type="button"
                aria-label="Dừng"
                title="Dừng"
                onClick={onStop}
                className={`flex ${button} shrink-0 items-center justify-center rounded-lg bg-foreground text-background transition-opacity hover:opacity-85`}
              >
                <Square aria-hidden="true" weight="fill" className="size-3.5" />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Gửi"
                title="Gửi"
                disabled={!canSend || running}
                onClick={onSubmit}
                className={`flex ${button} shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <ArrowUp aria-hidden="true" weight="bold" className={compact ? "size-3.5" : "size-4"} />
              </button>
            )}
          </div>
        </div>
      </div>
      {footnote && (
        <p className={`mt-1.5 px-1 leading-4 text-muted-foreground/80 ${compact ? "text-2xs" : "text-xs"}`}>{footnote}</p>
      )}
    </div>
  );
}

/** Tin của người dùng: chip đính kèm canh phải, bong bóng chữ ngay dưới. */
export function UserMessage({
  text,
  attachments,
  compact = false,
}: {
  text: string;
  attachments?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col items-end gap-1.5">
      {attachments && <div className="flex max-w-[85%] flex-wrap justify-end gap-1.5">{attachments}</div>}
      {text && (
        <p
          className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-muted text-foreground ${
            compact ? "px-3 py-2 text-xs leading-5" : "px-4 py-2.5 text-sm leading-6"
          }`}
        >
          {text}
        </p>
      )}
    </div>
  );
}

/** Glyph mặc định của AiStatus. */
export function AiSpark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-block animate-ai-spark leading-none text-primary ${className}`}>
      ✻
    </span>
  );
}

/**
 * Dòng "đang làm gì" ở cuối luồng tin: glyph động + nhãn có vệt sáng + số giây đã chạy.
 * Codey thay glyph bằng sprite mascot.
 */
export function AiStatus({ label, glyph, compact = false }: { label: string; glyph?: ReactNode; compact?: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div role="status" className={`flex items-center gap-2 ${compact ? "text-xs" : "text-sm"}`}>
      {glyph ?? <AiSpark className="text-base" />}
      <span className="ai-shimmer font-medium">{label}</span>
      {seconds >= 3 && <span className="text-xs tabular-nums text-muted-foreground/70">{seconds}s</span>}
    </div>
  );
}

/**
 * Một bước công cụ của agent: một dòng gọn, không khung.
 * `status` theo đúng ba giá trị của CopilotKit để renderer truyền thẳng.
 */
export function ToolStep({
  icon,
  label,
  status,
  detail,
  failed,
}: {
  icon?: ReactNode;
  label: string;
  status: "inProgress" | "executing" | "complete";
  detail?: string;
  failed?: boolean;
}) {
  const done = status === "complete";
  return (
    <div className="my-1 flex items-start gap-2 text-xs leading-5">
      <span className="mt-px flex size-4 shrink-0 items-center justify-center">
        {!done ? (
          <AiSpark className="text-sm" />
        ) : failed ? (
          <Warning aria-hidden="true" className="size-3.5 text-destructive" />
        ) : (
          <Check aria-hidden="true" weight="bold" className="size-3.5 text-success" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`flex items-center gap-1.5 ${done ? "text-muted-foreground" : "text-foreground"}`}>
          {icon && <span className="shrink-0 text-muted-foreground">{icon}</span>}
          <span className="min-w-0 break-words">{label}</span>
        </span>
        {detail && (
          <span className="mt-0.5 block whitespace-pre-wrap break-words text-xs text-muted-foreground/80">{detail}</span>
        )}
      </span>
    </div>
  );
}
