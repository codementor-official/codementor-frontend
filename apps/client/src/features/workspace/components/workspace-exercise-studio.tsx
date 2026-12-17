"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleNotchIcon as Loader2 } from "@phosphor-icons/react/ssr";
import { Lecter } from "@codementor/ui/icons";
import {
  ExerciseBriefForm,
  ExerciseCodeForm,
  StudioShell,
  StudioScroll,
  clearDraft,
  draftStorageKey,
  exerciseBriefBlocker,
  readDraft,
  useDraftAutosave,
  type ExerciseContent,
  type ExerciseDraft,
  type StoredDraft,
  type TagOption,
} from "@codementor/solve";
import {
  Modal,
  StatusBadge,
  useResolvedTheme,
  useToast,
  StudioSplit,
} from "@codementor/ui";
import { BreadcrumbTitle } from "@/components/app-breadcrumb";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { messageOf, slugifyExercise, toLocalInput } from "../exercise-authoring";
import type {
  WorkspaceDetail,
  WorkspaceExerciseDetail,
  WorkspaceMember,
} from "../types";
import { LecterDrawer } from "../lecter/lecter-drawer";
import { applyPatch } from "../lecter/patch";
import type { LecterDraftPatch } from "../lecter/types";
import { WorkspaceMemberSelector } from "./workspace-member-selector";
import { useQuotaDialog } from "@/features/workspace-billing/quota-dialog";

const inputClass =
  "rounded-md border border-border bg-surface px-3 py-2 text-sm text-navy";

const EMPTY_CONTENT: ExerciseContent = {
  statement: "",
  ioMode: "function",
  testCases: [],
  languages: [],
  evaluation: { checker: "trimmed", stopOnFirstFailure: false },
};

type StudioTab = "content" | "assignment";

/** Ô hoặc thẻ trên form mà mỗi khoá trong đề nghị của Lecter đổ vào (id DOM). */
const PATCH_TARGETS: Record<string, string> = {
  title: "title",
  slug: "slug",
  summary: "summary",
  difficulty: "difficulty",
  xpReward: "xpReward",
  estimatedMinutes: "estimatedMinutes",
  timeLimitMs: "timeLimitMs",
  memoryLimitKb: "memoryLimitKb",
  statement: "studio-statement",
  constraints: "studio-statement",
  hints: "studio-statement",
  examples: "studio-statement",
  ioMode: "studio-io",
  signature: "studio-io",
  languages: "studio-languages",
  testCases: "studio-testcases",
  evaluation: "studio-grading",
};

/**
 * Khoảnh khắc chính của studio: agent vừa viết vào form của người soạn. Toast chỉ nói "đã
 * đưa vào"; vòng sáng chỉ ra ĐÚNG những ô nó đã chạm, để người soạn biết cần đọc lại chỗ nào
 * trước khi lưu — đúng nguyên tắc "AI đề xuất, con người quyết".
 */
function markPatchedFields(patch: LecterDraftPatch) {
  const keys = [
    ...Object.keys(patch),
    ...Object.keys(patch.content ?? {}),
    ...(patch.title ? ["slug"] : []),
  ];
  const ids = [...new Set(keys.map((key) => PATCH_TARGETS[key]).filter(Boolean))];
  // Hai frame: patch có thể vừa chuyển từ tab Giao bài sang Nội dung, form còn chưa mount.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const nodes = ids
        .map((id) => document.getElementById(id))
        .filter((node): node is HTMLElement => node !== null);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      nodes[0]?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
      for (const node of nodes) {
        node.classList.remove("lecter-applied");
        void node.offsetWidth; // áp hai lần liên tiếp vào cùng ô thì hiệu ứng chạy lại từ đầu
        node.classList.add("lecter-applied");
        // Chỉ nghe animation của CHÍNH nó: `animationend` nổi lên từ con (menu, thanh tiến độ
        // trong thẻ test case), và nghe lẫn thì vòng sáng bị gỡ trước khi chạy xong.
        const done = (event: AnimationEvent) => {
          if (event.target !== node) return;
          node.classList.remove("lecter-applied");
          node.removeEventListener("animationend", done);
        };
        node.addEventListener("animationend", done);
      }
    }),
  );
}

/**
 * Studio bài tập của Workspace — một TRANG, không phải hộp thoại.
 *
 * Chỉ có MỘT form soạn bài: nguồn còn lại (sinh bản nháp từ tài liệu đã duyệt) là một nút
 * mở hộp thoại rồi đổ kết quả vào chính form này. Trước đây chúng là các thẻ ngang hàng, nên
 * "Tự nhập" trông như một lựa chọn phải chọn lại sau mỗi lần nhập, còn nội dung đang soạn thì
 * biến mất khỏi màn hình lúc xem tab khác.
 */
export function WorkspaceExerciseStudio({
  slug,
  exerciseId,
}: {
  slug: string;
  exerciseId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const theme = useResolvedTheme();

  const [detail, setDetail] = useState<WorkspaceDetail | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [exercise, setExercise] = useState<WorkspaceExerciseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<StudioTab>("content");

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [statement, setStatement] = useState("");
  const [exerciseSlug, setExerciseSlug] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("30");
  // Cùng mặc định với workspace-service (`xpReward ?? 100`).
  const [xpReward, setXpReward] = useState("100");
  const [timeLimitMs, setTimeLimitMs] = useState("1000");
  const [memoryLimitKb, setMemoryLimitKb] = useState("262144");
  const [studioContent, setStudioContent] = useState<ExerciseContent>(EMPTY_CONTENT);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [tags, setTags] = useState<TagOption[]>([]);
  const [generatedByAi, setGeneratedByAi] = useState(false);

  const [dueAt, setDueAt] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const [aiOpen, setAiOpen] = useState(false);
  const quota = useQuotaDialog();

  const backHref = `/workspace/${encodeURIComponent(slug)}?tab=exercises`;
  const storageKey = draftStorageKey(
    "workspace-exercise",
    exerciseId ?? `new:${slug}`,
  );

  const canAssign =
    detail !== null &&
    (detail.currentMembership.role === "owner" ||
      detail.currentMembership.permissions.assign_exercise);
  // Owner's plan: deadlines, picking members and Lecter are paid; Free assigns to everyone.
  const advanced = detail?.plan.features.includes("advanced_assignments") ?? false;
  const isOwner = detail?.currentMembership.role === "owner";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [nextDetail, nextMembers, nextExercise] = await Promise.all([
          api.workspaces.detail(slug),
          api.workspaces.members(slug, { limit: 100 }),
          exerciseId
            ? api.workspaces.workspaceExerciseDetail(slug, exerciseId)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setDetail(nextDetail);
        setMembers(nextMembers.items.filter((member) => member.role !== "owner"));
        setExercise(nextExercise);
        if (nextExercise) {
          const content = nextExercise.content ?? {};
          setTitle(nextExercise.title);
          setSummary(nextExercise.summary ?? "");
          setDifficulty(nextExercise.difficulty);
          setStatement(String(content.statement ?? ""));
          setExerciseSlug(nextExercise.slug);
          setEstimatedMinutes(String(nextExercise.estimatedMinutes ?? 30));
          setXpReward(String(nextExercise.xp ?? 100));
          setTimeLimitMs(String(nextExercise.timeLimitMs ?? 1000));
          setMemoryLimitKb(String(nextExercise.memoryLimitKb ?? 262144));
          setStudioContent(content as ExerciseContent);
          setTagIds(nextExercise.tagIds ?? []);
          setDueAt(nextExercise.dueAt ? toLocalInput(nextExercise.dueAt) : "");
          setMemberIds(
            nextExercise.assignedMemberIds ??
              nextExercise.assignments?.map((assignment) => assignment.memberId) ??
              [],
          );
        }
      } catch (cause) {
        if (!cancelled) setError(messageOf(cause, "Không mở được Studio bài tập."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, exerciseId]);

  // Chủ đề chỉ để CHỌN: `POST /tags` dành cho admin và giảng viên, nên không truyền
  // `onCreateTag` — hỏng thì bỏ luôn khối chủ đề, soạn bài không dừng vì một ô phụ.
  useEffect(() => {
    let cancelled = false;
    api.tags
      .list()
      .then((loaded) => !cancelled && setTags(loaded))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const draft: ExerciseDraft = {
    slug: exerciseSlug || slugifyExercise(title),
    title,
    summary,
    difficulty,
    tagIds,
    xpReward,
    estimatedMinutes,
    timeLimitMs,
    memoryLimitKb,
    content: { ...studioContent, statement },
  };
  const updateDraft = (next: ExerciseDraft) => {
    setExerciseSlug(next.slug);
    setTitle(next.title);
    setSummary(next.summary);
    setDifficulty(next.difficulty as "easy" | "medium" | "hard");
    setTagIds(next.tagIds ?? []);
    setEstimatedMinutes(next.estimatedMinutes);
    if (next.xpReward !== undefined) setXpReward(next.xpReward);
    setTimeLimitMs(next.timeLimitMs);
    setMemoryLimitKb(next.memoryLimitKb);
    setStatement(next.content.statement ?? "");
    setStudioContent(next.content);
  };

  /**
   * Bản nháp KHÔNG tự đổ vào form nữa — nó chờ người soạn trả lời.
   *
   * Đổ thẳng thì người mở bài không có đường từ chối: nội dung trên màn hình đã bị thay,
   * và vì `dirty` bên dưới từng chỉ hỏi "có chữ hay không" nên form vừa bị thay đã được
   * ghi ngược lại vào localStorage. Bản nháp sống mãi, lần mở nào cũng khôi phục.
   */
  const askedKey = useRef<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<StoredDraft<ExerciseDraft> | null>(
    null,
  );
  useEffect(() => {
    // Chờ bản đã lưu về trước: hỏi sớm hơn thì effect nạp bài ghi đè mất thứ vừa khôi phục.
    if (loading || askedKey.current === storageKey) return;
    askedKey.current = storageKey;
    const stored = readDraft<ExerciseDraft>(storageKey);
    // Còn câu hỏi treo thì CHƯA bật tự lưu: bật sớm là ghi đè đúng bản đang hỏi.
    if (stored) setPendingDraft(stored);
    else setRestored(true);
  }, [loading, storageKey]);

  /**
   * Mốc so sánh: bản draft dựng từ bài đã lưu (hoặc form rỗng, với bài mới). "Chưa lưu" =
   * khác mốc này — không phải "có chữ trong ô tiêu đề", vì bài đang sửa thì ô nào cũng có
   * chữ sẵn và nháp không bao giờ được dọn.
   */
  const serialized = JSON.stringify(draft);
  // State, không phải ref: `dirty` bên dưới đọc mốc này ngay trong render, mà đổi ref không
  // kích hoạt render lại. Chốt mốc ngay trong render (không qua effect) — cùng giá trị
  // `serialized` của lần render đầu tiên có `loading = false`, như bản dùng effect trước đây.
  const [baseline, setBaseline] = useState<string | null>(null);
  if (!loading && baseline === null) setBaseline(serialized);

  const answer = (restore: boolean) => {
    if (restore && pendingDraft) {
      updateDraft(pendingDraft.value);
      toast.success("Đã khôi phục bản nháp chưa lưu");
    } else {
      clearDraft(storageKey);
    }
    setPendingDraft(null);
    setRestored(true);
  };

  const blocker = exerciseBriefBlocker(draft, { slugLocked: Boolean(exerciseId) });
  useDraftAutosave(storageKey, draft, {
    ready: restored,
    dirty: baseline !== null && serialized !== baseline,
  });

  /**
   * Áp một đề nghị của Lecter vào form — TỪNG PHẦN, không thay trọn gói.
   *
   * Không lưu gì cả: người soạn vẫn bấm "Lưu bài tập" như mọi lần. Đó là chủ ý — bài tập nhóm
   * không có trạng thái nháp (`createExercise` đặt luôn `status = published` rồi bắn thông báo
   * cho thành viên được giao), nên biểu mẫu này chính là vùng nháp duy nhất đang có.
   *
   * Drawer KHÔNG tự đóng: người soạn thường muốn nói tiếp ("thêm một case biên nữa"), và đóng
   * lại sau mỗi lần áp buộc họ mở lại rồi tìm lại hội thoại.
   */
  const applyLecterPatch = (patch: LecterDraftPatch) => {
    const next = applyPatch(draft, patch);
    updateDraft(patch.title && !exerciseId ? { ...next, slug: slugifyExercise(patch.title) } : next);
    setGeneratedByAi(true);
    setTab("content");
    markPatchedFields(patch);
    toast.success("Đã đưa vào biểu mẫu. Bấm Lưu khi bạn thấy ổn.");
  };

  const save = async () => {
    if (!title.trim() || !statement.trim()) {
      toast.error("Vui lòng nhập tiêu đề và đề bài");
      return;
    }
    setBusy(true);
    try {
      const content = { ...studioContent, statement: statement.trim() };
      const metadata = {
        tagIds,
        xpReward: Number(xpReward),
        estimatedMinutes: Number(estimatedMinutes) || null,
        timeLimitMs: Number(timeLimitMs) || 1000,
        memoryLimitKb: Number(memoryLimitKb) || 262144,
      };
      if (exercise) {
        await api.workspaces.updateWorkspaceExercise(slug, exercise.id, {
          ...metadata,
          title: title.trim(),
          summary: summary.trim() || null,
          difficulty,
          ...(canAssign
            ? { dueAt: dueAt ? new Date(dueAt).toISOString() : null, memberIds }
            : {}),
          content,
        });
      } else {
        await api.workspaces.createWorkspaceExercise(slug, {
          ...metadata,
          // Chỉ lúc tạo: slug của bài đã đăng bị khoá, và API cập nhật trả 400 nếu nhận nó.
          slug: draft.slug.trim(),
          title: title.trim(),
          summary: summary.trim() || undefined,
          difficulty,
          source: generatedByAi ? "ai" : "manual",
          dueAt: canAssign && dueAt ? new Date(dueAt).toISOString() : undefined,
          memberIds: canAssign ? memberIds : [],
          content,
        });
      }
      // Tắt tự lưu TRƯỚC khi xoá: `router.push` không tháo component ngay, nên còn một lần
      // render nữa — và với `ready` vẫn bật, lần đó ghi lại đúng bản nháp vừa xoá. Đó là lý
      // do lưu xong rồi mà lần vào sau vẫn bị hỏi khôi phục.
      setRestored(false);
      clearDraft(storageKey);
      toast.success(
        exercise ? "Đã cập nhật bài tập từ Studio" : "Đã tạo và phân công bài tập",
      );
      router.push(backHref);
    } catch (cause) {
      if (!quota.handle(cause, isOwner)) toast.error(messageOf(cause));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <p className="flex items-center gap-2 py-10 text-sm text-text-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        Đang mở Studio…
      </p>
    );
  }
  if (error || !detail) {
    return <p className="py-10 text-sm text-danger">{error ?? "Không có dữ liệu."}</p>;
  }

  // Backend already redacts content and rejects the PATCH (403); don't offer a form that can only fail.
  if (exercise && !exercise.canEdit) {
    return (
      <div className="py-10 text-sm text-text-muted">
        <p>Bạn không có quyền sửa bài tập này.</p>
        <Link className="mt-2 inline-block font-semibold text-primary underline" href={backHref}>
          Về danh sách bài tập nhóm
        </Link>
      </div>
    );
  }

  return (
    <>
      <BreadcrumbTitle slug={slug} title={detail.name} />
      {/* Đường dẫn trên đầu đọc "… › Nhóm AI › Two Sum": "exercises" và "studio" là đoạn
          trong suốt, còn id bài thì chỉ trang này biết tên thật của nó. */}
      <BreadcrumbTitle
        slug={exerciseId ?? "new"}
        title={exerciseId ? title || "Bài tập" : "Bài tập mới"}
      />
      <StudioShell
        backHref={backHref}
        backLabel="Bài tập nhóm"
        title={title || "Bài tập chưa đặt tên"}
        slug={draft.slug || "chưa có slug"}
        meta={`${timeLimitMs} ms · ${Math.round(Number(memoryLimitKb) / 1024)} MB`}
        status={
          <StatusBadge tone={exercise ? "success" : "neutral"}>
            {exercise ? "Đã đăng trong nhóm" : "Bài mới"}
          </StatusBadge>
        }
        tabs={{
          value: tab,
          onChange: (value) => setTab(value as StudioTab),
          options: [
            { value: "content", label: "Nội dung bài" },
            ...(canAssign ? [{ value: "assignment", label: "Giao bài" }] : []),
          ],
        }}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                advanced
                  ? setAiOpen(true)
                  : quota.show(
                      {
                        code: "WORKSPACE_FEATURE_LOCKED",
                        message: `Soạn bài bằng Lecter thuộc Quản lý bài tập nâng cao, không có trong gói ${detail.plan.name} của chủ nhóm.`,
                        details: { plan: detail.plan.name, feature: "advanced_assignments" },
                      },
                      isOwner,
                    )
              }
            >
              <Lecter />
              Lecter{!advanced && " · Plus+"}
            </Button>
            <Button
              size="sm"
              onClick={() => void save()}
              disabled={busy || blocker !== undefined}
              title={blocker}
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {exercise ? "Lưu thay đổi" : "Lưu bài tập"}
            </Button>
          </div>
        }
      >
        {tab === "content" ? (
          // `h-full` chạy được vì `AppContent` xếp trang này vào diện full-bleed: chuỗi
          // chiều cao liền mạch từ <html> xuống, không còn `min(74vh,860px)` đoán mò để lại
          // một dải trống dưới đáy.
          <div className="h-full overflow-hidden bg-bg/30">
            <StudioSplit
              start={{
                id: "workspace-brief",
                defaultSize: "50%",
                minSize: "30%",
                content: (
                  <div className="h-full overflow-y-auto p-3">
                    <ExerciseBriefForm
                      value={draft}
                      onChange={updateDraft}
                      slugLocked={Boolean(exerciseId)}
                      tagOptions={tags}
                    />
                  </div>
                ),
              }}
              end={{
                id: "workspace-code",
                defaultSize: "50%",
                minSize: "30%",
                content: (
                  <div className="h-full overflow-y-auto p-3">
                    <ExerciseCodeForm
                      value={draft}
                      onChange={updateDraft}
                      ai={api.aiStudio}
                      judge={api.judge}
                      theme={theme}
                    />
                  </div>
                ),
              }}
            />
          </div>
        ) : (
          <StudioScroll>
            <div className="space-y-4">
              {!advanced && (
                <p className="rounded-md border border-border-soft bg-surface px-3 py-2 text-xs text-text-muted">
                  Gói {detail.plan.name} của chủ nhóm giao bài cho cả nhóm, không đặt hạn nộp. Hạn nộp và giao cho từng
                  thành viên có trong gói Plus trở lên.
                </p>
              )}
              <label className="block text-xs font-medium text-text-muted">
                Hạn nộp của nhóm
                <input
                  type="datetime-local"
                  className={`${inputClass} mt-1 block w-full max-w-sm`}
                  value={dueAt}
                  disabled={!advanced}
                  onChange={(event) => setDueAt(event.target.value)}
                />
              </label>
              {advanced ? (
                <WorkspaceMemberSelector
                  members={members}
                  selectedIds={memberIds}
                  onChange={setMemberIds}
                />
              ) : (
                <label className="flex items-center gap-2 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={members.length > 0 && memberIds.length === members.length}
                    onChange={(event) => setMemberIds(event.target.checked ? members.map((m) => m.id) : [])}
                  />
                  Giao cho cả nhóm ({members.length} thành viên, không gồm chủ nhóm)
                </label>
              )}
            </div>
          </StudioScroll>
        )}
      </StudioShell>

      <Modal
        open={pendingDraft !== null}
        onClose={() => answer(false)}
        title="Khôi phục bản nháp chưa lưu?"
        description={
          pendingDraft
            ? `Lần sửa gần nhất: ${new Date(pendingDraft.savedAt).toLocaleString("vi-VN")}. Bỏ qua thì bản nháp bị xoá.`
            : undefined
        }
        width="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => answer(false)}>
              Bỏ bản nháp
            </Button>
            <Button onClick={() => answer(true)}>Khôi phục</Button>
          </div>
        }
      >
        <p className="text-sm text-text-muted">
          Lần trước bạn rời trang khi còn thay đổi chưa lưu.{" "}
          <span className="font-medium text-navy">
            {pendingDraft?.value.title?.trim() || "Bài chưa đặt tên"}
          </span>
        </p>
      </Modal>
      {quota.dialog}
      <LecterDrawer
        open={aiOpen}
        slug={slug}
        draft={draft}
        editingSaved={Boolean(exerciseId)}
        onClose={() => setAiOpen(false)}
        onApply={applyLecterPatch}
      />
    </>
  );
}
