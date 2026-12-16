"use client";

import { ReviewFlag } from "@/components/page/review-notice";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArchiveIcon as Archive, PencilSimpleIcon as Pencil, PlusIcon as Plus, ArrowCounterClockwiseIcon as RotateCcw, PathIcon as Route, PaperPlaneRightIcon as Send, ArrowUUpLeftIcon as Undo2 } from "@phosphor-icons/react/ssr";
import type { ColumnDef } from "@tanstack/react-table";
import { ApiClientError } from "@codementor/api-client";
import {
  Button,
  CourseCover,
  ManagePage,
  ReasonButton,
  Select,
  StatusBadge,
  buttonClassName,
  useToast,
  useUndoableDelete,
  useUrlState,
} from "@codementor/ui";
import { PageBody } from "@/components/page/page-body";
import { GuardedDeleteButton } from "@/features/delete/guarded-delete";
import { api } from "@/lib/api";
import { RoadmapDetail } from "@/features/content-detail/content-detail";
import { useAuth } from "@/providers/auth-provider";
import {
  CONTENT_STATUSES,
  CONTENT_STATUS_LABELS,
  CONTENT_STATUS_TONES,
  FIELDS,
  FIELD_LABELS,
  LEVEL_LABELS,
  type RoadmapListItem,
} from "@/features/roadmaps/types";
import { useEditedIds } from "@/features/review/edited-since-review";

type Tab = "mine" | "catalogue";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export default function RoadmapsPage() {
  return (
    <Suspense fallback={null}>
      <RoadmapsPageContent />
    </Suspense>
  );
}

function RoadmapsPageContent() {
  const edited = useEditedIds("roadmaps");
  const router = useRouter();
  const { user } = useAuth();
  // Breadcrumb ở studio trỏ về đây kèm id vì bản ghi không có trang riêng — mở sẵn drawer
  // của đúng lộ trình đó thay vì chỉ về danh sách trống trơn.
  const openId = useSearchParams().get("open");

  const toast = useToast();
  const [tab, setTab] = useUrlState<Tab>("tab", "mine");
  const [rows, setRows] = useState<RoadmapListItem[]>([]);
  const [search, setSearch] = useUrlState("q", "");
  const [field, setField] = useUrlState("field", "");
  const [status, setStatus] = useUrlState("status", "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { pendingIds, scheduleDelete } = useUndoableDelete();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { q: search || undefined, field: field || undefined };
      const page =
        tab === "mine"
          ? await api.roadmaps.mine({ ...params, status: status || undefined })
          : await api.roadmaps.catalogue(params);
      setRows(page.items);
    } catch (cause) {
      setError(describe(cause));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tab, search, field, status]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  const act = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await load();
    } catch (cause) {
      // Lỗi của thao tác đi bằng toast; dải lỗi dưới tiêu đề chỉ dành cho lỗi tải danh
      // sách — thứ vẫn còn đúng khi người dùng nhìn lên.
      toast.error(describe(cause));
    } finally {
      setBusy(false);
    }
  };

  const columns = useMemo<ColumnDef<RoadmapListItem, unknown>[]>(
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
              <ReviewFlag status={row.original.status} />
            </div>
          </div>
        ),
      },
      {
        accessorKey: "field",
        header: "Lĩnh vực",
        cell: ({ row }) => FIELD_LABELS[row.original.field],
      },
      {
        accessorKey: "courseCount",
        header: "Khóa học",
        cell: ({ row }) => `${row.original.courseCount}`,
      },
      {
        accessorKey: "estimatedHours",
        header: "Thời lượng",
        cell: ({ row }) =>
          row.original.estimatedHours ? `${row.original.estimatedHours} giờ` : "—",
      },
      ...(tab === "mine"
        ? [
            {
              accessorKey: "status",
              header: "Trạng thái",
              cell: ({ row }) => (
                <StatusBadge tone={CONTENT_STATUS_TONES[row.original.status]}>
                  {CONTENT_STATUS_LABELS[row.original.status]}
                </StatusBadge>
              ),
            } satisfies ColumnDef<RoadmapListItem, unknown>,
          ]
        : [
            {
              accessorKey: "authorName",
              header: "Tác giả",
              cell: ({ row }) =>
                row.original.createdBy === user?.id
                  ? "Của bạn"
                  : (row.original.authorName ?? "—"),
            } satisfies ColumnDef<RoadmapListItem, unknown>,
          ]),
      {
        accessorKey: "updatedAt",
        header: "Cập nhật",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {dateFormat.format(new Date(row.original.updatedAt))}
          </span>
        ),
      },
    ],
    [tab, user?.id],
  );

  const create = async () => {
    const roadmap = await api.roadmaps.create({
      title: "Lộ trình chưa đặt tên",
      field: "backend",
      level: "basic",
    });
    router.push(`/roadmaps/${roadmap.id}/studio`);
  };

  return (
    <PageBody>
      <ManagePage
        action={
          <Button onClick={() => void create()} type="button">
            <Plus aria-hidden="true" className="size-4" />
            Tạo lộ trình
          </Button>
        }
        activeFilterCount={[field, status].filter(Boolean).length}
        initialSelectedId={openId}
        icon={Route}
        columns={columns}
        drawer={{
          title: (row) => row.title,
          description: (row) =>
            `${FIELD_LABELS[row.field]} · ${LEVEL_LABELS[row.level]} · ${CONTENT_STATUS_LABELS[row.status]}`,
          body: (row) => <RoadmapDetail authorName={row.authorName} id={row.id} />,
          footer: (row) =>
            row.createdBy === user?.id ? (
              <>
                {row.status === "pending_review" ? (
                  <Button
                    disabled={busy}
                    onClick={() => act(() => api.roadmaps.withdraw(row.id))}
                    type="button"
                    variant="outline"
                  >
                    <Undo2 aria-hidden="true" className="size-4" /> Hủy gửi duyệt
                  </Button>
                ) : row.status === "archived" ? (
                  <Button
                    disabled={busy}
                    onClick={() => act(() => api.roadmaps.restore(row.id))}
                    type="button"
                    variant="outline"
                  >
                    <RotateCcw aria-hidden="true" className="size-4" /> Khôi phục
                  </Button>
                ) : (
                  <>
                    {(row.status !== "published" || edited(row.id) || row.editedSinceReview) && (
                      <Button
                        disabled={busy}
                        onClick={() => act(() => api.roadmaps.submit(row.id))}
                        type="button"
                        variant="outline"
                      >
                        <Send aria-hidden="true" className="size-4" />
                        {row.status === "published" ? "Gửi duyệt lại" : "Gửi duyệt"}
                      </Button>
                    )}
                    {row.status === "published" && (
                      <ReasonButton
                        confirmLabel="Gửi yêu cầu"
                        description="Lộ trình vẫn công khai cho tới khi quản trị viên duyệt yêu cầu này. Quản trị viên sẽ đọc được đúng lý do bạn nêu."
                        disabled={busy}
                        onConfirm={(reason) => act(() => api.roadmaps.requestRemoval(row.id, reason))}
                        placeholder="Vì sao bạn muốn gỡ lộ trình này xuống?"
                        title="Xin gỡ lộ trình đang công khai?"
                      >
                        <Archive aria-hidden="true" className="size-4" /> Xin gỡ xuống
                      </ReasonButton>
                    )}
                  </>
                )}
                {row.status !== "published" && (
                  <GuardedDeleteButton
                    busy={busy}
                    confirmText={`Lộ trình “${row.title}” sẽ bị xoá cùng danh sách khóa học bên trong. Bản thân các khóa học vẫn còn. Có vài giây để hoàn tác sau khi xác nhận.`}
                    loadReferences={() => api.roadmaps.references(row.id)}
                    noun="lộ trình"
                    onRemove={() =>
                      scheduleDelete({
                        id: row.id,
                        message: `Đã xoá lộ trình "${row.title}".`,
                        commit: () => api.roadmaps.remove(row.id),
                        onCommit: () => void load(),
                        onError: (error) => toast.error(describe(error)),
                      })
                    }
                  />
                )}
                <Link
                  className={buttonClassName()}
                  href={`/roadmaps/${row.id}/studio`}
                >
                  <Pencil aria-hidden="true" className="size-4" /> Mở studio
                </Link>
              </>
            ) : null,
        }}
        emptyMessage={
          tab === "mine" ? "Bạn chưa tạo lộ trình nào." : "Chưa có lộ trình nào được công khai."
        }
        error={error}
        filters={
          <>
            <Select
              label="Lĩnh vực"
              onChange={setField}
              options={[
                { value: "", label: "Mọi lĩnh vực" },
                ...FIELDS.map((value) => ({ value, label: FIELD_LABELS[value] })),
              ]}
              value={field}
            />
            {tab === "mine" && (
              <Select
                label="Trạng thái"
                onChange={setStatus}
                options={[
                  { value: "", label: "Mọi trạng thái" },
                  ...CONTENT_STATUSES.map((value) => ({
                    value,
                    label: CONTENT_STATUS_LABELS[value],
                  })),
                ]}
                value={status}
              />
            )}
          </>
        }
        getRowId={(row) => row.id}
        loading={loading}
        onClearFilters={() => {
          setField("");
          setStatus("");
        }}
        onRefresh={load}
        onSearchChange={setSearch}
        rows={rows.filter((row) => !pendingIds.has(row.id))}
        search={search}
        searchPlaceholder="Tìm theo tiêu đề hoặc slug…"
        tabs={{
          options: [
            { value: "mine", label: "Lộ trình của tôi" },
            { value: "catalogue", label: "Danh mục công khai" },
          ],
          value: tab,
          onChange: (value) => {
            setTab(value as Tab);
            setStatus("");
          },
        }}
        title="Lộ trình"
      />
    </PageBody>
  );
}


function describe(cause: unknown): string {
  if (cause instanceof ApiClientError) {
    const body = cause.body as { message?: string } | undefined;
    return body?.message ?? cause.message;
  }
  return cause instanceof Error ? cause.message : "Thao tác thất bại";
}
