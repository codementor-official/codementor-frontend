/**
 * Đính kèm đi vào CHÍNH nội dung tin nhắn, dưới dạng các dòng cuối:
 *
 *   [Đính kèm] Tài liệu "Đề cương.pdf" · id 3a6d…
 *
 * Định dạng này là hợp đồng với ai-service (Lecter đọc id từ đó) và nằm sẵn trong lịch sử
 * Mongo, nên KHÔNG đổi. Giao diện chỉ tách các dòng đó ra để vẽ thành chip, thay vì để người
 * soạn đọc lại một chuỗi id thô trong bong bóng của chính mình.
 */

export type AttachmentKind = "exercise" | "course" | "roadmap" | "document";

export const ATTACHMENT_LABELS: Record<AttachmentKind, string> = {
  exercise: "Bài code",
  course: "Khóa học",
  roadmap: "Lộ trình",
  document: "Tài liệu",
};

export interface MessageAttachment {
  kind: AttachmentKind;
  id: string;
  title: string;
}

const KIND_BY_LABEL = Object.fromEntries(
  Object.entries(ATTACHMENT_LABELS).map(([kind, label]) => [label, kind]),
) as Record<string, AttachmentKind>;

const LINE = /^\[Đính kèm\] (Bài code|Khóa học|Lộ trình|Tài liệu) "(.*)" · id (\S+)$/;

/** Phần ghép vào cuối tin nhắn; chuỗi rỗng khi không có gì. */
export function serializeAttachments(items: MessageAttachment[]): string {
  if (items.length === 0) return "";
  return (
    "\n\n" +
    items.map((item) => `[Đính kèm] ${ATTACHMENT_LABELS[item.kind]} "${item.title}" · id ${item.id}`).join("\n")
  );
}

/** Tách các dòng đính kèm ở CUỐI tin nhắn. Dòng giống hệt nằm giữa đoạn văn thì giữ nguyên. */
export function parseAttachments(content: string): { text: string; attachments: MessageAttachment[] } {
  const lines = content.split("\n");
  const attachments: MessageAttachment[] = [];
  while (lines.length > 0) {
    const match = LINE.exec(lines[lines.length - 1]!.trim());
    if (!match) break;
    lines.pop();
    attachments.unshift({ kind: KIND_BY_LABEL[match[1]!]!, title: match[2]!, id: match[3]! });
  }
  return { text: lines.join("\n").trimEnd(), attachments };
}
