"use client";

import { AiStatus, AttachmentChip, parseAttachments, statusFromMessages, useAiRunGate, UserMessage } from "@codementor/ui";
import { useAgent, type CopilotChatUserMessage } from "@copilotkit/react-core/v2";
import { useWorkspaceDocumentPreview } from "@/features/agent-chat/document-preview";
import { useLecterContext } from "./context";

/** Nội dung chữ của một tin AG-UI: chuỗi, hoặc mảng phần có `text`. */
export function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (part && typeof part === "object" && "text" in part ? String(part.text) : ""))
    .join("");
}

/**
 * Slot `messageView.userMessage`: tách các dòng `[Đính kèm] …` khỏi chữ và vẽ thành chip bấm
 * được, thay vì để người soạn đọc lại chuỗi id thô trong bong bóng của chính mình.
 */
function UserMessageSlot({ message }: { message: { content?: unknown } }) {
  const { slug } = useLecterContext();
  const preview = useWorkspaceDocumentPreview(slug);
  const { text, attachments } = parseAttachments(textOf(message.content));
  return (
    <div className="py-2">
      <UserMessage
        text={text}
        attachments={
          attachments.length
            ? attachments.map((item) => (
                <AttachmentChip key={item.id} kind={item.kind} title={item.title} onOpen={() => preview.open(item)} />
              ))
            : undefined
        }
      />
      {preview.modal}
    </div>
  );
}

/** Cùng lý do với `LecterComposer`: kiểu slot đòi cả static của namespace, `renderSlotElement` không đọc tới. */
export const LecterUserMessage = UserMessageSlot as unknown as typeof CopilotChatUserMessage;

/** Slot `messageView.cursor`: thay chấm đen của CopilotKit bằng indicator có nhãn. */
export function LecterStatus({ agentId }: { agentId: string }) {
  const { agent } = useAgent({ agentId });
  // `connect` (mở drawer, nạp lịch sử, hội thoại mới) cũng bật `isRunning`: chỉ hiện cho lượt gửi thật.
  if (!useAiRunGate().pending) return null;
  return (
    <div className="py-2">
      <AiStatus label={statusFromMessages(agent.messages)} />
    </div>
  );
}
