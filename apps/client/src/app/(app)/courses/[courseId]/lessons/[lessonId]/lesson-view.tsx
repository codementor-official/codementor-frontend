"use client";

import { ApiClientError } from "@codementor/api-client";
import { useToast } from "@codementor/ui";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HouseIcon as Home, CircleNotchIcon as Loader2, ConfettiIcon as PartyPopper } from "@phosphor-icons/react/ssr";
import { BreadcrumbTitle } from "@/components/app-breadcrumb";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { hasCelebratedCourse, requestCourseCelebration } from "@/lib/course-celebration";
import { describeEntry, describeLock, explainLock, isLessonLocked, missingRequiredLessons } from "@/lib/lesson-unlock";
import { useAuth } from "@/providers/auth-provider";
import type { CourseDetail, CourseProgress, LessonContent, LessonProgress } from "@/types/catalogue";
import { ExerciseLesson } from "./exercise-lesson";
import { LessonShell, flattenLessons, type FlatLesson } from "./lesson-shell";
import { TheoryLesson } from "./theory-lesson";

const CODE_LESSON_TYPES = new Set(["exercise", "quiz", "challenge", "project"]);

/**
 * Nút cuối khóa. Không tự đánh dấu gì — chỉ soi `progressByLesson` (đã tải rồi, không gọi
 * API mới) xem còn bài bắt buộc nào (không tùy chọn, không thuộc chương tùy chọn) chưa
 * xong, và nói thẳng ra nếu có. Xong hết thì điều hướng về trang khóa học kèm cờ ăn mừng —
 * bản thân việc chuyển `enrollment.status` sang "completed" là trigger CSDL lo, không phải
 * nút này.
 */
function CompleteCourseButton({
  course,
  courseId,
  progressByLesson,
}: {
  course: CourseDetail;
  courseId: string;
  progressByLesson: Map<string, LessonProgress>;
}) {
  const router = useRouter();
  const toast = useToast();
  const userId = useAuth().user?.id;
  // Đọc sau khi mount, không phải trong lúc render: `localStorage` không tồn tại ở server,
  // nên đọc thẳng khi render sẽ cho hai kết quả khác nhau giữa server và client.
  const [celebrated, setCelebrated] = useState(false);
  useEffect(
    () => setCelebrated(userId ? hasCelebratedCourse(userId, courseId) : false),
    [courseId, userId],
  );

  // Đã ăn mừng rồi thì đây chỉ là đường về, không phải nút hoàn thành nữa. Mốc là cờ trong
  // trình duyệt chứ KHÔNG phải `enrollment.status` — xem `lib/course-celebration.ts`.
  if (celebrated) {
    return (
      <Link
        href={`/courses/${courseId}`}
        className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-navy transition-colors hover:bg-bg"
      >
        <Home className="h-3.5 w-3.5" /> Về trang chính khóa học
      </Link>
    );
  }

  const finish = () => {
    const missing = missingRequiredLessons(course, progressByLesson);
    if (missing.length > 0) {
      toast.error(
        `Còn ${missing.length} bài học bắt buộc chưa hoàn thành: ${missing.map((lesson) => lesson.number).join(", ")}`,
      );
      return;
    }
    // Đặt cờ TRƯỚC khi điều hướng — trang khóa học đọc nó để bắn pháo hoa.
    if (userId) requestCourseCelebration(userId, courseId);
    router.push(`/courses/${courseId}`);
  };

  return (
    <button
      type="button"
      onClick={finish}
      className="flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-on-ink transition-colors hover:bg-primary-hover"
    >
      <PartyPopper className="h-3.5 w-3.5" /> Hoàn thành khóa học
    </button>
  );
}

export function LessonView({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const toast = useToast();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [content, setContent] = useState<LessonContent | null>(null);
  /** Câu báo khi backend từ chối nội dung (403: chưa mua). 404 vẫn là "chưa viết", im lặng. */
  const [contentDenied, setContentDenied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadProgress = useCallback(async () => {
    setProgress(await api.courses.progress(courseId));
  }, [courseId]);

  // The solve page opens in another tab and the judge records progress asynchronously:
  // refresh when the learner comes back to this tab instead of asking them to reload.
  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && void loadProgress().catch(() => {});
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [loadProgress]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.courses.detail(courseId), api.courses.progress(courseId)])
      .then(([courseData, progressData]) => {
        if (cancelled) return;
        setCourse(courseData);
        setProgress(progressData);
      })
      .catch((cause: unknown) =>
        !cancelled && setError(cause instanceof Error ? cause.message : "Không tải được bài học"),
      );
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  // Body lives in MongoDB and only theory lessons have one; a 404 here is normal for a
  // lesson whose author has not written it yet, so it must not blank the page.
  useEffect(() => {
    let cancelled = false;
    setContent(null);
    setContentDenied(null);
    api.courses
      .lessonContent(courseId, lessonId)
      .then((data) => !cancelled && setContent(data))
      .catch((cause: unknown) => {
        if (cancelled) return;
        setContent(null);
        // Trước đây nuốt cả 403 "chưa có quyền học" và hiện bài rỗng (rà soát 2026-11-30, D-20).
        if (cause instanceof ApiClientError && cause.status === 403) setContentDenied(cause.message);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, lessonId]);

  const complete = useCallback(
    async (secondsSpent: number) => {
      setSaving(true);
      try {
        await api.courses.recordProgress(courseId, lessonId, {
          status: "completed",
          timeSpentSeconds: secondsSpent,
        });
        // Re-read rather than patch locally: finishing this lesson may have unlocked the
        // next one, and only the server knows — `isAvailable` comes from a SQL function.
        await loadProgress();
      } catch (cause) {
        // Ghi tiến độ hỏng phải nói ra — nó từng bị nuốt hoàn toàn: nhánh hiện lỗi chỉ
        // chạy khi khóa học chưa tải được, nên một lần PUT hỏng để lại trang y như cũ và
        // người học tin là đã lưu. `error` giữ cho lỗi TẢI, cái này là một thao tác.
        toast.error(
          `Không lưu được tiến độ: ${cause instanceof Error ? cause.message : "lỗi không rõ"}`,
        );
      } finally {
        setSaving(false);
      }
    },
    [courseId, lessonId, loadProgress, toast],
  );

  if (error && !course) {
    return (
      <Card className="border-dashed p-10 text-center">
        <p className="text-sm font-semibold text-navy">Không mở được bài học</p>
        <p className="mt-1 text-xs text-text-muted">{error}</p>
        <Link href={`/courses/${courseId}`} className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">
          Quay lại khóa học
        </Link>
      </Card>
    );
  }

  if (!course || !progress) {
    return (
      <div className="flex items-center gap-2 p-10 text-sm text-text-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải bài học...
      </div>
    );
  }

  const lessons = flattenLessons(course);
  const current: FlatLesson | undefined = lessons.find((lesson) => lesson.id === lessonId);
  const progressByLesson = new Map<string, LessonProgress>(
    progress.lessons.map((lesson) => [lesson.lessonId, lesson]),
  );

  if (!current) {
    return (
      <Card className="border-dashed p-10 text-center">
        <p className="text-sm font-semibold text-navy">Bài học không thuộc khóa học này</p>
        <Link href={`/courses/${courseId}`} className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">
          Quay lại khóa học
        </Link>
      </Card>
    );
  }

  const currentProgress = progressByLesson.get(current.id);
  const enrolled = progress.enrollment !== null && progress.enrollment.status !== "dropped";

  // Locked is decided by `isLessonLocked` (server `isAvailable` once enrolled, `isPreview`
  // otherwise) — honour it here too rather than rendering a body the learner is not meant
  // to see yet.
  if (isLessonLocked(current, currentProgress, enrolled)) {
    const reason = enrolled ? explainLock(course, current, progressByLesson) : null;
    return (
      <div>
        <BreadcrumbTitle slug={courseId} title={course.title} />
        <BreadcrumbTitle slug={lessonId} title={current.title} />
        <Card className="border-dashed p-10 text-center">
          <p className="text-sm font-semibold text-navy">Bài học chưa mở</p>
          <p className="mt-1 text-xs text-text-muted">{enrolled ? describeLock(reason) : describeEntry(Boolean(course.priceVnd))}</p>
          {/* Kể tên bài còn thiếu, và cho bấm thẳng vào: học viên đọc xong câu này thì
            * việc tiếp theo của họ luôn là mở đúng một trong những bài đó. */}
          {reason && (
            <ul className="mx-auto mt-2.5 flex max-w-md flex-col gap-1.5">
              {reason.missing.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/courses/${courseId}/lessons/${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-border-soft px-3 py-2 text-left text-xs transition-colors hover:bg-bg"
                  >
                    <span className="text-text-faint">{item.number}</span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-navy">
                      {item.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/courses/${courseId}`} className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">
            Xem nội dung khóa học
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <BreadcrumbTitle slug={courseId} title={course.title} />
      <BreadcrumbTitle slug={lessonId} title={current.title} />

      <LessonShell
        course={course}
        lessons={lessons}
        progressByLesson={progressByLesson}
        current={current}
        enrolled={enrolled}
        footer={
          enrolled && lessons.length > 0 && lessons[lessons.length - 1].id === current.id ? (
            <CompleteCourseButton course={course} courseId={courseId} progressByLesson={progressByLesson} />
          ) : null
        }
      >
        {CODE_LESSON_TYPES.has(current.type) ? (
          <ExerciseLesson
            lesson={current}
            courseId={courseId}
            progress={currentProgress}
            enrolled={enrolled}
          />
        ) : contentDenied ? (
          <Card className="p-6 text-center">
            <p className="text-sm font-semibold text-navy">Bạn chưa mở được bài học này</p>
            <p className="mt-1 text-sm text-text-muted">{contentDenied}</p>
            <Link className="mt-3 inline-block text-sm font-semibold text-primary underline" href={`/courses/${courseId}`}>
              Về trang khóa học
            </Link>
          </Card>
        ) : (
          <TheoryLesson
            lesson={current}
            content={content}
            progress={currentProgress}
            enrolled={enrolled}
            onComplete={complete}
            saving={saving}
          />
        )}
      </LessonShell>
    </div>
  );
}
