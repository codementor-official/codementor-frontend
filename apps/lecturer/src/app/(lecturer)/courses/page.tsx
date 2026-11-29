"use client";

import { ReviewFlag, ReviewNotice, RemovalPendingNotice } from "@/components/page/review-notice";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArchiveIcon as Archive,
  BookOpenIcon as BookOpen,
  FileTextIcon as FileText,
  TreeStructureIcon as ListTree,
  PencilSimpleIcon as Pencil,
  SealPercentIcon as BadgePercent,
  PlusIcon as Plus,
  ArrowCounterClockwiseIcon as RotateCcw,
  PaperPlaneRightIcon as Send,
  TrashIcon as Trash2,
  WarningIcon as TriangleAlert,
  ArrowUUpLeftIcon as Undo2,
} from "@phosphor-icons/react/ssr";
import type { ColumnDef } from "@tanstack/react-table";
import { ApiClientError } from "@codementor/api-client";
import {
  Button,
  CourseCover,
  DetailMeta,
  DetailRow,
  DetailSection,
  DrawerDetail,
  ManagePage,
  Modal,
  ReasonButton,
  Select,
  StatusBadge,
  buttonClassName,
  useToast,
  useUndoableDelete,
  useUrlState,
} from "@codementor/ui";
import { PageBody } from "@/components/page/page-body";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { LESSON_TYPE_LABELS, type CourseListItem } from "@/features/courses/types";
import {
  CONTENT_STATUSES,
  CONTENT_STATUS_LABELS,
  CONTENT_STATUS_TONES,
  LEVELS,
  LEVEL_LABELS,
} from "@/features/roadmaps/types";
import { useEditedIds } from "@/features/review/edited-since-review";

type Tab = "mine" | "catalogue";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export default function CoursesPage() {
  return (
    <Suspense fallback={null}>
      <CoursesPageContent />
    </Suspense>
  );
}

/**
 * `useSearchParams` đòi một `Suspense` bao ngoài — tách phần nội dung ra khỏi export mặc
 * định thay vì bọc cả trang, để không kéo theo cả bảng dữ liệu vào lần render đầu chờ đọc
 * query string.
 */
function CoursesPageContent() {
  const edited = useEditedIds("courses");
  const router = useRouter();
  const { user } = useAuth();
  // Breadcrumb ở studio trỏ về đây kèm id vì bản ghi không có trang riêng — mở sẵn drawer
  // của đúng khoá học đó thay vì chỉ về danh sách trống trơn.
  const openId = useSearchParams().get("open");

  const toast = useToast();
  const [tab, setTab] = useUrlState<Tab>("tab", "mine");
  const [rows, setRows] = useState<CourseListItem[]>([]);
  const [search, setSearch] = useUrlState("q", "");
  const [level, setLevel] = useUrlState("level", "");
  const [status, setStatus] = useUrlState("status", "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { pendingIds, scheduleDelete } = useUndoableDelete();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { q: search || undefined, level: level || undefined };
      const page =
        tab === "mine"
          ? await api.courses.mine({ ...params, status: status || undefined })
          : await api.courses.catalogue(params);
      setRows(page.items);
    } catch (cause) {
      setError(describe(cause));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tab, search, level, status]);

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

  const columns = useMemo<ColumnDef<CourseListItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Khóa học",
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
        accessorKey: "level",
        header: "Trình độ",
        cell: ({ row }) => LEVEL_LABELS[row.original.level],
      },
      {
        accessorKey: "totalChapters",
        header: "Nội dung",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.totalChapters} chương · {row.original.totalLessons} bài
          </span>
        ),
      },
      {
        accessorKey: "durationHours",
        header: "Thời lượng",
        cell: ({ row }) => (row.original.durationHours ? `${row.original.durationHours} giờ` : "—"),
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
            } satisfies ColumnDef<CourseListItem, unknown>,
          ]
        : [
            {
              accessorKey: "authorName",
              header: "Tác giả",
              cell: ({ row }) =>
                row.original.createdBy === user?.id ? "Của bạn" : (row.original.authorName ?? "—"),
            } satisfies ColumnDef<CourseListItem, unknown>,
          ]),
      {
        accessorKey: "updatedAt",
        header: "Cập nhật",
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap text-muted-foreground">
            {dateFormat.format(new Date(row.original.updatedAt))}
          </span>
        ),
      },
      ...(tab === "mine"
        ? [
            {
              id: "actions",
              header: "Thao tác",
              enableSorting: false,
              cell: ({ row }) => (
                // Một hàng: `flex-wrap` xếp hai nút chồng nhau và mỗi dòng của bảng cao gấp đôi.
                <div className="flex gap-1.5">
                  <Link
                    aria-label={`Mở studio ${row.original.title}`}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                    href={`/courses/${row.original.id}/studio`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Pencil aria-hidden="true" className="size-3.5" />
                    Mở studio
                  </Link>
                  <Link
                    aria-label={`Thiết lập giá và khuyến mãi ${row.original.title}`}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                    href={`/courses/${row.original.id}/studio?tab=metadata`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <BadgePercent aria-hidden="true" className="size-3.5" />
                    Giá & ưu đãi
                  </Link>
                </div>
              ),
            } satisfies ColumnDef<CourseListItem, unknown>,
          ]
        : []),
    ],
    [tab, user?.id],
  );

  const create = async () => {
    const course = await api.courses.create({ title: "Khóa học chưa đặt tên", level: "basic" });
    router.push(`/courses/${course.id}/studio`);
  };

  return (
    <PageBody>
      <ManagePage
        action={
          <Button onClick={() => void create()} type="button">
            <Plus aria-hidden="true" className="size-4" />
            Tạo khóa học
          </Button>
        }
        activeFilterCount={[level, status].filter(Boolean).length}
        initialSelectedId={openId}
        icon={BookOpen}
        columns={columns}
        drawer={{
          title: (row) => row.title,
          description: (row) =>
            `${LEVEL_LABELS[row.level]} · ${CONTENT_STATUS_LABELS[row.status]}`,
          body: (row) => <CourseDrawerBody row={row} />,
          footer: (row) =>
            (tab === "mine" || row.createdBy === user?.id) ? (
              <>
                {row.status === "pending_review" ? (
                  <Button
                    disabled={busy}
                    onClick={() => act(() => api.courses.withdraw(row.id))}
                    type="button"
                    variant="outline"
                  >
                    <Undo2 aria-hidden="true" className="size-4" /> Hủy gửi duyệt
                  </Button>
                ) : row.status === "archived" ? (
                  <Button
                    disabled={busy}
                    onClick={() => act(() => api.courses.restore(row.id))}
                    type="button"
                    variant="outline"
                  >
                    <RotateCcw aria-hidden="true" className="size-4" /> Khôi phục
                  </Button>
                ) : (
                  <>
                    {(row.status !== "published" || edited(row.id)) && (
                      <Button
                        disabled={busy}
                        onClick={() => act(() => api.courses.submit(row.id))}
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
                        description="Khóa học vẫn công khai cho tới khi quản trị viên duyệt yêu cầu này. Quản trị viên sẽ đọc được đúng lý do bạn nêu."
                        disabled={busy}
                        onConfirm={(reason) => act(() => api.courses.requestRemoval(row.id, reason))}
                        placeholder="Vì sao bạn muốn gỡ khóa học này xuống?"
                        title="Xin gỡ khóa học đang công khai?"
                      >
                        <Archive aria-hidden="true" className="size-4" /> Xin gỡ xuống
                      </ReasonButton>
                    )}
                  </>
                )}
                {row.status !== "published" && (
                  <DeleteCourseButton
                    busy={busy}
                    onRemove={() =>
                      scheduleDelete({
                        id: row.id,
                        message: `Đã xoá khoá học "${row.title}".`,
                        commit: () => api.courses.remove(row.id),
                        onCommit: () => void load(),
                        onError: (error) => toast.error(describe(error)),
                      })
                    }
                    row={row}
                  />
                )}
                <Link
                  className={buttonClassName()}
                  href={`/courses/${row.id}/studio`}
                >
                  <Pencil aria-hidden="true" className="size-4" /> Mở studio
                </Link>
                <Link
                  className={buttonClassName("outline")}
                  href={`/courses/${row.id}/studio?tab=metadata`}
                >
                  <BadgePercent aria-hidden="true" className="size-4" /> Giá & khuyến mãi
                </Link>
              </>
            ) : null,
        }}
        emptyMessage={
          tab === "mine" ? "Bạn chưa soạn khóa học nào." : "Chưa có khóa học nào được công khai."
        }
        error={error}
        filters={
          <>
            <Select
              label="Trình độ"
              onChange={setLevel}
              options={[
                { value: "", label: "Mọi trình độ" },
                ...LEVELS.map((value) => ({ value, label: LEVEL_LABELS[value] })),
              ]}
              value={level}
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
          setLevel("");
          setStatus("");
        }}
        onRefresh={load}
        onSearchChange={setSearch}
        // Ẩn ngay dòng đang chờ xoá thay vì đợi tải lại — khoản này không thay đổi dữ
        // liệu trên server cho tới khi hộp "Hoàn tác" dưới màn hết giờ.
        rows={rows.filter((row) => !pendingIds.has(row.id))}
        search={search}
        searchPlaceholder="Tìm theo tiêu đề hoặc slug…"
        tabs={{
          options: [
            { value: "mine", label: "Khóa học của tôi" },
            { value: "catalogue", label: "Danh mục công khai" },
          ],
          value: tab,
          onChange: (value) => {
            setTab(value as Tab);
            setStatus("");
          },
        }}
        title="Khóa học"
      />
    </PageBody>
  );
}

function CourseDrawerBody({ row }: { row: CourseListItem }) {
  return (
    <DrawerDetail
      key={row.id}
      load={async () => {
        const [course, refs] = await Promise.all([
          api.courses.get(row.id),
          api.courses.references(row.id).catch(() => ({ roadmaps: [] })),
        ]);
        return { course, referencingRoadmaps: refs.roadmaps };
      }}
    >
      {({ course, referencingRoadmaps }) => {
        const chapters = course.chapters ?? [];
        return (
          <>
            <CourseCover sizes="(max-width: 1024px) 100vw, 800px" className="mb-4 aspect-[16/7] h-auto w-full" src={course.coverImageUrl} title={course.title} />
            <ReviewNotice reason={course.rejectionReason} status={course.status} />
            <RemovalPendingNotice
              reason={course.rejectionReason}
              removalRequested={course.removalRequested}
              status={course.status}
            />
            <DetailMeta>
              <DetailRow label="Slug" value={course.slug} />
              <DetailRow label="Trình độ" value={LEVEL_LABELS[course.level]} />
              <DetailRow
                label="Nội dung"
                value={`${course.totalChapters} chương · ${course.totalLessons} bài`}
              />
              <DetailRow
                label="Thời lượng"
                value={course.durationHours ? `${course.durationHours} giờ` : "Chưa có"}
              />
              <DetailRow label="Tác giả" value={row.authorName ?? "—"} />
              <DetailRow label="Cập nhật" value={dateFormat.format(new Date(course.updatedAt))} />
            </DetailMeta>

            {course.description && (
              <DetailSection icon={FileText} title="Mô tả">
                <p className="text-sm leading-relaxed">{course.description}</p>
              </DetailSection>
            )}

            <DetailSection icon={ListTree} title="Chương trình học">
              {chapters.length === 0 ? (
                <p className="text-sm text-muted-foreground">Khóa học này chưa có chương nào.</p>
              ) : (
                <ol className="grid gap-2">
                  {chapters.map((chapter, index) => (
                    <li className="rounded-md border" key={chapter.id ?? index}>
                      <div className="flex items-baseline gap-2 border-b px-3 py-2">
                        <span className="text-sm font-medium">
                          {index + 1}. {chapter.title}
                        </span>
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                          {chapter.lessons?.length ?? 0} bài
                        </span>
                      </div>
                      {(chapter.lessons?.length ?? 0) > 0 && (
                        <ul className="grid gap-1 px-3 py-2">
                          {chapter.lessons?.map((lesson) => (
                            <li
                              className="flex items-baseline gap-2 text-xs"
                              key={lesson.id ?? lesson.title}
                            >
                              <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                              <span className="shrink-0 text-muted-foreground">
                                {LESSON_TYPE_LABELS[lesson.type]}
                                {lesson.durationMinutes ? ` · ${lesson.durationMinutes}′` : ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </DetailSection>

            {referencingRoadmaps.length > 0 && (
              <DetailSection icon={BookOpen} title={`Đang dùng trong lộ trình (${referencingRoadmaps.length})`}>
                <ul className="grid gap-2">
                  {referencingRoadmaps.map((r) => (
                    <li className="flex items-center justify-between rounded-md border p-3" key={r.id}>
                      <span className="text-sm font-medium">{r.title}</span>
                      <span className="text-xs text-muted-foreground">/{r.slug}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            )}
          </>
        );
      }}
    </DrawerDetail>
  );
}

function describe(cause: unknown): string {
  if (cause instanceof ApiClientError) {
    const body = cause.body as { message?: string } | undefined;
    return body?.message ?? cause.message;
  }
  return cause instanceof Error ? cause.message : "Thao tác thất bại";
}

function DeleteCourseButton({
  row,
  busy,
  onRemove,
}: {
  row: CourseListItem;
  busy: boolean;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [references, setReferences] = useState<{ id: string; title: string; slug: string }[] | null>(null);

  const handleOpen = async () => {
    setChecking(true);
    try {
      const refs = await api.courses.references(row.id);
      setReferences(refs.roadmaps);
      setOpen(true);
    } catch {
      // Fallback
      setReferences([]);
      setOpen(true);
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <Button disabled={busy || checking} onClick={handleOpen} type="button" variant="danger">
        <Trash2 aria-hidden="true" className="size-4" /> {checking ? "Đang xử lý..." : "Xóa"}
      </Button>

      {references && (
        <Modal
          footer={
            <div className="flex justify-end gap-2">
              {references.length > 0 ? (
                <Button onClick={() => setOpen(false)} type="button" variant="outline">
                  Đóng
                </Button>
              ) : (
                <>
                  <Button onClick={() => setOpen(false)} type="button" variant="outline">
                    Huỷ
                  </Button>
                  <Button
                    onClick={() => {
                      setOpen(false);
                      onRemove();
                    }}
                    type="button"
                    variant="danger"
                  >
                    Xoá khóa học
                  </Button>
                </>
              )}
            </div>
          }
          onClose={() => setOpen(false)}
          open={open}
          title={references.length > 0 ? "Không thể xóa khóa học" : "Xóa khóa học này?"}
          width="sm"
        >
          {references.length > 0 ? (
            <div className="space-y-4">
              <p className="flex items-start gap-2.5 text-sm text-destructive">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>Khóa học này đang được gắn trong các lộ trình dưới đây. Bạn phải gỡ nó khỏi chương trình lộ trình trước khi xoá.</span>
              </p>
              <ul className="grid gap-2">
                {references.map((r) => (
                  <li className="flex flex-col gap-0.5 rounded-md border p-3" key={r.id}>
                    <span className="text-sm font-medium">{r.title}</span>
                    <span className="text-xs text-muted-foreground">/{r.slug}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
              <span>Khóa học “{row.title}” sẽ bị xoá cùng toàn bộ chương và bài bên trong. Có vài giây để hoàn tác sau khi xác nhận.</span>
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
