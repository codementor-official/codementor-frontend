"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArchiveIcon as Archive,
  BookOpenIcon as BookOpen,
  ChecksIcon as CheckCheck,
  CertificateIcon as Certificate,
  ClockIcon as Clock,
  ClockCountdownIcon as Stalled,
  GraduationCapIcon as GraduationCap,
  GlobeIcon as Globe,
  PencilSimpleLineIcon as PencilLine,
  ArrowCounterClockwiseIcon as RotateCcw,
  StarIcon as Star,
  TrashIcon as Trash2,
  ArrowUUpLeftIcon as Undo2,
  UserCheckIcon as UserCheck,
  XCircleIcon as XCircle,
} from "@phosphor-icons/react/ssr";
import type { ColumnDef } from "@tanstack/react-table";
import { ApiClientError } from "@codementor/api-client";
import { CONTENT_STATUS_LABELS, CONTENT_STATUS_TONES, LEVELS, LEVEL_LABELS } from "@codementor/types";
import { buttonClassName, Button, CompletionsPanel, type CompletionsQuery, ConfirmButton, CourseCover, ManagePage, ReasonButton, RejectDialogButton, Select, StatusBadge, useToast, type ViewMode, useUrlState } from "@codementor/ui";
import { ContentPreview } from "@/features/moderation/content-preview";
import { ExerciseTakedown } from "@/features/moderation/exercise-takedown";
import { useAdminApi } from "@/features/auth/admin-api";
import { certificatesApi, coursesApi, learningReportsApi, moderationApi, type AdminCourseListItem } from "@/lib/api";

const CLIENT_URL = (process.env.NEXT_PUBLIC_CLIENT_URL ?? "http://localhost:3000").replace(/\/+$/, "");
import type { ModerationDecision } from "@/features/moderation/types";
import { LecturerFilter, useLecturerOptions } from "@/features/shared/lecturer-filter";
import { KpiStrip, countOf, useSummary } from "@codementor/ui";
import { UpdatedRangeFilter, updatedRangeError } from "@/features/shared/updated-range-filter";

const STATUS_OPTIONS = ["pending_review", "rejected", "published", "archived"] as const;

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function CoursesPage() {
  const request = useAdminApi();
  const toast = useToast();
  const lecturers = useLecturerOptions();

  const [rows, setRows] = useState<AdminCourseListItem[]>([]);
  const [search, setSearch] = useUrlState("q", "");
  const [status, setStatus] = useUrlState("status", "");
  const [level, setLevel] = useUrlState("level", "");
  const [authorId, setAuthorId] = useUrlState("author", "");
  const [updatedFrom, setUpdatedFrom] = useUrlState("from", "");
  const [updatedTo, setUpdatedTo] = useUrlState("to", "");
  const [view, setView] = useUrlState<ViewMode>("view", "table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Id khoá học mà admin đã chọn gỡ luôn bài code đi kèm. */
  const [takedownFor, setTakedownFor] = useState<string | null>(null);
  const summary = useSummary(useCallback(() => coursesApi.summary(request), [request]));
  // Hoàn thành / học dở / chứng chỉ — cùng định nghĩa với trang Báo cáo học tập.
  const learning = useSummary(useCallback(() => learningReportsApi.get(request, 30), [request]));

  const rangeError = updatedRangeError(updatedFrom, updatedTo);
  const load = useCallback(async () => {
    if (rangeError) return;
    setLoading(true);
    setError(null);
    try {
      const page = await coursesApi.list(request, {
        q: search.trim() || undefined,
        status: status || undefined,
        level: level || undefined,
        authorId: authorId || undefined,
        updatedFrom: updatedFrom || undefined,
        updatedTo: updatedTo || undefined,
        limit: 50,
      });
      setRows(page.items);
    } catch (cause) {
      setError(describe(cause));
    } finally {
      setLoading(false);
    }
  }, [request, search, status, level, authorId, updatedFrom, updatedTo, rangeError]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const act = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await Promise.all([load(), summary.reload()]);
    } catch (cause) {
      toast.error(describe(cause));
    } finally {
      setBusy(false);
    }
  };

  const decide = (id: string, decision: ModerationDecision, reason?: string) =>
    act(() => moderationApi.decide(request, "courses", id, decision, reason, rows.find((r) => r.id === id)?.updatedAt,
      decision === "archive" && takedownFor === id).then(() => setTakedownFor(null)));

  const columns = useMemo<ColumnDef<AdminCourseListItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Khoá học",
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-3">
            <CourseCover className="h-12 w-20" src={row.original.coverImageUrl} title={row.original.title} />
            <div className="min-w-0">
              <p className="truncate font-medium">{row.original.title}</p>
              <p className="truncate text-xs text-muted-foreground">{row.original.slug}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Trạng thái",
        cell: ({ row }) => (
          <StatusBadge tone={CONTENT_STATUS_TONES[row.original.status as keyof typeof CONTENT_STATUS_TONES] ?? "neutral"}>
            {CONTENT_STATUS_LABELS[row.original.status as keyof typeof CONTENT_STATUS_LABELS] ?? row.original.status}
          </StatusBadge>
        ),
      },
      { accessorKey: "level", header: "Trình độ", cell: ({ row }) => LEVEL_LABELS[row.original.level as keyof typeof LEVEL_LABELS] ?? row.original.level },
      { accessorKey: "authorName", header: "Giảng viên", cell: ({ row }) => row.original.authorName ?? "—" },
      {
        id: "content",
        header: "Nội dung",
        cell: ({ row }) => `${row.original.totalChapters} chương · ${row.original.totalLessons} bài`,
        // Cột không có accessor nên `getValue` rỗng — tệp xuất phải có cùng chữ với bảng.
        meta: { exportValue: (row) => `${row.totalChapters} chương · ${row.totalLessons} bài` },
      },
      {
        accessorKey: "updatedAt",
        header: "Cập nhật",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{dateFormat.format(new Date(row.original.updatedAt))}</span>
        ),
      },
    ],
    [],
  );

  const activeFilterCount = [status, level, authorId, updatedFrom, updatedTo].filter(Boolean).length;

  return (
    <ManagePage
      activeFilterCount={activeFilterCount}
      columns={columns}
      drawer={{
        title: (row) => row.title,
        description: (row) =>
          `${CONTENT_STATUS_LABELS[row.status as keyof typeof CONTENT_STATUS_LABELS] ?? row.status} · ${row.authorName ?? "không rõ"}`,
        width: "wide",
        body: (row) => (
          <div className="space-y-6">
            <ContentPreview item={{ ...row, kind: "courses" }} />
            <section>
              <h3 className="mb-2 text-sm font-semibold">Học viên đã hoàn thành</h3>
              <CourseCompletions courseId={row.id} />
            </section>
          </div>
        ),
        footer: (row) => (
          <>
            <Link className={buttonClassName("outline")} href={`/courses/${row.id}`}>
              Mở chi tiết
            </Link>
            {row.status !== "published" && (
              <ConfirmButton
                confirmLabel="Xoá khoá học"
                description={`Xoá vĩnh viễn "${row.title}". Không xoá được nếu khoá học còn học viên đã ghi danh, đơn hàng hoặc lộ trình đang chứa nó — hệ thống sẽ báo cụ thể; khi đó hãy dùng Thu hồi (lưu trữ).`}
                onConfirm={() => act(() => coursesApi.remove(request, row.id))}
                title="Xoá khoá học này?"
                variant="outline"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Xoá
              </ConfirmButton>
            )}
            {row.status === "pending_review" && (
              <>
                <RejectDialogButton
                  decisions={[{ value: "reject", label: "Từ chối" }]}
                  description="Giảng viên sẽ nhận được đúng lý do này."
                  disabled={busy}
                  onConfirm={(decision, reason) => decide(row.id, decision as ModerationDecision, reason)}
                  placeholder="Vì sao từ chối?"
                  title="Từ chối khoá học"
                  variant="ghost"
                >
                  <XCircle aria-hidden="true" className="size-4" />
                  Từ chối
                </RejectDialogButton>
                <Button disabled={busy} onClick={() => void decide(row.id, "approve")}>
                  <CheckCheck aria-hidden="true" className="size-4" />
                  Duyệt
                </Button>
              </>
            )}
            {row.status === "published" && (
              <ReasonButton
                confirmLabel="Thu hồi"
                description={
                  <>
                    <ArchiveCourseNotice courseId={row.id} request={request} />
                    <ExerciseTakedown
                      checked={takedownFor === row.id}
                      courseId={row.id}
                      onChange={(checked) => setTakedownFor(checked ? row.id : null)}
                    />
                  </>
                }
                disabled={busy}
                onConfirm={(reason) => decide(row.id, "archive", reason)}
                placeholder="Vì sao thu hồi khoá học đang công khai này?"
                title="Thu hồi khoá học đang công khai?"
                variant="ghost"
              >
                <Archive aria-hidden="true" className="size-4" />
                Thu hồi
              </ReasonButton>
            )}
            {row.status === "archived" && (
              <Button disabled={busy} onClick={() => void decide(row.id, "restore")} variant="outline">
                <RotateCcw aria-hidden="true" className="size-4" />
                Khôi phục
              </Button>
            )}
          </>
        ),
      }}
      emptyMessage="Không có khoá học nào khớp bộ lọc."
      error={error}
      filters={
        <>
          <Select
            label="Trạng thái"
            onChange={setStatus}
            options={[{ value: "", label: "Mọi trạng thái" }, ...STATUS_OPTIONS.map((value) => ({ value, label: CONTENT_STATUS_LABELS[value] }))]}
            value={status}
          />
          <Select
            label="Trình độ"
            onChange={setLevel}
            options={[{ value: "", label: "Mọi trình độ" }, ...LEVELS.map((value) => ({ value, label: LEVEL_LABELS[value] }))]}
            value={level}
          />
          <LecturerFilter onChange={setAuthorId} options={lecturers} value={authorId} />
          <UpdatedRangeFilter from={updatedFrom} onFromChange={setUpdatedFrom} onToChange={setUpdatedTo} to={updatedTo} />
        </>
      }
      getRowId={(row) => row.id}
      icon={BookOpen}
      summary={
        <KpiStrip
          loading={summary.loading}
          metrics={[
            { icon: Globe, label: "Công khai", value: countOf(summary.data?.byStatus, "published") },
            { icon: Clock, label: "Chờ duyệt", value: countOf(summary.data?.byStatus, "pending_review") },
            { icon: PencilLine, label: "Bị từ chối", value: countOf(summary.data?.byStatus, "rejected") },
            { icon: Undo2, label: "Xin gỡ", value: summary.data?.removalRequested ?? null },
            { icon: UserCheck, label: "Lượt ghi danh", value: summary.data?.enrollments ?? null },
            { icon: Star, label: "Đánh giá TB", value: summary.data?.avgRating ?? null },
            { icon: GraduationCap, label: `Hoàn thành (${learning.data?.summary.completionRate ?? 0}%)`, value: learning.data?.summary.completed ?? null },
            { icon: Stalled, label: "Đang học dở", value: learning.data?.summary.inProgress ?? null },
            { icon: Certificate, label: "Chứng chỉ đã cấp", value: learning.data?.summary.certificates ?? null },
          ]}
        />
      }
      loading={loading}
      onClearFilters={() => {
        setStatus("");
        setLevel("");
        setAuthorId("");
        setUpdatedFrom("");
        setUpdatedTo("");
      }}
      onRefresh={() => Promise.all([load(), summary.reload()])}
      onSearchChange={setSearch}
      rows={rows}
      search={search}
      searchPlaceholder="Tìm theo tên hoặc slug…"
      title="Khoá học"
      view={{ mode: view, onModeChange: setView, renderCard: (row) => <CourseCard row={row} /> }}
    />
  );
}

function CourseCompletions({ courseId }: { courseId: string }) {
  const request = useAdminApi();
  const load = useCallback((query: CompletionsQuery) => certificatesApi.completions(request, "course", courseId, query), [request, courseId]);
  return <CompletionsPanel load={load} verifyBaseUrl={CLIENT_URL} />;
}

function CourseCard({ row }: { row: AdminCourseListItem }) {
  return (
    <div className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 truncate font-medium">{row.title}</p>
        <StatusBadge tone={CONTENT_STATUS_TONES[row.status as keyof typeof CONTENT_STATUS_TONES] ?? "neutral"}>
          {CONTENT_STATUS_LABELS[row.status as keyof typeof CONTENT_STATUS_LABELS] ?? row.status}
        </StatusBadge>
      </div>
      <p className="truncate text-xs text-muted-foreground">{row.slug}</p>
      <p className="text-sm text-muted-foreground">{row.authorName ?? "không rõ giảng viên"}</p>
      <div className="mt-auto flex items-center justify-between pt-2 text-xs text-muted-foreground">
        <span>{LEVEL_LABELS[row.level as keyof typeof LEVEL_LABELS] ?? row.level}</span>
        <span>
          {row.totalChapters} chương · {row.totalLessons} bài
        </span>
      </div>
    </div>
  );
}

function describe(cause: unknown): string {
  if (cause instanceof ApiClientError) {
    const body = cause.body as { message?: string } | undefined;
    return body?.message ?? cause.message;
  }
  return cause instanceof Error ? cause.message : "Thao tác thất bại";
}

/**
 * Nói trước hệ quả của Thu hồi: người đang học vẫn học tiếp, còn lộ trình công khai đang
 * chứa khoá này sẽ có một bước người mới không mở được (C-07). Lỗi tải thì chỉ bỏ phần lộ trình.
 */
function ArchiveCourseNotice({ courseId, request }: { courseId: string; request: ReturnType<typeof useAdminApi> }) {
  const [roadmaps, setRoadmaps] = useState<{ id: string; title: string }[] | null>(null);
  useEffect(() => {
    let alive = true;
    coursesApi
      .references(request, courseId)
      .then((refs) => alive && setRoadmaps(refs.roadmaps))
      .catch(() => alive && setRoadmaps([]));
    return () => {
      alive = false;
    };
  }, [courseId, request]);
  return (
    <span className="grid gap-2">
      <span>
        Khoá học sẽ rời khỏi danh mục công khai; học viên đã ghi danh hoặc đã mua vẫn học tiếp được. Giảng viên sẽ nhận được đúng lý do bạn nêu.
      </span>
      {roadmaps && roadmaps.length > 0 && (
        <span className="text-destructive">
          Khoá học đang nằm trong {roadmaps.length} lộ trình: {roadmaps.map((r) => `“${r.title}”`).join(", ")}. Khoá sẽ tự ẩn khỏi các lộ trình này với người chưa học và không còn tính vào tiến độ của họ; người đang học khoá vẫn thấy nó.
        </span>
      )}
    </span>
  );
}
