import type { ContentStatus, Level } from "@/features/roadmaps/types";
import type { LessonType } from "@codementor/types";

// Kiểu bài và nhãn của nó ở `@codementor/types` — màn kiểm duyệt bên admin đọc cùng bảng.
export { LESSON_TYPES, LESSON_TYPE_LABELS } from "@codementor/types";
export type { LessonType } from "@codementor/types";

/**
 * Kiểu bài người soạn được phép chọn — DANH SÁCH DUY NHẤT, dùng cho cả tạo mới lẫn sửa.
 *
 * Đây là chỗ đã sinh ra lỗi "Tạo khóa học không có VIDEO nhưng Sửa thì có": danh sách này
 * không có `video`, còn ô chọn kiểu bài lại tự thêm kiểu HIỆN TẠI của bài vào cuối để
 * không âm thầm đổi kiểu của một bài cũ (xem `typeOptions` ở `inspector.tsx`). Hệ quả:
 * bài mới luôn bắt đầu ở `article` nên chỉ thấy 2 lựa chọn, còn mở một bài vốn đã là
 * `video` từ dữ liệu cũ thì thấy 3. Không phải hai màn hình khác nhau, mà là một danh
 * sách phụ thuộc vào giá trị đang có.
 *
 * Sửa dứt điểm = thêm `video` vào chính đây. Mọi nơi chọn kiểu bài đều đọc hằng này, nên
 * không có đường nào để hai màn hình lệch nhau trở lại.
 *
 * Trắc nghiệm/thử thách/dự án vẫn đứng ngoài: chúng đọc được từ dữ liệu cũ nhưng chưa có
 * màn soạn nào, nên mời chọn mới là mời tạo ra một bài rỗng không sửa được.
 */
export const SELECTABLE_LESSON_TYPES: LessonType[] = ["article", "video", "exercise"];

/** Khớp CHECK `lessons_exercise_only_for_exercise_types` ở CSDL. */
const EXERCISE_BEARING: LessonType[] = ["exercise", "quiz", "challenge", "project"];

export function bearsExercise(type: LessonType): boolean {
  return EXERCISE_BEARING.includes(type);
}

/** Tiêu đề khóa mới lúc tạo; studio dùng nó để biết slug còn là slug tự sinh. */
export const UNTITLED_COURSE = "Khóa học chưa đặt tên";

export interface CourseListItem {
  id: string;
  slug: string;
  title: string;
  coverImageUrl: string | null;
  level: Level;
  status: ContentStatus;
  /** Bản công khai có thay đổi đã lưu mà chưa gửi duyệt lại (server). */
  editedSinceReview?: boolean;
  /** Lý do admin trả bản sửa của khóa đang công khai; `null` nếu không có. */
  revisionFeedback?: string | null;
  durationHours: number | null;
  totalChapters: number;
  totalLessons: number;
  createdBy: string | null;
  authorName: string | null;
  updatedAt: string;
}

export interface StoredLesson {
  id: string;
  title: string;
  type: LessonType;
  durationMinutes: number | null;
  /**
   * "Cho học trước": bài mở cho MỌI người kể cả chưa ghi danh khóa học, và không cần
   * bài/chương liền trước hoàn thành. Từng là hai cờ riêng ("cho học thử" + "cho học
   * trước") — gộp vì cờ thứ hai luôn kéo theo cờ nhất: người chưa ghi danh không có tiến
   * độ nào để "đã xong bài trước", nên một bài mở cho họ đương nhiên không thể còn đòi
   * thứ tự.
   */
  isPreview: boolean;
  isOptional: boolean;
  position: number;
  exerciseId: string | null;
  contentRef: string | null;
  exerciseTitle: string | null;
  exerciseStatus: string | null;
  exerciseAuthorId: string | null;
}

export interface StoredChapter {
  id: string;
  title: string;
  description: string | null;
  isOptional: boolean;
  position: number;
  lessons: StoredLesson[];
}

export interface Course {
  /** Có bản sửa chưa duyệt; học viên vẫn thấy bản đã duyệt. */
  hasPendingRevision?: boolean;
  /** Lý do admin trả bản sửa gần nhất. */
  revisionFeedback?: string | null;
  /** Id chủ đề; tên tra từ `GET /tags`. */
  tagIds: string[];
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  level: Level;
  durationHours: number | null;
  instructorId: string | null;
  prerequisiteNote: string | null;
  progressionMode: string;
  status: ContentStatus;
  createdBy: string | null;
  rejectionReason: string | null;
  removalRequested: boolean;
  /** Đang chờ duyệt lại nhưng học viên vẫn thấy bản đang công khai. */
  liveDuringReview?: boolean;
  /** Bản công khai có thay đổi đã lưu mà chưa gửi duyệt lại (server). */
  editedSinceReview?: boolean;
  /** Ghi chú tác giả gửi kèm lần duyệt đang chờ. */
  submitNote: string | null;
  /** `true` khi lần gửi duyệt tới là gửi LẠI — backend bắt buộc phải có ghi chú. */
  requiresSubmitNote: boolean;
  publishedAt: string | null;
  totalChapters: number;
  totalLessons: number;
  updatedAt: string;
  chapters?: StoredChapter[];
}

export interface LessonContent {
  summary?: string;
  objectives?: string[];
  contentHtml?: string;
  exerciseBrief?: string[];
  /** Video của bài. Không lưu nguồn phát — `resolveVideo` nhận diện từ chính URL. */
  media?: { url: string; durationSeconds?: number; captionsUrl?: string };
}

/** `GET /courses/video-upload/config` — kho đã sẵn sàng chưa, giới hạn là bao nhiêu. */
export interface VideoUploadConfig {
  enabled: boolean;
  maxBytes: number;
  acceptedTypes: string[];
}

/** `POST /courses/:id/lessons/:lessonId/video-upload-url` */
export interface PresignedUpload {
  uploadUrl: string;
  headers: Record<string, string>;
  publicUrl: string;
  objectKey: string;
  expiresInSeconds: number;
}

/**
 * Cây đang soạn trong studio.
 *
 * `id` vắng mặt = mục mới, backend sinh id. Có `id` = giữ nguyên hàng, và đó là điều
 * kiện để tiến độ học viên không bị xoá — nên kéo thả tuyệt đối không được sinh id mới
 * cho một bài đã tồn tại.
 */
export interface DraftLesson {
  key: string;
  id?: string;
  title: string;
  type: LessonType;
  durationMinutes: string;
  /** "Cho học trước" — xem `StoredLesson.isPreview`. */
  isPreview: boolean;
  isOptional: boolean;
  exerciseId: string | null;
  exerciseTitle: string | null;
  /** Trạng thái bài code đang gắn. Nháp cứu hộ lưu từ bản cũ không có trường này. */
  exerciseStatus?: string | null;
  contentRef: string | null;
}

export interface DraftChapter {
  key: string;
  id?: string;
  title: string;
  description: string;
  isOptional: boolean;
  lessons: DraftLesson[];
}

/** Bài học gắn bài code chưa công khai: duyệt khóa học là duyệt luôn bài code đó. */
export function reviewedWithCourse<T extends { exerciseId: string | null; exerciseStatus?: string | null }>(
  chapters: { lessons: T[] }[] | undefined,
): T[] {
  return (chapters ?? [])
    .flatMap((chapter) => chapter.lessons)
    .filter((lesson) => lesson.exerciseId && lesson.exerciseStatus && lesson.exerciseStatus !== "published");
}

let counter = 0;
/** Khoá ổn định cho React và cho dnd-kit, kể cả khi mục chưa có id từ máy chủ. */
export function newKey(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Khoá theo `id` khi hàng đã có, chỉ sinh khoá mới cho hàng CHƯA từng lưu. Trước đây mọi
 * lần `toDraft` đều sinh khoá ngẫu nhiên bất kể `id`, nên sau bất kỳ lần lưu nào — kể cả
 * lưu một trường không liên quan — `selection` (giữ khoá cũ) không còn khớp hàng nào
 * trong cây mới, panel bên phải trắng trơn cho tới khi bấm chọn lại đúng hàng đó.
 */
function keyFor(prefix: string, id: string | null | undefined): string {
  return id ?? newKey(prefix);
}

export function toDraft(chapters: StoredChapter[]): DraftChapter[] {
  return chapters.map((chapter) => ({
    key: keyFor("ch", chapter.id),
    id: chapter.id,
    title: chapter.title,
    description: chapter.description ?? "",
    isOptional: chapter.isOptional,
    lessons: chapter.lessons.map((lesson) => ({
      key: keyFor("ls", lesson.id),
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      durationMinutes: lesson.durationMinutes?.toString() ?? "",
      isPreview: lesson.isPreview,
      isOptional: lesson.isOptional,
      exerciseId: lesson.exerciseId,
      exerciseTitle: lesson.exerciseTitle,
      exerciseStatus: lesson.exerciseStatus,
      contentRef: lesson.contentRef,
    })),
  }));
}

/**
 * Giữ khoá React qua một lần lưu: hàng vừa được cấp `id` vẫn là hàng cũ trên màn hình.
 * Đổi khoá ở đây là remount panel đang mở, mất chữ đang gõ và video đang tải. Khớp theo
 * VỊ TRÍ vì lưu không sắp xếp lại chương/bài.
 */
export function keepKeys(previous: DraftChapter[], next: DraftChapter[]): DraftChapter[] {
  const keep = (old: { key: string; id?: string } | undefined, row: { key: string; id?: string }) =>
    old && (!old.id || old.id === row.id) ? old.key : row.key;

  return next.map((chapter, index) => {
    const old = previous[index];
    return {
      ...chapter,
      key: keep(old, chapter),
      lessons: chapter.lessons.map((lesson, position) => ({
        ...lesson,
        key: keep(old?.lessons[position], lesson),
      })),
    };
  });
}

/** Ghi lại id máy chủ cấp cho từng khoá. `saved` cùng thứ tự với cây đã gửi đi. */
export function rememberIds(ids: Map<string, string>, sent: DraftChapter[], saved: DraftChapter[]) {
  sent.forEach((chapter, index) => {
    const stored = saved[index];
    if (stored?.id) ids.set(chapter.key, stored.id);
    chapter.lessons.forEach((lesson, position) => {
      const id = stored?.lessons[position]?.id;
      if (id) ids.set(lesson.key, id);
    });
  });
}

/**
 * Điền id đã được cấp vào hàng còn thiếu. Gửi một hàng đã lưu mà quên id là backend xoá
 * hàng cũ, tạo hàng mới, và thân bài đã ghi bị bỏ rơi.
 */
export function assignIds(chapters: DraftChapter[], ids: Map<string, string>): DraftChapter[] {
  return chapters.map((chapter) => ({
    ...chapter,
    id: chapter.id ?? ids.get(chapter.key),
    lessons: chapter.lessons.map((lesson) => ({ ...lesson, id: lesson.id ?? ids.get(lesson.key) })),
  }));
}

/**
 * Cây hiển thị sau một lần lưu. `sent` là cây lúc bấm gửi, `current` là cây lúc máy chủ trả
 * lời. Không đổi gì trong lúc chờ thì lấy bản máy chủ, còn có sửa thì GIỮ bản đang soạn và
 * chỉ nhận id: đè bản máy chủ lên là mất những gì vừa làm trong lúc chờ.
 */
export function mergeSaved(
  sent: DraftChapter[],
  current: DraftChapter[],
  saved: DraftChapter[],
  ids: Map<string, string>,
): DraftChapter[] {
  return current === sent ? keepKeys(sent, saved) : assignIds(current, ids);
}

export function toPayload(chapters: DraftChapter[]) {
  return chapters.map((chapter) => ({
    ...(chapter.id ? { id: chapter.id } : {}),
    title: chapter.title,
    description: chapter.description || null,
    isOptional: chapter.isOptional,
    lessons: chapter.lessons.map((lesson) => ({
      ...(lesson.id ? { id: lesson.id } : {}),
      title: lesson.title,
      type: lesson.type,
      durationMinutes: lesson.durationMinutes.trim() ? Number(lesson.durationMinutes) : null,
      isPreview: lesson.isPreview,
      isOptional: lesson.isOptional,
      exerciseId: bearsExercise(lesson.type) ? lesson.exerciseId : null,
    })),
  }));
}

/**
 * Thời lượng khóa để hiển thị. `durationHours` do máy chủ làm tròn LÊN theo giờ (70 phút ra
 * "2 giờ"), nên khi có cây bài thì cộng phút của từng bài; không có cây (danh sách) mới rơi
 * về số giờ.
 */
export function courseDuration(course: { durationHours: number | null; chapters?: StoredChapter[] }): string | null {
  const minutes = course.chapters?.reduce(
    (sum, chapter) => sum + chapter.lessons.reduce((inner, lesson) => inner + (lesson.durationMinutes ?? 0), 0),
    0,
  );
  if (minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return hours === 0 ? `${rest} phút` : rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
  }
  return course.durationHours ? `${course.durationHours} giờ` : null;
}
