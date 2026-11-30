"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArchiveIcon as Archive,
  ChecksIcon as CheckCheck,
  ClockIcon as Clock,
  ClockCountdownIcon as Stalled,
  GraduationCapIcon as GraduationCap,
  ShuffleIcon as Shuffle,
  GlobeIcon as Globe,
  PencilSimpleLineIcon as PencilLine,
  ArrowCounterClockwiseIcon as RotateCcw,
  PathIcon as Route,
  TrashIcon as Trash2,
  ArrowUUpLeftIcon as Undo2,
  UserCheckIcon as UserCheck,
  XCircleIcon as XCircle,
} from "@phosphor-icons/react/ssr";
import type { ColumnDef } from "@tanstack/react-table";
import { ApiClientError } from "@codementor/api-client";
import {
  CONTENT_STATUS_LABELS,
  CONTENT_STATUS_TONES,
  FIELDS,
  FIELD_LABELS,
  LEVELS,
  LEVEL_LABELS,
} from "@codementor/types";
import { buttonClassName, Button, ConfirmButton, CourseCover, ManagePage, ReasonButton, RejectDialogButton, Select, StatusBadge, useToast, type ViewMode, useUrlState } from "@codementor/ui";
import { ContentPreview } from "@/features/moderation/content-preview";
import { useAdminApi } from "@/features/auth/admin-api";
import { KpiStrip, countOf, useSummary } from "@codementor/ui";
import { learningReportsApi, moderationApi, roadmapsApi, type AdminRoadmapListItem } from "@/lib/api";
import type { ModerationDecision } from "@/features/moderation/types";
import { LecturerFilter, useLecturerOptions } from "@/features/shared/lecturer-filter";
import { UpdatedRangeFilter, updatedRangeError } from "@/features/shared/updated-range-filter";

const STATUS_OPTIONS = ["pending_review", "changes_requested", "rejected", "published", "archived"] as const;

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function RoadmapsPage() {
  const request = useAdminApi();
  const toast = useToast();
  const lecturers = useLecturerOptions();

  const [rows, setRows] = useState<AdminRoadmapListItem[]>([]);
  const [search, setSearch] = useUrlState("q", "");
  const [status, setStatus] = useUrlState("status", "");
  const [field, setField] = useUrlState("field", "");
  const [level, setLevel] = useUrlState("level", "");
  const [authorId, setAuthorId] = useUrlState("author", "");
  const [updatedFrom, setUpdatedFrom] = useUrlState("from", "");
  const [updatedTo, setUpdatedTo] = useUrlState("to", "");
  const [view, setView] = useUrlState<ViewMode>("view", "table");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const summary = useSummary(useCallback(() => roadmapsApi.summary(request), [request]));
  const learning = useSummary(useCallback(() => learningReportsApi.get(request, 30), [request]));

  const rangeError = updatedRangeError(updatedFrom, updatedTo);
  const load = useCallback(async () => {
    if (rangeError) return;
    setLoading(true);
    setError(null);
    try {
      const page = await roadmapsApi.list(request, {
        q: search.trim() || undefined,
        status: status || undefined,
        field: field || undefined,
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
  }, [request, search, status, field, level, authorId, updatedFrom, updatedTo, rangeError]);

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
    act(() => moderationApi.decide(request, "roadmaps", id, decision, reason, rows.find((r) => r.id === id)?.updatedAt));

  const columns = useMemo<ColumnDef<AdminRoadmapListItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Lộ trình",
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
      { accessorKey: "field", header: "Lĩnh vực", cell: ({ row }) => FIELD_LABELS[row.original.field as keyof typeof FIELD_LABELS] ?? row.original.field },
      { accessorKey: "level", header: "Trình độ", cell: ({ row }) => LEVEL_LABELS[row.original.level as keyof typeof LEVEL_LABELS] ?? row.original.level },
      { accessorKey: "authorName", header: "Giảng viên", cell: ({ row }) => row.original.authorName ?? "—" },
      { accessorKey: "courseCount", header: "Khoá học", cell: ({ row }) => row.original.courseCount },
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

  const activeFilterCount = [status, field, level, authorId, updatedFrom, updatedTo].filter(Boolean).length;

  return (
    <ManagePage
      activeFilterCount={activeFilterCount}
      columns={columns}
      drawer={{
        title: (row) => row.title,
        description: (row) =>
          `${CONTENT_STATUS_LABELS[row.status as keyof typeof CONTENT_STATUS_LABELS] ?? row.status} · ${row.authorName ?? "không rõ"}`,
        width: "wide",
        body: (row) => <ContentPreview item={{ ...row, kind: "roadmaps" }} />,
        footer: (row) => (
          <>
            <Link className={buttonClassName("outline")} href={`/learning-paths/${row.id}`}>
              Mở chi tiết
            </Link>
            {row.status !== "published" && (
              <ConfirmButton
                confirmLabel="Xoá lộ trình"
                description={`Xoá vĩnh viễn "${row.title}". Không xoá được nếu lộ trình còn học viên đã ghi danh — hệ thống sẽ báo cụ thể; khi đó hãy dùng Thu hồi (lưu trữ).`}
                onConfirm={() => act(() => roadmapsApi.remove(request, row.id))}
                title="Xoá lộ trình này?"
                variant="outline"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Xoá
              </ConfirmButton>
            )}
            {row.status === "pending_review" && (
              <>
                <RejectDialogButton
                  decisions={[
                    { value: "request_changes", label: "Yêu cầu sửa" },
                    { value: "reject", label: "Từ chối" },
                  ]}
                  description="Giảng viên sẽ nhận được đúng lý do này."
                  disabled={busy}
                  onConfirm={(decision, reason) => decide(row.id, decision as ModerationDecision, reason)}
                  placeholder="Vì sao cần sửa hoặc từ chối?"
                  title="Từ chối / yêu cầu sửa lộ trình"
                  variant="ghost"
                >
                  <XCircle aria-hidden="true" className="size-4" />
                  Từ chối / Yêu cầu sửa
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
                description="Lộ trình sẽ rời khỏi danh mục công khai. Giảng viên sẽ nhận được đúng lý do này."
                disabled={busy}
                onConfirm={(reason) => decide(row.id, "archive", reason)}
                placeholder="Vì sao thu hồi lộ trình đang công khai này?"
                title="Thu hồi lộ trình đang công khai?"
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
      emptyMessage="Không có lộ trình nào khớp bộ lọc."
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
            label="Lĩnh vực"
            onChange={setField}
            options={[{ value: "", label: "Mọi lĩnh vực" }, ...FIELDS.map((value) => ({ value, label: FIELD_LABELS[value] }))]}
            value={field}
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
      icon={Route}
      summary={
        <KpiStrip
          loading={summary.loading}
          metrics={[
            { icon: Globe, label: "Công khai", value: countOf(summary.data?.byStatus, "published") },
            { icon: Clock, label: "Chờ duyệt", value: countOf(summary.data?.byStatus, "pending_review") },
            { icon: PencilLine, label: "Yêu cầu sửa", value: countOf(summary.data?.byStatus, "changes_requested") },
            { icon: Undo2, label: "Xin gỡ", value: summary.data?.removalRequested ?? null },
            { icon: UserCheck, label: "Lượt ghi danh", value: summary.data?.enrollments ?? null },
            { icon: Stalled, label: "Đang học", value: learning.data ? learning.data.summary.roadmapEnrollments - learning.data.summary.roadmapsCompleted : null },
            { icon: GraduationCap, label: "Hoàn thành", value: learning.data?.summary.roadmapsCompleted ?? null },
            { icon: Shuffle, label: "Bỏ qua thứ tự", value: learning.data?.summary.outOfOrderStarts ?? null },
          ]}
        />
      }
      loading={loading}
      onClearFilters={() => {
        setStatus("");
        setField("");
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
      title="Lộ trình học"
      view={{ mode: view, onModeChange: setView, renderCard: (row) => <RoadmapCard row={row} /> }}
    />
  );
}

function RoadmapCard({ row }: { row: AdminRoadmapListItem }) {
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
        <span>
          {FIELD_LABELS[row.field as keyof typeof FIELD_LABELS] ?? row.field} ·{" "}
          {LEVEL_LABELS[row.level as keyof typeof LEVEL_LABELS] ?? row.level}
        </span>
        <span>{row.courseCount} khoá học</span>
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
