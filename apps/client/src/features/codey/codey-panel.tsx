"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import { PlusIcon as Plus } from "@phosphor-icons/react/ssr";
import { Codey as Bot } from "@codementor/ui/icons";
import { AiComposer, AiStatus, FieldError, fieldA11y, ToolStep, UserMessage } from "@codementor/ui";
import { length } from "@codementor/utils";
import { CodeyHistoryMenu } from "./codey-history-menu";
import { TOOL_LABELS } from "./codey-wiring";
import { useCodey } from "./session-store";

/** Gợi ý mở đầu. Câu về test chỉ hiện khi thật sự có test hỏng — nếu không nó là một lời mời
 *  dẫn tới câu trả lời "bạn chưa chạy bài nào cả". */
const CHIPS = [
  { text: "Gợi ý hướng tiếp cận", needsFailure: false },
  { text: "Giải thích đề bài giúp mình", needsFailure: false },
  { text: "Review code hiện tại của mình", needsFailure: false },
  { text: "Vì sao test của mình chưa đạt?", needsFailure: true },
  { text: "Code của mình có độ phức tạp bao nhiêu?", needsFailure: false },
];

export function CodeyPanel() {
  const { items, sending, send, stop, newSession, mascotVisible, toggleMascot, hasFailingRun } =
    useCodey();
  const endRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  // Cùng trần với Tutor (`AskAiDto.question` ≤ 4000): một câu hỏi vài chục nghìn chữ chỉ tốn token.
  const draftError = length(draft, "Câu hỏi", { max: 4000 });
  const submit = () => {
    const text = draft.trim();
    if (!text || sending || draftError) return;
    send(text);
    setDraft("");
  };

  // Cuộn xuống khi có tin mới hoặc khi Codey bắt đầu trả lời — nếu không, câu trả lời mọc ra
  // bên dưới mép khung và người dùng tưởng chưa có gì.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [items.length, sending]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-end gap-1 border-b border-border-soft px-2 py-1.5">
        <button
          type="button"
          title="Hội thoại mới"
          aria-label="Hội thoại mới"
          onClick={newSession}
          className="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg hover:text-navy"
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
        <CodeyHistoryMenu />
        <button
          type="button"
          title={mascotVisible ? "Ẩn mascot Codey" : "Hiện mascot Codey"}
          aria-label={mascotVisible ? "Ẩn mascot Codey" : "Hiện mascot Codey"}
          aria-pressed={mascotVisible}
          onClick={toggleMascot}
          className={`flex size-7 items-center justify-center rounded-md transition-colors ${
            mascotVisible
              ? "bg-border-soft text-navy"
              : "text-text-muted hover:bg-bg hover:text-navy"
          }`}
        >
          <Bot aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {items.length === 0 ? (
          <EmptyState onPick={send} hasFailingRun={hasFailingRun} />
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              if (item.kind === "user") {
                return <UserMessage key={item.id} text={item.text} compact />;
              }
              if (item.kind === "tool") return <ToolRow key={item.id} name={item.name} done={item.done} />;
              return (
                <div key={item.id} className="flex gap-2">
                  <span className="mascot-sprite mt-0.5 size-6 shrink-0" />
                  <div className="rich-text min-w-0 flex-1 text-xs leading-6 [&_pre]:overflow-x-auto">
                    <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{item.text}</ReactMarkdown>
                  </div>
                </div>
              );
            })}
            {sending && (
              <AiStatus
                compact
                label={statusLabel(items.at(-1))}
                glyph={<span className="mascot-sprite size-6 shrink-0" style={{ backgroundPosition: "100% 0%" }} />}
              />
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border-soft p-2.5">
        <AiComposer
          compact
          value={draft}
          onChange={setDraft}
          onSubmit={submit}
          onStop={stop}
          running={sending}
          canSend={Boolean(draft.trim()) && !sending && !draftError}
          placeholder="Hỏi Codey…"
          textareaProps={{ ...fieldA11y("codey-question", draftError), "aria-label": "Câu hỏi cho Codey" }}
          footnote={
            <>
              <kbd className="rounded border border-border px-1 font-sans">Shift</kbd> +{" "}
              <kbd className="rounded border border-border px-1 font-sans">Enter</kbd> để xuống dòng · Codey gợi ý
              hướng, không đưa lời giải hoàn chỉnh.
            </>
          }
        />
        <FieldError className="mt-1 text-xs" error={draftError} htmlFor="codey-question" />
      </div>
    </div>
  );
}

/**
 * Một dòng cho mỗi lời gọi tool.
 *
 * Học viên thấy Codey vừa đọc code hay kết quả chạy của mình, thay vì một ngữ cảnh ẩn — và khi
 * câu trả lời sai chỗ, dòng này là thứ nói cho họ biết Codey đã nhìn vào cái gì.
 */
function ToolRow({ name, done }: { name: string; done: boolean }) {
  const meta = TOOL_LABELS[name];
  const Icon = meta?.icon;
  return (
    <ToolStep
      icon={Icon && <Icon aria-hidden="true" className="size-3.5" />}
      label={meta?.label ?? name}
      status={done ? "complete" : "inProgress"}
    />
  );
}

/** Nhãn indicator: tool đang chạy thì nói đúng việc đó, đã có chữ thì "đang soạn". */
function statusLabel(last: ReturnType<typeof useCodey>["items"][number] | undefined): string {
  if (last?.kind === "tool" && !last.done) {
    const label = TOOL_LABELS[last.name]?.label;
    if (label) return `Đang ${label.charAt(0).toLowerCase()}${label.slice(1)}…`;
  }
  if (last && last.kind !== "user" && last.kind !== "tool" && last.text) return "Đang soạn…";
  return "Đang suy nghĩ…";
}

/** Màn hình rỗng: một lời mời và vài chip, không phải một khung trắng. */
function EmptyState({
  onPick,
  hasFailingRun,
}: {
  onPick: (text: string) => void;
  hasFailingRun: boolean;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-3 text-center">
      <span className="mascot-sprite mascot-sprite-idle size-16" />
      <p className="mt-3 text-sm font-bold text-navy">Bí ở đâu? Codey gợi ý từng bước.</p>
      <p className="mt-1.5 max-w-[19rem] text-2xs leading-5 text-text-muted">
        Codey đọc đề bài, code bạn đang viết và kết quả chạy gần nhất — rồi chỉ hướng, không đưa
        lời giải hoàn chỉnh.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-1.5">
        {CHIPS.filter((chip) => !chip.needsFailure || hasFailingRun).map((chip) => (
          <button
            key={chip.text}
            type="button"
            onClick={() => onPick(chip.text)}
            className="rounded-full border border-border px-2.5 py-1.5 text-2xs font-medium text-text-muted transition-colors hover:border-primary hover:text-primary"
          >
            {chip.text}
          </button>
        ))}
      </div>
    </div>
  );
}
