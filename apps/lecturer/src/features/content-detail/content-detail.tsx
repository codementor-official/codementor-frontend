"use client";

import {
  ArrowSquareOutIcon as ExternalLink,
  BookOpenIcon as BookOpen,
  FileTextIcon as FileText,
  FlaskIcon as FlaskConical,
  LightbulbIcon as Lightbulb,
  NewspaperIcon as Newspaper,
  TranslateIcon as Languages,
  TreeStructureIcon as ListTree,
} from "@phosphor-icons/react/ssr";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import {
  CourseCover,
  DetailMeta,
  DetailRow,
  DetailSection,
  DrawerDetail,
  SideDrawer,
  StatusBadge,
  buttonClassName,
} from "@codementor/ui";
import { DIFFICULTY_LABELS, STATUS_LABELS, showValue } from "@codementor/solve";
import { RemovalPendingNotice, ReviewNotice } from "@/components/page/review-notice";
import { ARTICLE_STATUS_LABELS } from "@/features/articles/types";
import { LESSON_TYPE_LABELS } from "@/features/courses/types";
import { ExerciseReviewBadge } from "@/features/courses/exercise-review-badge";
import {
  CONTENT_STATUS_LABELS,
  CONTENT_STATUS_TONES,
  FIELD_LABELS,
  LEVEL_LABELS,
} from "@/features/roadmaps/types";
import { api } from "@/lib/api";

/**
 * Thân drawer chi tiết của bốn loại nội dung, dùng chung cho trang danh sách và thẻ Lecter.
 *
 * Mỗi thân tự tải bản đầy đủ theo `id` (xem `DrawerDetail`), nên nơi gọi chỉ cần biết id —
 * thẻ trong chat không có dòng danh sách nào trong tay.
 */

export type DetailKind = "course" | "exercise" | "roadmap" | "article";

const KIND_LABELS: Record<DetailKind, string> = {
  course: "Khóa học",
  exercise: "Bài code",
  roadmap: "Lộ trình",
  article: "Bài viết",
};

const STUDIO_SEGMENT: Record<DetailKind, string> = {
  course: "courses",
  exercise: "exercises",
  roadmap: "roadmaps",
  article: "articles",
};

export function detailStudioHref(kind: DetailKind, id: string): string {
  return `/${STUDIO_SEGMENT[kind]}/${encodeURIComponent(id)}/studio`;
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function CourseDetail({
  id,
  authorName,
}: {
  id: string;
  /** Danh sách có sẵn tên tác giả; nơi khác (thẻ Lecter) không có thì bỏ dòng này. */
  authorName?: string | null;
}) {
  return (
    <DrawerDetail
      key={id}
      load={async () => {
        const [course, refs] = await Promise.all([
          api.courses.get(id),
          api.courses.references(id).catch(() => ({ roadmaps: [] })),
        ]);
        return { course, referencingRoadmaps: refs.roadmaps };
      }}
    >
      {({ course, referencingRoadmaps }) => {
        const chapters = course.chapters ?? [];
        return (
          <>
            <CourseCover sizes="(max-width: 1024px) 100vw, 800px" className="mb-4 aspect-video h-auto w-full" src={course.coverImageUrl} title={course.title} />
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
              {authorName !== undefined && <DetailRow label="Tác giả" value={authorName ?? "—"} />}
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
                              <ExerciseReviewBadge lesson={lesson} />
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

export function ExerciseDetail({
  id,
  authorName,
}: {
  id: string;
  /** Danh sách có sẵn tên tác giả; nơi khác (thẻ Lecter) không có thì bỏ dòng này. */
  authorName?: string | null;
}) {
  return (
    <DrawerDetail
      key={id}
      load={async () => {
        const [exercise, refs] = await Promise.all([
          api.exercises.get(id),
          api.exercises.references(id).catch(() => ({ courses: [] })),
        ]);
        return { exercise, referencingCourses: refs.courses };
      }}
    >
      {({ exercise, referencingCourses }) => {
        const languages = exercise.content?.languages ?? [];
        const publicCases = (exercise.content?.testCases ?? []).filter(
          (testCase) => testCase.visibility === "public",
        );
        const hiddenCount = (exercise.content?.testCases ?? []).length - publicCases.length;

        return (
          <>
            <ReviewNotice reason={exercise.rejectionReason} status={exercise.status} />
            <RemovalPendingNotice
              reason={exercise.rejectionReason}
              removalRequested={exercise.removalRequested}
              status={exercise.status}
            />
            <DetailMeta>
              <DetailRow label="Slug" value={exercise.slug} />
              <DetailRow label="Độ khó" value={DIFFICULTY_LABELS[exercise.difficulty]} />
              <DetailRow label="XP thưởng" value={`${exercise.xpReward} XP`} />
              <DetailRow label="Trạng thái" value={STATUS_LABELS[exercise.status]} />
              {exercise.visibility === "course" && (
                <DetailRow label="Phạm vi" value="Chỉ học viên của khóa học, không có trong kho luyện tập" />
              )}
              {authorName !== undefined && <DetailRow label="Tác giả" value={authorName ?? "—"} />}
              <DetailRow
                label="Giới hạn"
                value={`${exercise.timeLimitMs} ms · ${Math.round(exercise.memoryLimitKb / 1024)} MB`}
              />
              <DetailRow
                label="Cập nhật"
                value={dateFormat.format(new Date(exercise.updatedAt))}
              />
              {exercise.forkedFromId && (
                <DetailRow label="Nguồn gốc" value="Fork từ một bài khác" />
              )}
            </DetailMeta>

            <DetailSection icon={FileText} title="Đề bài">
              {exercise.content?.statement ? (
                <div className="rich-text">
                  <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                    {exercise.content.statement}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Bài này chưa có đề.</p>
              )}
            </DetailSection>

            <DetailSection icon={Languages} title="Ngôn ngữ hỗ trợ">
              {languages.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa khai báo ngôn ngữ nào.</p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {languages.map((language) => (
                    <li
                      className="rounded-md border px-2 py-1 text-xs font-medium"
                      key={language.id}
                    >
                      {language.label}
                      {/* Missing a reference solution is what blocks submission, so it is
                          worth seeing here rather than only on the submit error. */}
                      {!language.referenceSolution && (
                        <span className="ml-1.5 text-warning">chưa có lời giải</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </DetailSection>

            <DetailSection icon={FlaskConical} title={`Test case công khai (${publicCases.length})`}>
              {publicCases.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có case công khai nào — học viên sẽ không thấy ví dụ.
                </p>
              ) : (
                <ul className="grid gap-2">
                  {publicCases.map((testCase) => (
                    <li className="rounded-md border p-3 font-mono text-xs" key={testCase.order}>
                      {/* Chế độ hàm lưu `args` là mảng và `expected` là giá trị JSON, nên cả
                          hai phải qua showValue — in trực tiếp sẽ ra "[object Object]". */}
                      <p className="font-sans text-muted-foreground">Đầu vào</p>
                      <pre className="mt-1 whitespace-pre-wrap">
                        {showValue(testCase.args ?? testCase.input) || "(rỗng)"}
                      </pre>
                      <p className="mt-2 font-sans text-muted-foreground">Đầu ra</p>
                      <pre className="mt-1 whitespace-pre-wrap">
                        {showValue(testCase.expected) || "(rỗng)"}
                      </pre>
                    </li>
                  ))}
                </ul>
              )}
              {hiddenCount > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Thêm {hiddenCount} case ẩn không hiện ở đây.
                </p>
              )}
            </DetailSection>

            {referencingCourses.length > 0 && (
              <DetailSection icon={BookOpen} title={`Đang dùng trong khoá học (${referencingCourses.length})`}>
                <ul className="grid gap-2">
                  {referencingCourses.map((c) => (
                    <li className="flex items-center justify-between rounded-md border p-3" key={c.id}>
                      <span className="text-sm font-medium">{c.title}</span>
                      <span className="text-xs text-muted-foreground">/{c.slug}</span>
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

export function RoadmapDetail({
  id,
  authorName,
}: {
  id: string;
  /** Danh sách có sẵn tên tác giả; nơi khác (thẻ Lecter) không có thì bỏ dòng này. */
  authorName?: string | null;
}) {
  return (
    <DrawerDetail key={id} load={() => api.roadmaps.get(id)}>
      {(roadmap) => {
        const courses = roadmap.courses ?? [];
        // Submission is refused while any component course is unpublished, so the blocker
        // belongs on screen next to the courses causing it.
        const blocking = courses.filter((course) => course.status !== "published").length;

        return (
          <>
            <CourseCover sizes="(max-width: 1024px) 100vw, 800px" className="mb-4 aspect-video h-auto w-full" src={roadmap.coverImageUrl} title={roadmap.title} />
            <ReviewNotice reason={roadmap.rejectionReason} status={roadmap.status} />
            <RemovalPendingNotice
              reason={roadmap.rejectionReason}
              removalRequested={roadmap.removalRequested}
              status={roadmap.status}
            />
            <DetailMeta>
              <DetailRow label="Slug" value={roadmap.slug} />
              <DetailRow label="Lĩnh vực" value={FIELD_LABELS[roadmap.field]} />
              <DetailRow label="Trình độ" value={LEVEL_LABELS[roadmap.level]} />
              <DetailRow
                label="Thời lượng"
                value={roadmap.estimatedHours ? `${roadmap.estimatedHours} giờ` : "Chưa có"}
              />
              {authorName !== undefined && <DetailRow label="Tác giả" value={authorName ?? "—"} />}
              <DetailRow label="Cập nhật" value={dateFormat.format(new Date(roadmap.updatedAt))} />
            </DetailMeta>

            {roadmap.description && (
              <DetailSection icon={FileText} title="Mô tả">
                <p className="text-sm leading-relaxed">{roadmap.description}</p>
              </DetailSection>
            )}

            <DetailSection icon={BookOpen} title={`Khóa học (${courses.length})`}>
              {courses.length === 0 ? (
                <p className="text-sm text-muted-foreground">Lộ trình này chưa có khóa học nào.</p>
              ) : (
                <>
                  <ol className="grid gap-2">
                    {courses.map((course, index) => (
                      <li
                        className="flex items-center gap-2 rounded-md border px-3 py-2"
                        key={course.courseId}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {index + 1}. {course.title}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {course.durationHours ? `${course.durationHours} giờ` : "chưa có thời lượng"}
                            {course.isOptional ? " · tùy chọn" : ""}
                          </span>
                        </span>
                        <StatusBadge tone={CONTENT_STATUS_TONES[course.status]}>
                          {CONTENT_STATUS_LABELS[course.status]}
                        </StatusBadge>
                      </li>
                    ))}
                  </ol>
                  {blocking > 0 && (
                    <p className="mt-2 text-xs text-warning">
                      {blocking} khóa học chưa công khai — gửi duyệt lộ trình sẽ bị từ chối.
                    </p>
                  )}
                </>
              )}
            </DetailSection>
          </>
        );
      }}
    </DrawerDetail>
  );
}

export function ArticleDetail({ id }: { id: string }) {
  return (
    <DrawerDetail key={id} load={() => api.articles.detail(id)}>
      {(article) => (
        <>
          <ReviewNotice reason={article.rejectionReason} status={article.status} />
          <RemovalPendingNotice
            reason={article.rejectionReason}
            removalRequested={article.status === "published" && article.rejectionReason !== null}
            status={article.status}
          />
          <DetailMeta>
            <DetailRow label="Slug" value={article.slug} />
            <DetailRow label="Trạng thái" value={ARTICLE_STATUS_LABELS[article.status] ?? article.status} />
            <DetailRow label="Chủ đề" value={article.tagName ?? "— chưa chọn —"} />
            <DetailRow label="Thời gian đọc" value={article.readMinutes ? `${article.readMinutes} phút` : "—"} />
            <DetailRow label="Tác giả" value={article.authorName ?? "—"} />
            <DetailRow label="Cập nhật" value={dateFormat.format(new Date(article.updatedAt))} />
          </DetailMeta>

          <DetailSection icon={FileText} title="Tóm tắt">
            {article.excerpt ? (
              <p className="text-sm">{article.excerpt}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Chưa có tóm tắt.</p>
            )}
          </DetailSection>

          {article.takeaway && (
            <DetailSection icon={Lightbulb} title="Điểm rút ra">
              <p className="text-sm">{article.takeaway}</p>
            </DetailSection>
          )}

          <DetailSection icon={Newspaper} title="Nội dung">
            {(article.contentHtml ?? "").replace(/<[^>]*>/g, "").trim().length > 0 ? (
              <div className="rich-text text-sm" dangerouslySetInnerHTML={{ __html: article.contentHtml ?? "" }} />
            ) : (
              <p className="text-sm text-muted-foreground">Chưa có nội dung.</p>
            )}
          </DetailSection>
        </>
      )}
    </DrawerDetail>
  );
}

export interface DetailTarget {
  kind: DetailKind;
  id: string;
  title: string;
}

/**
 * Drawer xem nhanh một nội dung mà không rời trang. "Mở Studio" mở tab mới: drawer này mở từ
 * giữa một hội thoại Lecter, và rời trang là đánh mất chỗ đang đọc.
 */
export function ContentDetailDrawer({
  target,
  onClose,
}: {
  target: DetailTarget | null;
  onClose: () => void;
}) {
  // Giữ nội dung cuối cùng trong lúc drawer trượt ra: `target` về null ngay khi bấm đóng, còn
  // `SideDrawer` vẫn vẽ thêm một nhịp hoạt ảnh — không giữ thì thân drawer trắng giữa chừng.
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);
  const current = target ?? shown;

  return (
    <SideDrawer
      description={current ? KIND_LABELS[current.kind] : undefined}
      footer={
        current && (
          <a
            className={buttonClassName()}
            href={detailStudioHref(current.kind, current.id)}
            rel="noopener"
            target="_blank"
          >
            Mở Studio
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only">(mở tab mới)</span>
          </a>
        )
      }
      onClose={onClose}
      open={target !== null}
      title={current?.title ?? "Chi tiết"}
    >
      {current?.kind === "course" && <CourseDetail id={current.id} key={current.id} />}
      {current?.kind === "exercise" && <ExerciseDetail id={current.id} key={current.id} />}
      {current?.kind === "roadmap" && <RoadmapDetail id={current.id} key={current.id} />}
      {current?.kind === "article" && <ArticleDetail id={current.id} key={current.id} />}
    </SideDrawer>
  );
}
