"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { BookOpenIcon as BookOpen, CodeIcon as Code2, FileTextIcon as FileText, PlusIcon as Plus, PathIcon as Route, UploadSimpleIcon as Upload } from "@phosphor-icons/react/ssr";
import { CopilotChatInput } from "@copilotkit/react-core/v2";
import { AiComposer, AttachmentChip, composerIconButtonClass, useAiRunGate, useToast } from "@codementor/ui";
import { DocumentUploadModal } from "@/features/documents/upload-modal";
import { uploadDocument, waitForReady } from "@/features/documents/upload";
import { AttachPicker } from "./attach-picker";
import {
  ATTACH_LABELS,
  MAX_ATTACHMENTS,
  useAttachedContent,
  type AttachKind,
  type AttachedItem,
} from "./use-attached-content";
import { useContentPreview } from "./use-content-preview";

/**
 * Ô nhập của Lecter: slot `input` của CopilotChat, vẽ bằng `AiComposer` chung của bốn trợ lý.
 * Khung ngoài chép đúng phần định vị của `CopilotChatInput` gốc (`containerRef` để khung chat
 * đo chiều cao ô nhập, `positioning="absolute"` để ghim đáy, chỗ chừa cho banner giấy phép).
 *
 * Vì sao phải là một slot chứ không phải prop trên `<CopilotChat>`: `CopilotChat` đặt
 * `inputValue`, `onInputChange` và `onSubmitMessage` SAU khi trải `...restProps`, nên ba prop đó
 * truyền từ ngoài vào bị ghi đè im lặng. Slot `input` là chỗ duy nhất nhận được hàm gửi thật để
 * bọc lại.
 *
 * Nút `+` là slot `addMenuButton` chứ không còn là `toolsMenu` dựng sẵn của CopilotKit.
 *
 * Đổi vì `ToolsMenuItem.label` khai kiểu `string` và CopilotKit thật sự ĐỐI XỬ với nó như chuỗi:
 * `filteredCommands` gọi `item.label.toLowerCase()` để lọc menu lệnh gạch chéo. Truyền một
 * ReactNode vào đó thì dropdown vẫn vẽ đúng icon, nhưng người soạn gõ "/" rồi một ký tự nữa là ô
 * nhập ném `label.toLowerCase is not a function`. Không có khe nào khác để nhét icon vào.
 *
 * Bỏ `toolsMenu` cũng bỏ luôn menu gạch chéo — `commandItems` rỗng thì `updateSlashState` không
 * bao giờ bật nó. Đó là thứ chưa ai dùng: nó chỉ lặp lại đúng ba mục của nút `+`.
 *
 * Đổi lại được một tầng bấm: ba loại nội dung nằm phẳng thay vì nấp sau submenu "Đính kèm".
 */

/** Cùng bộ icon với thanh điều hướng: `Route` là lộ trình ở mọi màn khác của app. */
const ICONS: Record<AttachKind, typeof Code2> = {
  exercise: Code2,
  course: BookOpen,
  roadmap: Route,
  document: FileText,
};

const ATTACH_KINDS = ["exercise", "course", "roadmap", "document"] as const;

/**
 * Menu đính kèm: nút `+` cộng một bảng chọn bốn loại nội dung, và một mục tải tệp mới.
 *
 * Hai đường tới cùng một chỗ: tệp tải lên từ đây nằm lại trang Tài liệu như mọi tệp khác, nên
 * "Tài liệu" ở trên và "Tải tài liệu lên" ở dưới không phải hai kho, chỉ là hai lối vào.
 *
 * Portal ra `body` và định vị bằng `getBoundingClientRect`, cùng lý do đã ghi ở `AttachPicker`:
 * ô nhập nằm trong một khung `pointer-events-none` + `absolute z-20`, nên một bảng chọn đặt tại
 * chỗ có thể bị cắt hoặc nằm dưới lớp khác. Mở LÊN TRÊN vì ô nhập nằm sát đáy màn hình.
 */
function AttachMenu({
  onPick,
  onUpload,
}: {
  onPick: (kind: AttachKind) => void;
  onUpload: () => void;
}) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!rect) return;
    const close = () => setRect(null);
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKeyDown);
    // `scroll` với `capture`: khung chat cuộn trong chính nó, sự kiện không nổi lên `window`.
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("mousedown", close);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("mousedown", close);
    };
  }, [rect]);

  return (
    <>
      <button
        aria-expanded={rect !== null}
        aria-haspopup="menu"
        aria-label="Đính kèm nội dung"
        className={composerIconButtonClass}
        onClick={() =>
          setRect((open) => (open ? null : (buttonRef.current?.getBoundingClientRect() ?? null)))
        }
        ref={buttonRef}
        type="button"
      >
        <Plus aria-hidden="true" className="size-[18px]" />
      </button>

      {rect &&
        createPortal(
          <div
            className="fixed z-50 w-44 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
            // `mousedown` trên document đóng menu; chặn ở đây để bấm vào chính nó không đóng
            // trước khi `click` của mục kịp chạy.
            onMouseDown={(event) => event.stopPropagation()}
            role="menu"
            style={{ bottom: window.innerHeight - rect.top + 8, left: rect.left }}
          >
            {ATTACH_KINDS.map((kind) => {
              const Icon = ICONS[kind];
              return (
                <button
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted"
                  key={kind}
                  onClick={() => {
                    setRect(null);
                    onPick(kind);
                  }}
                  role="menuitem"
                  type="button"
                >
                  <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                  {ATTACH_LABELS[kind]}
                </button>
              );
            })}
            <div className="my-1 h-px bg-border" role="separator" />
            <button
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted"
              onClick={() => {
                setRect(null);
                onUpload();
              }}
              role="menuitem"
              type="button"
            >
              <Upload aria-hidden="true" className="size-4 text-muted-foreground" />
              Tải tài liệu lên
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

function Composer(props: ComponentProps<typeof CopilotChatInput>) {
  const toast = useToast();
  const { items, attach, update, remove, clear, serialize } = useAttachedContent();
  const [picker, setPicker] = useState<AttachKind | null>(null);
  const [uploading, setUploading] = useState(false);

  // Huỷ mọi vòng chờ đang chạy khi ô nhập bị tháo — người soạn đóng tab giữa chừng thì không
  // còn ai đọc kết quả, và một `setInterval` sống sót sẽ gọi API mãi.
  const aborts = useRef<AbortController[]>([]);
  useEffect(
    () => () => {
      for (const controller of aborts.current) controller.abort();
    },
    [],
  );

  // Mở từ nút "Lecter" ở studio: đính kèm sẵn mục đang sửa rồi bỏ tham số khỏi URL.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const kind = q.get("attach");
    const id = q.get("attachId");
    if ((kind !== "exercise" && kind !== "course") || !id) return;
    attach({ kind, id, title: q.get("attachTitle") ?? id });
    window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần khi mở trang
  }, []);

  const full = () => {
    toast.error(`Mỗi lượt gửi tối đa ${MAX_ATTACHMENTS} mục đính kèm.`);
    return false;
  };

  const pick = (item: AttachedItem) => {
    if (!attach(item)) full();
  };

  const upload = async (files: File[]) => {
    for (const file of files) {
      // Chip xuất hiện NGAY, trước cả khi có id thật: người soạn phải thấy tệp mình vừa chọn
      // trong lúc chờ, chứ không phải một ô nhập im lặng vài chục giây.
      const placeholder = `upload:${crypto.randomUUID()}`;
      if (!attach({ kind: "document", id: placeholder, title: file.name, state: "uploading" })) {
        full();
        return;
      }
      const controller = new AbortController();
      aborts.current.push(controller);
      try {
        const created = await uploadDocument(file);
        // Đổi sang id THẬT: đó là thứ đi vào tin nhắn cho Lecter đọc.
        update(placeholder, { id: created.id, title: created.title, state: "indexing" });
        await waitForReady(created.id, controller.signal);
        update(created.id, { state: "ready" });
      } catch (cause) {
        if (controller.signal.aborted) return;
        update(placeholder, { state: "failed" });
        toast.error(cause instanceof Error ? cause.message : "Không tải được tài liệu.");
      }
    }
  };

  // Tệp chưa xử lý xong thì Lecter đọc ra rỗng rồi nói sai với giảng viên: khoá nút Gửi.
  const waiting = items.some((item) => item.state === "uploading" || item.state === "indexing");
  const { onSubmitMessage, onStop, isRunning, positioning, containerRef, keyboardHeight, value, onChange } = props;
  const [local, setLocal] = useState("");
  const text = value ?? local;
  const setText = onChange ?? setLocal;
  const preview = useContentPreview();
  const { markSent } = useAiRunGate();

  const submit = () => {
    // Giữ nguyên `undefined` khi agent chưa sẵn sàng: nút Gửi tắt tới lúc gửi được.
    if (!onSubmitMessage || waiting || !text.trim()) return;
    markSent();
    onSubmitMessage(text.trim() + serialize());
    setText("");
    clear();
  };

  return (
    <div
      data-copilotkit
      ref={containerRef}
      className={`pointer-events-none relative z-20 ${positioning === "absolute" ? "absolute inset-x-0 bottom-0" : ""}`}
      style={{
        transform: keyboardHeight ? `translateY(-${keyboardHeight}px)` : undefined,
        paddingBottom: "var(--copilotkit-license-banner-offset, 0px)",
      }}
    >
      <div className="pointer-events-auto mx-auto w-full max-w-3xl bg-background px-4 pb-3 pt-1">
        <AiComposer
          value={text}
          onChange={setText}
          onSubmit={submit}
          onStop={onStop}
          running={isRunning}
          canSend={Boolean(onSubmitMessage) && !waiting && Boolean(text.trim())}
          placeholder="Nhờ Lecter soạn bài code…"
          textareaProps={{ "aria-label": "Tin nhắn cho Lecter" }}
          chips={
            items.length
              ? items.map((item) => (
                  <AttachmentChip
                    key={item.id}
                    kind={item.kind}
                    title={item.title}
                    state={item.state}
                    onOpen={item.state === "failed" || item.state === "uploading" ? undefined : () => preview.open(item)}
                    onRemove={() => remove(item.id)}
                  />
                ))
              : undefined
          }
          leading={<AttachMenu onPick={setPicker} onUpload={() => setUploading(true)} />}
          footnote="Lecter có thể sai. Mọi thay đổi đều cần bạn xác nhận."
        />
      </div>
      {preview.modal}
      <AttachPicker
        attachedIds={items.map((item) => item.id)}
        kind={picker}
        onClose={() => setPicker(null)}
        onPick={pick}
      />
      <DocumentUploadModal
        maxBytes={20 * 1024 * 1024}
        maxFiles={MAX_ATTACHMENTS}
        onClose={() => setUploading(false)}
        onUpload={(files) => void upload(files)}
        open={uploading}
      />
    </div>
  );
}

/**
 * Kiểu của slot là `SlotValue<typeof CopilotChatInput>`, tức đòi cả những static gắn trên
 * namespace (`SendButton`, `TextArea`, …) chứ không chỉ chữ ký component. Chép chúng sang đây là
 * chín dòng mà không ai đọc: `renderSlotElement` chỉ gọi `React.createElement(slot, props)` và
 * không bao giờ chạm tới static của slot.
 */
export const LecterComposer = Composer as unknown as typeof CopilotChatInput;
