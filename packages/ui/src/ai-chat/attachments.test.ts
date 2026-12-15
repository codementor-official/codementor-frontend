/** Self-check: serialize → parse phải đi vòng không mất gì. Chạy: `pnpm test attachments`. */
import assert from "node:assert/strict";
import { parseAttachments, serializeAttachments, type MessageAttachment } from "./attachments";

const items: MessageAttachment[] = [
  { kind: "document", id: "3a6d3226-6664-4d2e-bbd4-dcbe3a663eb9", title: 'Bảng băm "và" heap' },
  { kind: "exercise", id: "ex-1", title: "Two Sum" },
];

const sent = "soạn bài tập bằng golang\n\ndòng hai" + serializeAttachments(items);
assert.deepEqual(parseAttachments(sent), { text: "soạn bài tập bằng golang\n\ndòng hai", attachments: items });

// Không đính kèm: giữ nguyên.
assert.deepEqual(parseAttachments("xin chào"), { text: "xin chào", attachments: [] });
assert.equal(serializeAttachments([]), "");

// Dòng đính kèm nằm giữa văn bản không phải đính kèm thật.
const middle = '[Đính kèm] Tài liệu "x" · id 1\ncâu hỏi';
assert.deepEqual(parseAttachments(middle), { text: middle, attachments: [] });

// Bản cũ của workspace (chỉ có "Tài liệu") vẫn đọc được.
assert.deepEqual(parseAttachments('hỏi\n\n[Đính kèm] Tài liệu "a.pdf" · id d1').attachments, [
  { kind: "document", id: "d1", title: "a.pdf" },
]);

console.log("ok");
