"use client";

import { useEffect, useRef, useState } from "react";
import { FileTextIcon as FileText, LightbulbIcon as Lightbulb, CircleNotchIcon as Loader2, PlusIcon as Plus } from "@phosphor-icons/react/ssr";
import { Tutor as Bot } from "@codementor/ui/icons";
import {
  AiComposer,
  AiStatus,
  AttachmentChip,
  composerIconButtonClass,
  FieldError,
  fieldA11y,
  Modal,
  UserMessage,
} from "@codementor/ui";
import { length } from "@codementor/utils";
import { AgentMarkdown } from "@/features/agent-chat/agent-markdown";
import { useWorkspaceDocumentPreview } from "@/features/agent-chat/document-preview";
import { EXPLAIN, QUOTES, splitAnswer } from "./answer-format";
import { useTutor, type TutorItem } from "./tutor-store";
import { TutorUsageRing } from "./usage-ring";
import type { AiCitation, TutorTurn } from "./types";

export type TutorCard = { icon: React.ComponentType<{ className?: string }>; title: string; description: string; prompt: string };

const BOT_BUBBLE =
  "min-w-0 flex-1 space-y-3 text-sm leading-7 text-text";

/** Các đoạn trích của CÙNG một tài liệu gom thành một chip: ba chip [S3][S4][S5] cùng tên chỉ là nhiễu. */
interface CitationGroup {
  documentId: string;
  title: string;
  items: AiCitation[];
}

function groupByDocument(citations: AiCitation[]): CitationGroup[] {
  const groups = new Map<string, CitationGroup>();
  for (const citation of citations) {
    const key = citation.documentId || citation.title;
    const group = groups.get(key) ?? { documentId: citation.documentId, title: citation.title, items: [] };
    group.items.push(citation);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function CitationChips({ citations, onCite }: { citations: AiCitation[]; onCite: (group: CitationGroup) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {groupByDocument(citations).map((group) => (
        <AttachmentChip
          key={group.documentId || group.title}
          title={group.title}
          suffix={`· ${group.items.length} đoạn`}
          onOpen={() => onCite(group)}
        />
      ))}
    </div>
  );
}

/**
 * Khung chat của Trợ lý AI. Ô soạn do màn hình cha giữ (`input`) để các nút gợi ý ở cột bên
 * điền vào được, và để câu hỏi còn nguyên khi lượt gửi hỏng.
 */
export function TutorChat({
  slug,
  ready,
  input,
  setInput,
  composerRef,
  notice,
  cards,
  exercises,
  onAttach,
}: {
  slug: string;
  ready: boolean;
  input: string;
  setInput: (value: string) => void;
  composerRef: React.RefObject<HTMLTextAreaElement | null>;
  /** Dòng nhắc trạng thái cấu hình (chưa có OpenAI key…), do màn hình cha quyết định. */
  notice: React.ReactNode;
  cards: TutorCard[];
  exercises: { title: string; prompt: string }[];
  /** Mở hộp chọn tài liệu (nút +). */
  onAttach: () => void;
}) {
  const tutor = useTutor();
  const [citation, setCitation] = useState<CitationGroup | null>(null);
  const preview = useWorkspaceDocumentPreview(slug);
  const scroll = useRef<HTMLDivElement>(null);
  // `AskAiDto.question` ≤ 4000 cũ, giữ nguyên trần. Không đếm ký tự — chỉ báo khi quá.
  const inputError = length(input, "Câu hỏi", { max: 4000 });
  const last = tutor.items.at(-1);
  const busy = tutor.running || tutor.opening;
  const canSend =
    tutor.enabled && ready && !busy && tutor.selected.length > 0 && Boolean(input.trim()) && !inputError;

  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [tutor.items.length, last?.text, last?.turn, tutor.step]);

  async function send() {
    if (!canSend) return;
    const question = input.trim();
    setInput("");
    // Hỏng trước khi có chữ (quyền, hạn mức, tài liệu hỏng): trả câu hỏi về ô soạn.
    if (!(await tutor.send(question))) setInput(question);
  }

  function pick(prompt: string) {
    setInput(prompt);
    composerRef.current?.focus();
  }

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      <div
        ref={scroll}
        role="log"
        aria-label="Nội dung hội thoại"
        aria-live="polite"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"
      >
        <div className="mx-auto min-h-full w-full max-w-3xl space-y-6">
          {tutor.opening ? (
            <p role="status" className="flex items-center gap-2 text-sm text-text-muted">
              <Loader2 className="size-4 animate-spin" />
              Đang mở hội thoại...
            </p>
          ) : (
            <>
              {!tutor.items.length && (
                <Welcome cards={cards} exercises={exercises} disabled={busy || !tutor.enabled} onPick={pick} />
              )}
              {tutor.items.map((item) => (
                <div key={item.id} className="space-y-4">
                  <UserMessage text={item.question} />
                  <Answer item={item} step={tutor.step} sources={tutor.sources} onCite={setCitation} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-4 pt-2">
        <div className="mx-auto w-full max-w-3xl space-y-2">
          {notice}
          {tutor.error && (
            <p role="alert" className="text-sm text-danger">
              {tutor.error} Câu hỏi của bạn vẫn được giữ lại để gửi lại.
            </p>
          )}
          <AiComposer
            value={input}
            onChange={setInput}
            onSubmit={() => void send()}
            onStop={tutor.stop}
            running={tutor.running}
            canSend={canSend}
            disabled={busy}
            textareaRef={composerRef}
            textareaProps={{ ...fieldA11y("ai-tutor-question", inputError), "aria-label": "Câu hỏi cho trợ lý" }}
            placeholder={
              !tutor.enabled
                ? "Chọn nhóm học tập để bắt đầu"
                : tutor.selected.length
                  ? "Bạn muốn hiểu gì trong tài liệu?"
                  : "Bấm + để chọn tài liệu làm nguồn"
            }
            chips={
              tutor.selected.length
                ? tutor.selected.map((doc) => (
                    <AttachmentChip
                      key={doc.id}
                      title={doc.title}
                      onOpen={() => preview.open(doc)}
                      onRemove={() => tutor.toggleDocument(doc, false)}
                      removeDisabled={busy}
                    />
                  ))
                : undefined
            }
            leading={
              <button
                type="button"
                aria-label="Chọn tài liệu"
                title="Chọn tài liệu"
                disabled={busy || !tutor.enabled}
                onClick={onAttach}
                className={composerIconButtonClass}
              >
                <Plus aria-hidden="true" className="size-[18px]" />
              </button>
            }
            trailing={<TutorUsageRing />}
            footnote={
              <>
                <kbd className="rounded border border-border px-1 font-sans">Shift</kbd> +{" "}
                <kbd className="rounded border border-border px-1 font-sans">Enter</kbd> để xuống dòng
              </>
            }
          />
          <FieldError className="text-xs" error={inputError} htmlFor="ai-tutor-question" />
        </div>
      </div>
      <CitationModal
        group={citation}
        onClose={() => setCitation(null)}
        onOpenDocument={(group) => {
          setCitation(null);
          preview.open({ id: group.documentId, title: group.title });
        }}
      />
      {preview.modal}
    </section>
  );
}

function Welcome({
  cards,
  exercises,
  disabled,
  onPick,
}: {
  cards: TutorCard[];
  exercises: { title: string; prompt: string }[];
  disabled: boolean;
  onPick: (prompt: string) => void;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 py-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
        <Bot className="size-6 text-text-muted" />
      </span>
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-navy">Hôm nay mình cùng học gì nhé?</h2>
        <p className="mx-auto max-w-md text-sm text-text-muted">
          Chọn tài liệu bằng nút + bên dưới, rồi hỏi điều bạn muốn hiểu. Câu trả lời luôn kèm nguồn để đối chiếu.
        </p>
      </div>
      <div className="grid w-full gap-3 text-left sm:grid-cols-3">
        {cards.map((card) => (
          <button
            key={card.title}
            type="button"
            disabled={disabled}
            onClick={() => onPick(card.prompt)}
            className="rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-bg disabled:opacity-50"
          >
            <card.icon className="mb-2 size-4 text-primary" />
            <b className="block text-xs text-navy">{card.title}</b>
            <span className="mt-0.5 block text-2xs text-text-faint">{card.description}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {exercises.map((item) => (
          <button
            key={item.title}
            type="button"
            disabled={disabled}
            onClick={() => onPick(item.prompt)}
            className="rounded-full border border-border px-3 py-1.5 text-xs text-text transition-colors hover:bg-bg disabled:opacity-50"
          >
            {item.title}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Một câu trả lời: đã đối chiếu, đang chảy, hoặc một câu thông báo khi lượt dừng sớm. */
function Answer({
  item,
  step,
  sources,
  onCite,
}: {
  item: TutorItem;
  step: string;
  sources: AiCitation[];
  onCite: (group: CitationGroup) => void;
}) {
  if (item.turn) return <GroundedAnswer turn={item.turn} onCite={onCite} />;
  if (item.live) return <LiveAnswer text={item.text} step={step} sources={sources} onCite={onCite} />;
  // Lượt dừng trước khi trả lời (tài liệu chưa xong, bị dừng tay): câu thông báo của server,
  // hoặc không có gì nếu lượt hỏng trước chữ đầu tiên.
  if (!item.text.trim()) return null;
  return (
    <div className="flex min-w-0">
      <div className={BOT_BUBBLE}>
        <AgentMarkdown content={item.text.replaceAll(QUOTES, "").replaceAll(EXPLAIN, "").trim()} />
      </div>
    </div>
  );
}

/** Lượt đã đối chiếu — đúng bố cục hai khối của AI Tutor cũ. */
function GroundedAnswer({ turn, onCite }: { turn: TutorTurn; onCite: (group: CitationGroup) => void }) {
  return (
    <div className="flex min-w-0">
      <div className={BOT_BUBBLE}>
        {!!turn.citations.length && <p className="text-xs font-semibold text-primary">Từ tài liệu của bạn</p>}
        <AgentMarkdown content={turn.answer} />
        {!!turn.citations.length && (
          <div className="border-t border-border-soft pt-3">
            <CitationChips citations={turn.citations} onCite={onCite} />
          </div>
        )}
        {turn.supplementalAnswer && <Supplemental content={turn.supplementalAnswer} />}
      </div>
    </div>
  );
}

function Supplemental({ content }: { content: string }) {
  return (
    <section className="space-y-2 rounded-lg border border-border bg-bg p-3">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-primary">
        <Lightbulb className="size-3.5" />
        Giải thích & mở rộng
      </h3>
      <p className="text-2xs text-text-muted">
        Phần diễn giải của AI; ví dụ và kiến thức bổ sung không phải trích nguyên văn từ tài liệu.
      </p>
      <AgentMarkdown content={content} />
    </section>
  );
}

/**
 * Lượt đang chạy. Trước chữ đầu tiên: dòng bước + chip nguồn vừa tìm được. Sau đó: hai khối
 * vẽ từ chữ đang chảy. Trích dẫn ở đây CHƯA đối chiếu nên vẽ nhạt và ghi rõ — khối "Từ tài
 * liệu của bạn" chỉ xuất hiện khi server đã kiểm từng câu.
 */
function LiveAnswer({
  text,
  step,
  sources,
  onCite,
}: {
  text: string;
  step: string;
  sources: AiCitation[];
  onCite: (group: CitationGroup) => void;
}) {
  const { quotes, explanation } = splitAnswer(text);
  return (
    <div className="flex min-w-0">
      <div className={BOT_BUBBLE}>
        {!!sources.length && !text && <CitationChips citations={sources} onCite={onCite} />}
        {!!quotes.length && (
          <div className="space-y-2 opacity-70">
            <p className="text-xs font-semibold text-text-muted">Trích dẫn · đang đối chiếu với tài liệu</p>
            {quotes.map((item, index) => (
              <blockquote key={index} className="whitespace-pre-wrap border-l-2 border-border pl-3 text-sm leading-7 text-text">
                {item.quote}
                {item.sourceId ? ` [${item.sourceId}]` : ""}
              </blockquote>
            ))}
          </div>
        )}
        {explanation && <Supplemental content={explanation} />}
        <AiStatus label={step || (text ? "Đang soạn…" : "Đang suy nghĩ…")} />
      </div>
    </div>
  );
}

function CitationModal({
  group,
  onClose,
  onOpenDocument,
}: {
  group: CitationGroup | null;
  onClose: () => void;
  onOpenDocument: (group: CitationGroup) => void;
}) {
  return (
    <Modal
      open={Boolean(group)}
      onClose={onClose}
      title={group?.title ?? "Nguồn tài liệu"}
      description={group ? `${group.items.length} đoạn được dùng làm nguồn trả lời` : undefined}
      width="lg"
      footer={
        group?.documentId ? (
          <button
            type="button"
            onClick={() => onOpenDocument(group)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <FileText aria-hidden="true" className="size-3.5" />
            Xem toàn văn
          </button>
        ) : undefined
      }
    >
      <div className="space-y-2">
        {group?.items.map((item) => (
          <section key={item.sourceId} className="rounded-lg border border-border bg-bg px-3 py-2.5">
            <p className="text-2xs font-medium text-text-faint">
              [{item.sourceId}]{item.page ? ` · Trang/slide ${item.page}` : ""}
            </p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-7 text-text">{item.excerpt}</p>
          </section>
        ))}
      </div>
    </Modal>
  );
}
