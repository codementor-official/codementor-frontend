import { StatusBadge } from "@codementor/ui";
import { STATUS_LABELS } from "@codementor/solve";
import { reviewedWithCourse } from "./types";

/** Đánh dấu bài học gắn bài code chưa công khai: gửi duyệt khóa học là gửi luôn bài code đó. */
export function ExerciseReviewBadge({
  lesson,
}: {
  lesson: { exerciseId: string | null; exerciseStatus?: string | null };
}) {
  if (reviewedWithCourse([{ lessons: [lesson] }]).length === 0) return null;
  const label = STATUS_LABELS[lesson.exerciseStatus as keyof typeof STATUS_LABELS] ?? lesson.exerciseStatus;
  // Admin không duyệt kèm được bài đã từ chối hay đã gỡ; giảng viên phải xử lý bài đó trước.
  const blocked = lesson.exerciseStatus === "rejected" || lesson.exerciseStatus === "archived";
  return (
    <span
      className="shrink-0"
      title={
        blocked
          ? "Bài code này chưa duyệt cùng khóa học được. Sửa và gửi duyệt lại bài, hoặc chọn bài khác."
          : "Bài code chưa công khai. Admin sẽ duyệt nó cùng khóa học khi bạn gửi duyệt."
      }
    >
      <StatusBadge tone={blocked ? "danger" : "warning"}>
        {blocked ? `Bài code: ${label}` : `${label} · duyệt cùng khóa`}
      </StatusBadge>
    </span>
  );
}
