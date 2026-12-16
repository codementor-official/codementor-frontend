"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { CopilotChatInput } from "@copilotkit/react-core/v2";
import { AiComposer, AttachmentChip, serializeAttachments, useAiRunGate, useToast } from "@codementor/ui";
import { useWorkspaceDocumentPreview } from "@/features/agent-chat/document-preview";
import { MAX_ATTACHMENTS, prepareDocument } from "./attach";
import { useLecterContext } from "./context";
import { LecterDocumentMenu } from "./document-menu";
import type { LecterAttachment } from "./types";

/**
 * Ô nhập của Lecter: slot `input` của CopilotChat, vẽ bằng `AiComposer` chung của bốn trợ lý.
 *
 * Vì sao phải là một slot chứ không phải prop trên `<CopilotChat>`: `CopilotChat` đặt
 * `inputValue`, `onInputChange` và `onSubmitMessage` SAU khi trải `...restProps`, nên ba prop đó
 * truyền từ ngoài vào bị ghi đè im lặng. Slot `input` là chỗ duy nhất nhận được hàm gửi thật để
 * bọc lại — và ở đây "bọc lại" nghĩa là ghép danh sách tài liệu đính kèm vào cuối tin nhắn.
 *
 * Không dùng `CopilotChatInput` gốc nữa (viên thuốc bo 28px, nút của nó): khung ngoài dưới đây
 * chép đúng phần định vị của nó — `containerRef` để CopilotChatView đo chiều cao ô nhập mà chừa
 * chỗ cho tin cuối, `positioning="absolute"` để ghim đáy, và khoảng chừa cho banner giấy phép.
 */

const FOOTNOTE = "Lecter không lưu bài. Bạn tự bấm Lưu ở studio.";

function Composer(props: ComponentProps<typeof CopilotChatInput>) {
  const { slug } = useLecterContext();
  const toast = useToast();
  const [items, setItems] = useState<LecterAttachment[]>([]);
  // Danh sách hiện tại, đọc được ĐỒNG BỘ: cờ gán trong updater của `setItems` thì React chạy sau
  // (lúc render), nên `attach` luôn tưởng không thêm được và báo "tối đa 4 tài liệu".
  const current = useRef<LecterAttachment[]>([]);
  const commit = useCallback((next: LecterAttachment[]) => {
    current.current = next;
    setItems(next);
  }, []);
  const patch = useCallback(
    (id: string, changes: Partial<LecterAttachment>) =>
      commit(current.current.map((item) => (item.id === id ? { ...item, ...changes } : item))),
    [commit],
  );

  // Huỷ mọi vòng chờ đang chạy khi ô nhập bị tháo — người soạn đóng drawer giữa chừng thì không
  // còn ai đọc kết quả, và một vòng poll sống sót sẽ gọi API mãi.
  const aborts = useRef<AbortController[]>([]);
  useEffect(
    () => () => {
      for (const controller of aborts.current) controller.abort();
    },
    [],
  );

  const remove = useCallback(
    (id: string) => commit(current.current.filter((item) => item.id !== id)),
    [commit],
  );

  const attach = useCallback(
    async (document: { id: string; title: string }) => {
      const previous = current.current;
      if (previous.some((item) => item.id === document.id)) return;
      if (previous.length >= MAX_ATTACHMENTS) {
        toast.error(`Mỗi lượt gửi tối đa ${MAX_ATTACHMENTS} tài liệu.`);
        return;
      }
      commit([...previous, { ...document, state: "indexing" }]);
      const controller = new AbortController();
      aborts.current.push(controller);
      try {
        const result = await prepareDocument(slug, document.id, controller.signal);
        patch(document.id, result);
        if (result.state === "failed")
          toast.error(`Không đọc được "${document.title}"${result.error ? `: ${result.error}` : "."}`);
      } catch (error) {
        if (controller.signal.aborted) return;
        patch(document.id, { state: "failed", error: error instanceof Error ? error.message : undefined });
        toast.error(error instanceof Error ? error.message : "Không xử lý được tài liệu.");
      }
    },
    [slug, toast, commit, patch],
  );

  // Tài liệu chưa xử lý xong thì Lecter đọc ra rỗng rồi nói sai với người soạn: khoá Gửi.
  const waiting = items.some((item) => item.state === "indexing");
  const { onSubmitMessage, onStop, isRunning, positioning, containerRef, keyboardHeight, value, onChange } = props;
  const [local, setLocal] = useState("");
  const text = value ?? local;
  const setText = onChange ?? setLocal;
  const preview = useWorkspaceDocumentPreview(slug);
  const { markSent } = useAiRunGate();

  const submit = () => {
    if (!onSubmitMessage || waiting || !text.trim()) return;
    // Tệp hỏng bị loại: id của nó vẫn tồn tại nhưng Lecter đọc ra rỗng.
    const ready = items.filter((item) => item.state === "ready");
    markSent();
    onSubmitMessage(
      text.trim() + serializeAttachments(ready.map(({ id, title }) => ({ kind: "document", id, title }))),
    );
    setText("");
    commit([]);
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
      <div className="pointer-events-auto mx-auto w-full max-w-3xl bg-card px-4 pb-3 pt-1">
        <AiComposer
          value={text}
          onChange={setText}
          onSubmit={submit}
          onStop={onStop}
          running={isRunning}
          canSend={Boolean(onSubmitMessage) && !waiting && Boolean(text.trim())}
          placeholder="Nhờ Lecter soạn bài từ tài liệu đã duyệt…"
          textareaProps={{ "aria-label": "Tin nhắn cho Lecter" }}
          chips={
            items.length
              ? items.map((item) => (
                  <AttachmentChip
                    key={item.id}
                    title={item.title}
                    state={item.state}
                    error={item.error}
                    onOpen={item.state === "failed" ? undefined : () => preview.open(item)}
                    onRemove={() => remove(item.id)}
                  />
                ))
              : undefined
          }
          leading={
            <LecterDocumentMenu
              slug={slug}
              selected={items.map(({ id, title }) => ({ id, title }))}
              onPick={(document) => void attach(document)}
              onRemove={remove}
            />
          }
          footnote={FOOTNOTE}
        />
      </div>
      {preview.modal}
    </div>
  );
}

/**
 * Kiểu của slot là `SlotValue<typeof CopilotChatInput>`, tức đòi cả những static gắn trên
 * namespace (`SendButton`, `TextArea`, …) chứ không chỉ chữ ký component. Chép chúng sang đây là
 * chín dòng mà không ai đọc: `renderSlotElement` chỉ gọi `React.createElement(slot, props)`.
 */
export const LecterComposer = Composer as unknown as typeof CopilotChatInput;
