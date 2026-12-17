"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { OpenInLecter } from "@/features/lecter/open-in-lecter";
import Link from "next/link";
import { PlayIcon as Play, FloppyDiskIcon as Save, PaperPlaneRightIcon as Send, WarningIcon as TriangleAlert, ArrowUUpLeftIcon as Undo2 } from "@phosphor-icons/react/ssr";
import { ApiClientError } from "@codementor/api-client";
import {
  BreadcrumbTitle,
  Button,
  Modal,
  PageHeader,
  StatusBadge,
  buttonClassName,
  useResolvedTheme,
  useToast,
  useUndoableDelete,
  StudioSplit,
  ConfirmButton,
  ReasonButton,
} from "@codementor/ui";
import { DangerZone } from "@/components/page/danger-zone";
import { StudioShell, returnedReason } from "@/components/page/studio-shell";
import { useUnsavedGuard } from "@/components/page/unsaved-guard";
import {
  clearDraft,
  draftStorageKey,
  readDraft,
  useDraftAutosave,
  type StoredDraft,
} from "@/hooks/use-studio-draft";
import {
  ExerciseBriefForm,
  ExerciseCodeForm,
  exerciseBriefBlocker,
  type ExerciseDraft,
} from "@/features/exercises/code-problem-form";
import {
  STATUS_LABELS,
  STATUS_TONES,
  type Exercise,
  type ExerciseStatus,
} from "@codementor/solve";
import { api, type Tag } from "@/lib/api";
import { checkDeletable } from "@/features/delete/guarded-delete";
import { describeApiError } from "@/features/lecter/proposal-card";
import { RevisionBanner } from "@/features/exercises/revision-banner";

function toDraft(exercise: Exercise): ExerciseDraft {
  return {
    slug: exercise.slug,
    title: exercise.title,
    summary: exercise.summary ?? "",
    difficulty: exercise.difficulty,
    // Form làm việc bằng chuỗi để ô nhập rỗng được; đổi sang số lúc gửi đi.
    estimatedMinutes: exercise.estimatedMinutes?.toString() ?? "",
    xpReward: exercise.xpReward.toString(),
    timeLimitMs: exercise.timeLimitMs.toString(),
    memoryLimitKb: exercise.memoryLimitKb.toString(),
    tagIds: exercise.tagIds ?? [],
    content: exercise.content ?? {},
  };
}

/**
 * Mã khởi tạo do judge sinh từ chữ ký mỗi lần mở studio, không phải thứ người soạn gõ: không tính
 * vào "có thay đổi chưa lưu". Không loại ra thì bài do Lecter tạo (chưa có mã khởi tạo) mở lên
 * là hỏi khôi phục nháp dù chưa sửa gì.
 */
function withoutStarters(draft: ExerciseDraft): ExerciseDraft {
  return {
    ...draft,
    content: {
      ...draft.content,
      languages: draft.content.languages?.map((language) => ({ ...language, starterCode: undefined })),
    },
  };
}

function numberOrNull(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function ExerciseStudioPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const toast = useToast();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [draft, setDraft] = useState<ExerciseDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Thứ chặn lưu do `ExerciseCodeForm` phát hiện (JSON hỏng, ngôn ngữ không diễn tả được chữ ký).
  const [codeProblem, setCodeProblem] = useState<string | undefined>(undefined);
  const onCodeProblem = useCallback((problem: string | undefined) => setCodeProblem(problem), []);
  const { scheduleDelete } = useUndoableDelete();
  const theme = useResolvedTheme();
  // Nháp phát hiện trong localStorage lúc mở trang, còn chờ người dùng chọn khôi phục
  // hay bỏ qua — xem effect nạp bài bên dưới và ô thoại render ở cuối component.
  const [pendingDraft, setPendingDraft] =
    useState<StoredDraft<ExerciseDraft> | null>(null);
  // Danh sách chủ đề để chọn. Hỏng thì thôi không hiện ô chọn — soạn bài không dừng lại
  // vì một từ vựng phụ không tải được.
  const [tags, setTags] = useState<Tag[]>([]);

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

  useEffect(() => {
    // Cờ hủy: rời trang trước khi request về thì response cũ không được ghi đè state
    // của màn hình kế tiếp.
    let cancelled = false;
    api.exercises
      .get(id)
      .then((loaded) => {
        if (cancelled) return;
        const nextDraft = toDraft(loaded);
        setExercise(loaded);
        setDraft(nextDraft);

        const stored = readDraft<ExerciseDraft>(
          draftStorageKey("exercise", id),
        );
        if (!stored) return;
        if (JSON.stringify(withoutStarters(stored.value)) === JSON.stringify(withoutStarters(nextDraft))) {
          clearDraft(draftStorageKey("exercise", id));
        } else {
          setPendingDraft(stored);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(describe(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setSaving(true);
    try {
      await action();
      // Nạp lại thay vì dùng câu trả lời của thao tác: gửi/hủy duyệt không trả `content`,
      // đem đặt vào bản nháp là studio trống trơn và lần "Lưu" sau ghi đè mất cả bài.
      const updated = await api.exercises.get(id);
      setExercise(updated);
      setDraft(toDraft(updated));
      toast.success(done);
    } catch (cause) {
      // Lỗi của một thao tác đi bằng toast; `error` chỉ còn giữ lỗi tải trang, thứ khiến
      // màn hình không vẽ được gì.
      toast.error(describe(cause));
      // Lượt ghi đầu (metadata) có thể đã thành công và đổi `updatedAt` trên máy chủ trước khi
      // lượt sau (nội dung) lỗi: không nạp lại phiên bản thì mọi lần "Lưu" sau đều 409 giả. Chỉ
      // lấy `updatedAt`, giữ nguyên bản nháp đang soạn.
      // Riêng 409 là bài đã đổi ở tab/máy khác — đúng lúc KHÔNG được nhận phiên bản mới.
      if (!(cause instanceof ApiClientError && cause.status === 409))
        void api.exercises
          .get(id)
          .then((fresh) =>
            setExercise((current) => (current ? { ...current, updatedAt: fresh.updatedAt } : current)),
          )
          .catch(() => undefined);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Metadata ở PostgreSQL, thân bài ở MongoDB — hai lệnh ghi, theo thứ tự metadata
   * trước. Ngược lại thì một tiêu đề sai kiểu sẽ chặn luôn cả phần nội dung vừa soạn.
   */
  const save = () =>
    draft &&
    exercise &&
    run(async () => {
      // `If-Match`: bài đã đổi ở tab/máy khác thì 409 thay vì đè lên (`run` nạp lại bài sau mỗi thao tác).
      await api.exercises.update(id, {
        // Chỉ gửi khi thực sự đổi: backend từ chối đổi slug của bài đã công khai.
        ...(draft.slug !== exercise.slug ? { slug: draft.slug } : {}),
        title: draft.title,
        summary: draft.summary || null,
        difficulty: draft.difficulty,
        estimatedMinutes: numberOrNull(draft.estimatedMinutes),
        xpReward: numberOrNull(draft.xpReward ?? "") ?? 0,
        timeLimitMs: numberOrNull(draft.timeLimitMs) ?? 1000,
        memoryLimitKb: numberOrNull(draft.memoryLimitKb) ?? 262144,
        tagIds: draft.tagIds ?? [],
      }, exercise.updatedAt);
      return api.exercises.saveContent(id, draft.content);
    }, "Đã lưu");

  // Trước early return: hook phải chạy ở mọi lần render.
  const dirty =
    Boolean(exercise && draft) &&
    JSON.stringify(withoutStarters(draft as ExerciseDraft)) !==
      JSON.stringify(withoutStarters(toDraft(exercise as Exercise)));
  useDraftAutosave(draftStorageKey("exercise", id), draft as ExerciseDraft, {
    ready: Boolean(exercise && draft),
    dirty,
  });
  const unsavedDialog = useUnsavedGuard(dirty);

  if (error && !exercise) {
    return (
      <div className="px-4 py-4 sm:px-5">
        <PageHeader title="Studio bài code" />
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      </div>
    );
  }

  if (!exercise || !draft) {
    return (
      <p className="px-4 py-4 text-sm text-muted-foreground sm:px-5">
        Đang tải…
      </p>
    );
  }

  const locked = exercise.status === "pending_review";
  const isPublic = exercise.status === "published" || Boolean(exercise.liveDuringReview);
  // Cùng bộ luật mà form đang tô đỏ từng ô — xem `exerciseBriefErrors`. Không khoá ở đây
  // thì nút "Lưu" vẫn bấm được và backend mới là nơi từ chối, sau một vòng mạng.
  const blocker =
    exerciseBriefBlocker(draft, {
      slugLocked: exercise.status === "published",
    }) ?? codeProblem;

  return (
    <>
      {unsavedDialog}
      <BreadcrumbTitle
        href={`/exercises?open=${id}`}
        slug={id}
        title={draft.title || exercise.slug}
      />
      <Modal
        description={
          pendingDraft
            ? `Bản nháp từ ${new Date(pendingDraft.savedAt).toLocaleString("vi-VN")}, chưa kịp lưu vào hệ thống.`
            : undefined
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                clearDraft(draftStorageKey("exercise", id));
                setPendingDraft(null);
              }}
              type="button"
              variant="outline"
            >
              Bỏ qua
            </Button>
            <Button
              onClick={() => {
                if (!pendingDraft) return;
                // Nháp lưu từ bản cũ có thể thiếu ô mới thêm (vd. `xpReward`) — giữ giá trị hiện tại.
                setDraft({ ...draft, ...pendingDraft.value });
                setPendingDraft(null);
              }}
              type="button"
            >
              Khôi phục thay đổi
            </Button>
          </div>
        }
        onClose={() => {
          clearDraft(draftStorageKey("exercise", id));
          setPendingDraft(null);
        }}
        open={pendingDraft !== null}
        title="Phát hiện thay đổi chưa lưu"
        width="sm"
      >
        <p className="flex items-start gap-2.5 text-sm text-muted-foreground">
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-warning"
          />
          Trang có vẻ đã bị tải lại hoặc mất mạng trước khi kịp lưu. Khôi phục
          để tiếp tục từ chỗ đang dở, hoặc bỏ qua để dùng đúng bản đã lưu trên
          hệ thống.
        </p>
      </Modal>
      <StudioShell
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <OpenInLecter id={id} kind="exercise" title={draft.title || exercise.slug} />
            <Link
              className={buttonClassName("outline")}
              href={`/exercises/${id}/solve`}
            >
              <Play aria-hidden="true" className="size-4" />
              Giải thử
            </Link>
            {locked ? (
              <Button
                disabled={saving}
                onClick={() =>
                  run(() => api.exercises.withdraw(id), "Đã hủy gửi duyệt")
                }
                type="button"
                variant="outline"
              >
                <Undo2 aria-hidden="true" className="size-4" />
                Hủy gửi duyệt
              </Button>
            ) : (
              <>
                <Button
                  disabled={saving || blocker !== undefined}
                  onClick={() => void save()}
                  title={blocker}
                  type="button"
                  variant="outline"
                >
                  <Save aria-hidden="true" className="size-4" />
                  {saving ? "Đang lưu…" : "Lưu"}
                </Button>
                {/* Gửi LẠI phải nói đã sửa gì (C-13), cùng luật với khoá học. */}
                {exercise.status !== "draft" ? (
                  <ReasonButton
                    confirmLabel="Gửi duyệt lại"
                    description="Người duyệt đã xem bản trước. Nói ngắn gọn bạn vừa sửa gì."
                    disabled={saving || blocker !== undefined}
                    onConfirm={(note) => run(() => api.exercises.submit(id, note), "Đã gửi duyệt")}
                    placeholder="Đã thêm test biên và sửa lời giải mẫu theo góp ý."
                    title="Gửi duyệt lại"
                    variant="default"
                  >
                    <Send aria-hidden="true" className="size-4" />
                    Gửi duyệt lại
                  </ReasonButton>
                ) : (
                  <Button
                    disabled={saving || blocker !== undefined}
                    title={blocker}
                    onClick={() => run(() => api.exercises.submit(id), "Đã gửi duyệt")}
                    type="button"
                  >
                    <Send aria-hidden="true" className="size-4" />
                    Gửi duyệt
                  </Button>
                )}
                {exercise.hasPendingRevision && (
                  <ConfirmButton
                    confirmLabel="Bỏ bản sửa"
                    description="Mọi thay đổi chưa được duyệt (thông tin, đề bài, test case, lời giải mẫu) sẽ bị xoá; bài quay về đúng bản đã duyệt gần nhất. Không hoàn tác được."
                    disabled={saving}
                    onConfirm={async () => {
                      try {
                        await api.exercises.discardRevision(id);
                        clearDraft(draftStorageKey("exercise", id));
                        window.location.reload();
                      } catch (cause) {
                        toast.error(describe(cause));
                      }
                    }}
                    title="Bỏ bản sửa chưa duyệt?"
                    variant="outline"
                  >
                    <Undo2 aria-hidden="true" className="size-4" />
                    Bỏ bản sửa
                  </ConfirmButton>
                )}
              </>
            )}
          </div>
        }
        backHref="/exercises"
        backLabel="Bài code"
        meta={`${exercise.timeLimitMs} ms · ${Math.round(exercise.memoryLimitKb / 1024)} MB${
          locked ? " · đang chờ duyệt nên không sửa được" : ""
        }`}
        rejectionReason={returnedReason(exercise.status, exercise.rejectionReason) ?? exercise.revisionFeedback ?? null}
        slug={exercise.slug}
        status={
          <span className="inline-flex gap-1">
            <StatusBadge tone={STATUS_TONES[exercise.status as ExerciseStatus]}>
              {STATUS_LABELS[exercise.status as ExerciseStatus]}
            </StatusBadge>
            {exercise.liveDuringReview && <StatusBadge tone="success">Vẫn công khai</StatusBadge>}
          </span>
        }
        title={draft.title || "Bài tập chưa đặt tên"}
      >
        {/* Bên trái là bài đọc ra sao, bên phải là bài chạy và chấm ra sao. Hai nửa dài
          gần bằng nhau và người soạn đi lại giữa chúng liên tục, nên chúng là hai pane
          cuộn độc lập chứ không phải một cột dài. */}
        <div className="h-full min-h-0 overflow-hidden rounded-xl border border-border bg-background/30">
          <StudioSplit
            start={{
              id: "brief",
              defaultSize: "50%",
              minSize: "25%",
              content: (
                <div className="h-full overflow-y-auto p-3">
                  {exercise.hasPendingRevision && <RevisionBanner revision={exercise} />}
                  <ExerciseBriefForm
                    onChange={setDraft}
                    readOnly={locked}
                    slugLocked={exercise.status === "published"}
                    onCreateTag={async (name) => {
                      const created = await api.tags.create(name);
                      // Đưa ngay vào từ vựng tại chỗ: không chờ tải lại thì chip mới vẫn có
                      // tên để hiện, và lần gõ sau đã thấy nó trong gợi ý.
                      setTags((current) =>
                        current.some((tag) => tag.id === created.id)
                          ? current
                          : [...current, created].sort((a, b) => a.name.localeCompare(b.name, "vi")),
                      );
                      return created;
                    }}
                    tagOptions={tags}
                    value={draft}
                  />

                  <div className="mt-6 border-t border-border pt-6">
                    <DangerZone
                      actionLabel="Xoá bài này"
                      confirmDescription={`Bài “${draft.title || exercise.slug}” sẽ bị xoá cùng đề bài, test case và lời giải mẫu. Có vài giây để hoàn tác sau khi xác nhận.`}
                      confirmTitle="Xoá bài code này?"
                      description={
                        isPublic
                          ? "Bài đã công khai thì không xoá được. Gỡ công khai trước."
                          : "Xoá bài code này cùng đề bài, test case và lời giải mẫu. Bài đang được khóa học, nhóm học tập hay học viên dùng thì không xoá được. Có vài giây để hoàn tác sau khi xác nhận."
                      }
                      disabled={saving || isPublic}
                      onConfirm={async () => {
                        const blocked = await checkDeletable(() => api.exercises.references(id));
                        if (blocked) {
                          toast.error(`${blocked} Hãy gỡ nội dung (lưu trữ) thay vì xoá.`);
                          return;
                        }
                        scheduleDelete({
                          id,
                          message: `Đã xoá bài code "${draft.title || exercise.slug}".`,
                          commit: () => api.exercises.remove(id),
                          onError: (cause) => toast.error(describeApiError(cause)),
                        });
                        router.push("/exercises");
                      }}
                      title="Xoá bài code"
                    />
                  </div>
                </div>
              ),
            }}
            end={{
              id: "code",
              defaultSize: "50%",
              minSize: "25%",
              content: (
                <div className="h-full overflow-y-auto p-3">
                  <ExerciseCodeForm
                    ai={api.aiStudio}
                    judge={api.judge}
                    onChange={setDraft}
                    onProblem={onCodeProblem}
                    readOnly={locked}
                    theme={theme}
                    value={draft}
                  />
                </div>
              ),
            }}
          />
        </div>
      </StudioShell>
    </>
  );
}

/** Thông điệp của backend nói rõ thiếu gì khi gửi duyệt; đừng thay bằng câu chung chung. */
function describe(cause: unknown): string {
  if (cause instanceof ApiClientError) {
    const body = cause.body as { message?: string } | undefined;
    return body?.message ?? cause.message;
  }
  return cause instanceof Error ? cause.message : "Thao tác thất bại";
}
