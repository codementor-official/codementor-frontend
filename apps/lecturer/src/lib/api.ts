import { createApiClient } from "@codementor/api-client";
import type { ApiResponse } from "@codementor/types";
import type { UpdateProfileInput, UserProfile } from "@/features/profile/types";
import type {
  Exercise,
  ExerciseContent,
  ExerciseListItem,
  JudgeRunPayload,
  JudgeRunResult,
  JudgeSpecPayload,
  SuggestTestCasesInput,
  SuggestedTestCase,
  Page,
} from "@codementor/solve";
import type { Roadmap, RoadmapListItem } from "@/features/roadmaps/types";
import type { AiDocument, DocumentLimits } from "@/features/documents/types";
import type {
  Course,
  CourseListItem,
  LessonContent,
  PresignedUpload,
  VideoUploadConfig,
} from "@/features/courses/types";
import type { Article, ArticleCoverUpload, ArticleCoverUploadConfig, ArticleListItem } from "@/features/articles/types";
import type { CertificateDesign, CompletionsPage, CompletionsQuery, UiNotification } from "@codementor/ui";
import { trackContentWrite } from "@/features/review/edited-since-review";

/**
 * Trình duyệt chỉ gọi BFF cùng origin. BFF đọc phiên HttpOnly, gắn access token rồi mới
 * chuyển tiếp tới gateway; token và địa chỉ backend không xuất hiện trong JavaScript.
 */
const request = createApiClient({
  baseUrl: "/api/backend",
  getAccessToken: () => null,
});

/** Every backend response is wrapped by the response interceptor in libs/platform. */
export async function unwrap<T>(path: string, options?: Parameters<typeof request>[1]): Promise<T> {
  const response = await request<ApiResponse<T> | undefined>(path, options);
  trackContentWrite(options?.method, path);
  // 204 No Content — mọi lệnh DELETE trả về thế này. Không có thân thì không có `data` để
  // bóc, và đọc `.data` của `undefined` là chỗ "can't access property data" nổ ra ngay khi
  // xoá thành công: bản ghi đã mất rồi mà màn hình vẫn báo lỗi.
  return response?.data as T;
}

/**
 * `If-Match` = `updatedAt` mà studio đang giữ. Bản trên máy chủ đã đổi (tab khác, máy khác) thì
 * backend trả 409 thay vì lặng lẽ đè lên. Chỉ lượt ghi ĐẦU của một lần "Lưu" gửi nó.
 */
const ifMatch = (version?: string | null) => (version ? { headers: { "If-Match": version } } : {});

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : "";
}

export interface CertificateTemplate {
  id: string;
  name: string;
  subject: "course" | "roadmap" | null;
  design: CertificateDesign;
  /** Số khóa học + lộ trình đang gắn mẫu này. */
  usage: number;
  isDefault: boolean;
  editable: boolean;
  updatedAt: string;
}

// `type`, không `interface`: body của api-client nhận `Record<string, unknown>`, mà interface
// không có index signature nên không gán được.
export type CertificateTemplateInput = {
  name: string;
  subject: "course" | "roadmap" | null;
  design: CertificateDesign;
};

/** Presign → PUT thẳng lên kho đối tượng → URL công khai để lưu vào thiết kế. */
export async function uploadCertificateImage(templateId: string, kind: "logo" | "signature", file: File) {
  const signed = await api.certificateTemplates.assetUploadUrl(templateId, {
    kind,
    filename: file.name,
    contentType: file.type,
    sizeBytes: file.size,
  });
  const response = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
  if (!response.ok) throw new Error(`Tải ảnh thất bại (${response.status})`);
  return signed.publicUrl;
}

/** Chủ đề dùng chung cho bài viết và bài tập. */
export interface Tag {
  id: string;
  slug: string;
  name: string;
}

/** Tham số danh sách dùng chung; mỗi domain chỉ đọc những khoá nó hiểu. */
/** Kết quả kiểm ở biên ghi. `errors` khác rỗng = không được ghi. */
export interface WriteCheck {
  errors: string[];
  warnings: string[];
  /** Mục sẽ biến mất, tính từ nội dung THẬT chứ không từ lời agent khai. */
  removals?: {
    kind: "chapter" | "lesson" | "course";
    id: string;
    title: string;
    declared: boolean;
  }[];
  status?: string;
}

/** `GET /courses/mine/insights`: chỉ tính trên khoá học và bài code của chính giảng viên. */
export interface LecturerInsights {
  days: number;
  activeLearners: number;
  completedLearners: number;
  inProgressLearners: number;
  stalledLearners: number;
  certificatesIssued: number;
  newEnrollments: number;
  avgRating: number | null;
  reviews: number;
  submissions: number;
  acceptedSubmissions: number;
  revenue: number;
  daily: { date: string; completions: number; enrollments: number }[];
  topCourses: { id: string; title: string; learners: number; completed: number; avgProgress: number }[];
}

export interface ListExercisesParams {
  q?: string;
  difficulty?: string;
  status?: string;
  kind?: string;
  field?: string;
  level?: string;
  cursor?: string;
  limit?: number;
}

export const api = {
  me: () => unwrap<UserProfile>("/me"),
  updateProfile: (input: UpdateProfileInput) =>
    unwrap<UserProfile>("/me", { method: "PATCH", body: { ...input } }),
  /** Needs the current password; the server then signs the account out everywhere. */
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    unwrap<{ signedOut: boolean }>("/me/password", { method: "POST", body }),
  /** URL ký sẵn để PUT ảnh đại diện thẳng lên S3; cùng endpoint với hồ sơ bên Client. */
  avatarUploadUrl: (body: { filename: string; contentType: string; sizeBytes: number }) =>
    unwrap<{ uploadUrl: string; headers: Record<string, string>; publicUrl: string }>(
      "/me/avatar/upload-url",
      { method: "POST", body },
    ),

  exercises: {
    /** Kho bài chung: chỉ bài public đã công khai, mọi tác giả. */
    bank: (params: ListExercisesParams = {}) =>
      unwrap<Page<ExerciseListItem>>(`/exercises${query({ ...params })}`),
    /** Bài của tôi, mọi trạng thái. Hai phạm vi là hai đường dẫn, không phải một cờ. */
    mine: (params: ListExercisesParams = {}) =>
      unwrap<Page<ExerciseListItem>>(`/exercises/mine${query({ ...params })}`),
    get: (id: string) => unwrap<Exercise>(`/exercises/${id}?revision=1`),
    /** Bản học viên đang làm — để so với bản sửa chờ duyệt. */
    getLive: (id: string) => unwrap<Exercise>(`/exercises/${id}`),
    references: (id: string) => unwrap<{ courses: ReferencedItem[]; blockers: UsageBlocker[] }>(`/exercises/${id}/references`),
    create: (body: { title: string; kind: string; difficulty: string; summary?: string | null }) =>
      unwrap<Exercise>("/exercises", { method: "POST", body }),
    update: (id: string, body: Record<string, unknown>, version?: string | null) =>
      unwrap<Exercise>(`/exercises/${id}`, { method: "PATCH", body, ...ifMatch(version) }),
    saveContent: (id: string, content: ExerciseContent) =>
      unwrap<Exercise>(`/exercises/${id}/content`, {
        method: "PUT",
        body: content as Record<string, unknown>,
      }),
    remove: (id: string) => unwrap<void>(`/exercises/${id}`, { method: "DELETE" }),
    fork: (id: string) => unwrap<Exercise>(`/exercises/${id}/fork`, { method: "POST" }),
    /** `note` bắt buộc khi gửi LẠI (trạng thái khác `draft`) — backend trả 400 nếu thiếu. */
    submit: (id: string, note?: string) =>
      unwrap<Exercise>(`/exercises/${id}/submit`, { method: "POST", body: note ? { note } : {} }),
    withdraw: (id: string) => unwrap<Exercise>(`/exercises/${id}/withdraw`, { method: "POST" }),
    discardRevision: (id: string) => unwrap<Exercise>(`/exercises/${id}/discard-revision`, { method: "POST" }),
    requestRemoval: (id: string, reason: string) =>
      unwrap<Exercise>(`/exercises/${id}/request-removal`, { method: "POST", body: { reason } }),
    restore: (id: string) => unwrap<Exercise>(`/exercises/${id}/restore`, { method: "POST" }),
  },

  roadmaps: {
    catalogue: (params: ListExercisesParams = {}) =>
      unwrap<Page<RoadmapListItem>>(`/roadmaps${query({ ...params })}`),
    mine: (params: ListExercisesParams = {}) =>
      unwrap<Page<RoadmapListItem>>(`/roadmaps/mine${query({ ...params })}`),
    get: (id: string) => unwrap<Roadmap>(`/roadmaps/${id}?revision=1`),
    create: (body: { title: string; field: string; level: string }) =>
      unwrap<Roadmap>("/roadmaps", { method: "POST", body }),
    update: (id: string, body: Record<string, unknown>, version?: string | null) =>
      unwrap<Roadmap>(`/roadmaps/${id}`, { method: "PATCH", body, ...ifMatch(version) }),
    discardRevision: (id: string) => unwrap<Roadmap>(`/roadmaps/${id}/discard-revision`, { method: "POST" }),
    coverUploadConfig: () =>
      unwrap<ArticleCoverUploadConfig>("/roadmaps/cover-upload-config"),
    coverUploadUrl: (
      id: string,
      body: { filename: string; contentType: string; sizeBytes: number },
    ) => unwrap<ArticleCoverUpload>(`/roadmaps/${id}/cover-upload-url`, { method: "POST", body }),
    /** Ghi cả danh sách; thứ tự lấy theo thứ tự mảng, backend tự tính lại tổng giờ. */
    replaceCourses: (id: string, courses: { courseId: string; isOptional: boolean }[]) =>
      unwrap<Roadmap>(`/roadmaps/${id}/courses`, { method: "PUT", body: { courses } }),
    submit: (id: string) => unwrap<Roadmap>(`/roadmaps/${id}/submit`, { method: "POST" }),
    withdraw: (id: string) => unwrap<Roadmap>(`/roadmaps/${id}/withdraw`, { method: "POST" }),
    requestRemoval: (id: string, reason: string) =>
      unwrap<Roadmap>(`/roadmaps/${id}/request-removal`, { method: "POST", body: { reason } }),
    restore: (id: string) => unwrap<Roadmap>(`/roadmaps/${id}/restore`, { method: "POST" }),
    references: (id: string) => unwrap<{ blockers: UsageBlocker[] }>(`/roadmaps/${id}/references`),
    remove: (id: string) => unwrap<void>(`/roadmaps/${id}`, { method: "DELETE" }),
  },

  /**
   * Gợi ý test case — ai-service, KHÔNG qua Nest.
   *
   * Cùng lý do `judge.run` gọi thẳng judge: người soạn đã được xác thực, kết quả không đụng
   * vào dữ liệu nào, và thêm một vòng qua backend chỉ để chuyển tiếp một lời gọi thì không
   * mua thêm gì. ai-service tự kiểm JWT Keycloak trên `/api/v1/ai/*`.
   */
  /**
   * Lecter — agent soạn nội dung. Lượt chat đi bằng SSE nên KHÔNG nằm ở đây (xem
   * `app/api/copilotkit/[[...path]]/route.ts`); ba đường dưới đây chỉ là lịch sử hội thoại.
   */
  lecter: {
    sessions: () =>
      unwrap<{ items: { id: string; title: string; updatedAt: string }[] }>("/ai/lecter/sessions"),
    session: (threadId: string) =>
      unwrap<{ id: string; title: string; messages: unknown[]; updatedAt: string }>(
        `/ai/lecter/sessions/${threadId}`,
      ),
    removeSession: (threadId: string) =>
      unwrap<void>(`/ai/lecter/sessions/${threadId}`, { method: "DELETE" }),

    /**
     * Kiểm NGAY TRƯỚC khi ghi, không phải lúc agent xin ý kiến.
     *
     * `validate_curriculum` / `validate_exercise_content` là tool agent TÙY Ý gọi, và mảng nó
     * đưa cho tool đó không nhất thiết là mảng nó gửi đi lưu — đã xảy ra: validate với
     * `id: null`, lưu với `id: "new-1"`. Hai hàm này nhận đúng payload sắp ghi.
     */
    checkCurriculum: (body: { courseId: string; chapters: unknown[]; removeIds?: string[] }) =>
      unwrap<WriteCheck>("/ai/lecter/check/curriculum", { method: "POST", body }),
    checkExerciseContent: (content: unknown) =>
      unwrap<WriteCheck>("/ai/lecter/check/exercise-content", {
        method: "POST",
        body: { content } as Record<string, unknown>,
      }),
    checkRoadmapCourses: (body: {
      roadmapId: string;
      courses: unknown[];
      removeIds?: string[];
    }) => unwrap<WriteCheck>("/ai/lecter/check/roadmap-courses", { method: "POST", body }),
  },

  /**
   * Tài liệu của chính giảng viên, làm nguyên liệu cho Lecter.
   *
   * Ở ai-service chứ không phải Nest, và đặt ngoài `lecter` vì đây là hạ tầng dùng chung —
   * Codey sau này gắn thêm một phạm vi chứ không dựng một bộ route thứ hai.
   *
   * Tệp KHÔNG đi qua đây: `presign` trả một URL đã ký, trình duyệt `PUT` thẳng lên kho rồi mới
   * gọi `register`. Xem `features/documents/upload.ts`.
   */
  aiDocuments: {
    limits: () => unwrap<DocumentLimits>("/ai/documents/status"),
    presign: (body: { filename: string; sizeBytes: number }) =>
      unwrap<{
        uploadUrl: string;
        headers: Record<string, string>;
        objectKey: string;
        expiresInSeconds: number;
      }>("/ai/documents/presign", { method: "POST", body }),
    register: (body: { objectKey: string; filename: string }) =>
      unwrap<AiDocument>("/ai/documents", { method: "POST", body }),
    list: async () =>
      (await unwrap<{ items: AiDocument[] }>("/ai/documents", { cache: "no-store" })).items,
    get: (id: string) => unwrap<AiDocument>(`/ai/documents/${id}`, { cache: "no-store" }),
    /** `preview`: URL mở inline cho khung xem trước thay vì tải về. */
    downloadUrl: (id: string, preview = false) =>
      unwrap<{ url: string; expiresInSeconds: number }>(
        `/ai/documents/${id}/download${preview ? "?preview=1" : ""}`,
      ),
    reindex: (id: string) =>
      unwrap<AiDocument>(`/ai/documents/${id}/reindex`, { method: "POST" }),
    remove: (id: string) => unwrap<void>(`/ai/documents/${id}`, { method: "DELETE" }),
  },

  aiStudio: {
    suggestTestCases: async (body: SuggestTestCasesInput) =>
      (
        await unwrap<{ cases: SuggestedTestCase[] }>("/ai/suggest/test-cases", {
          method: "POST",
          body: { ...body },
        })
      ).cases,
  },

  /**
   * judge-service chấm đồng bộ. Đây là đường "chạy thử": không tạo bài nộp, không ghi lịch
   * sử — giảng viên chỉ muốn biết đề của mình chạy có ra kết quả không.
   */
  judge: {
    run: (body: JudgeRunPayload) =>
      unwrap<JudgeRunResult>("/judge/run", { method: "POST", body: { ...body } }),

    /**
     * Mã khởi tạo sinh từ chữ ký hàm.
     *
     * Ở judge chứ không ở client: cùng module đó sinh ra driver, nên chữ ký hai bên không
     * thể lệch nhau. Xem `features/exercises/codegen.ts`.
     */
    starter: (body: { languages: string[]; spec: JudgeSpecPayload }) =>
      unwrap<{ starters: Record<string, string>; unsupported: Record<string, string> }>(
        "/judge/starter",
        { method: "POST", body },
      ),
  },

  courses: {
    catalogue: (params: ListExercisesParams = {}) =>
      unwrap<Page<CourseListItem>>(`/courses${query({ ...params })}`),
    mine: (params: ListExercisesParams = {}) =>
      unwrap<Page<CourseListItem>>(`/courses/mine${query({ ...params })}`),
    insights: (days: 7 | 30) => unwrap<LecturerInsights>(`/courses/mine/insights?days=${days}`),
    get: (id: string) => unwrap<Course>(`/courses/${id}?revision=1`),
    references: (id: string) => unwrap<{ roadmaps: ReferencedItem[]; blockers: UsageBlocker[] }>(`/courses/${id}/references`),
    create: (body: { title: string; level: string }) =>
      unwrap<Course>("/courses", { method: "POST", body }),
    update: (id: string, body: Record<string, unknown>, version?: string | null) =>
      unwrap<Course>(`/courses/${id}`, { method: "PATCH", body, ...ifMatch(version) }),
    discardRevision: (id: string) => unwrap<Course>(`/courses/${id}/discard-revision`, { method: "POST" }),
    coverUploadConfig: () =>
      unwrap<ArticleCoverUploadConfig>("/courses/cover-upload-config"),
    coverUploadUrl: (
      id: string,
      body: { filename: string; contentType: string; sizeBytes: number },
    ) => unwrap<ArticleCoverUpload>(`/courses/${id}/cover-upload-url`, { method: "POST", body }),
    /** Ghi cả cây; thứ tự lấy theo thứ tự mảng, id giữ nguyên để không mất tiến độ. */
    saveCurriculum: (id: string, chapters: unknown[]) =>
      unwrap<Course>(`/courses/${id}/curriculum`, { method: "PUT", body: { chapters } }),
    lessonContent: (id: string, lessonId: string) =>
      unwrap<LessonContent | null>(`/courses/${id}/lessons/${lessonId}/content?revision=1`),
    saveLessonContent: (id: string, lessonId: string, content: LessonContent, version?: string | null) =>
      unwrap<LessonContent>(`/courses/${id}/lessons/${lessonId}/content`, {
        method: "PUT",
        body: content as Record<string, unknown>,
        ...ifMatch(version),
      }),

    /** Kho video đã cấu hình chưa. Studio hỏi một lần rồi tắt/bật ô tải lên theo đó. */
    videoUploadConfig: () => unwrap<VideoUploadConfig>("/courses/video-upload/config"),
    videoUploadUrl: (
      id: string,
      lessonId: string,
      body: { filename: string; contentType: string; sizeBytes: number },
    ) =>
      unwrap<PresignedUpload>(`/courses/${id}/lessons/${lessonId}/video-upload-url`, {
        method: "POST",
        body,
      }),
    submit: (id: string, note?: string) =>
      unwrap<Course>(`/courses/${id}/submit`, { method: "POST", body: note ? { note } : {} }),
    withdraw: (id: string) => unwrap<Course>(`/courses/${id}/withdraw`, { method: "POST" }),
    requestRemoval: (id: string, reason: string) =>
      unwrap<Course>(`/courses/${id}/request-removal`, { method: "POST", body: { reason } }),
    restore: (id: string) => unwrap<Course>(`/courses/${id}/restore`, { method: "POST" }),
    remove: (id: string) => unwrap<void>(`/courses/${id}`, { method: "DELETE" }),
  },

  /**
   * Bài viết biên tập. Giảng viên chỉ thấy và sửa được bài của chính mình — ràng buộc
   * đó do learning-service áp, không phải do giao diện này ẩn nút đi.
   */
  articles: {
    mine: (params: { q?: string; status?: string; limit?: number; cursor?: string } = {}) =>
      unwrap<Page<ArticleListItem>>(`/articles/manage${query(params)}`),
    detail: (id: string) => unwrap<Article>(`/articles/manage/${id}`),
    create: (body: { title: string; slug?: string }) =>
      unwrap<Article>("/articles", { method: "POST", body }),
    update: (
      id: string,
      body: {
        title?: string;
        excerpt?: string;
        takeaway?: string;
        coverImageUrl?: string | null;
        readMinutes?: number;
        tagId?: string;
      },
      version?: string | null,
    ) => unwrap<Article>(`/articles/${id}`, { method: "PATCH", body, ...ifMatch(version) }),
    coverUploadConfig: () =>
      unwrap<ArticleCoverUploadConfig>("/articles/manage/cover-upload-config"),
    coverUploadUrl: (
      id: string,
      body: { filename: string; contentType: string; sizeBytes: number },
    ) => unwrap<ArticleCoverUpload>(`/articles/${id}/cover-upload-url`, { method: "POST", body }),
    saveContent: (id: string, contentHtml: string) =>
      unwrap<Article>(`/articles/${id}/content`, { method: "PUT", body: { contentHtml } }),
    submit: (id: string) => unwrap<Article>(`/articles/${id}/submit`, { method: "POST" }),
    withdraw: (id: string) => unwrap<Article>(`/articles/${id}/withdraw`, { method: "POST" }),
    discardRevision: (id: string) => unwrap<Article>(`/articles/${id}/discard-revision`, { method: "POST" }),
    requestRemoval: (id: string, reason: string) =>
      unwrap<Article>(`/articles/${id}/request-removal`, { method: "POST", body: { reason } }),
    restore: (id: string) => unwrap<Article>(`/articles/${id}/restore`, { method: "POST" }),
  },

  /**
   * Từ vựng chủ đề, do core-service sở hữu.
   *
   * Không nhầm với `GET /articles/tags`: đường đó chỉ trả chủ đề đã có bài công khai, nên
   * dùng để chọn lúc soạn thì bài đầu tiên của một chủ đề mới sẽ không bao giờ gắn được.
   */
  tags: {
    list: () => unwrap<Tag[]>("/tags"),
    /** Trùng tên thì trả về chủ đề đã có, không tạo bản sao. */
    create: (name: string) => unwrap<Tag>("/tags", { method: "POST", body: { name } }),
  },

  /**
   * Thông báo. Cùng API mà ứng dụng người học đọc — notification-service lọc theo đối
   * tượng nhận từ token, nên giảng viên chỉ thấy thông báo gửi cho mình hoặc cho tất cả.
   */
  /** Mẫu chứng chỉ (ADR 0005). `subject: null` = dùng cho cả khóa học và lộ trình. */
  /** Learners who completed a course or roadmap you own, with their certificate if claimed. */
  completions: (subject: "course" | "roadmap", id: string, q: CompletionsQuery) =>
    unwrap<CompletionsPage>(`/certificates/completions/${subject}/${id}${query({ ...q })}`),

  certificateTemplates: {
    list: () => unwrap<CertificateTemplate[]>("/certificate-templates"),
    get: (id: string) => unwrap<CertificateTemplate>(`/certificate-templates/${id}`),
    create: (body: CertificateTemplateInput) =>
      unwrap<CertificateTemplate>("/certificate-templates", { method: "POST", body }),
    update: (id: string, body: CertificateTemplateInput) =>
      unwrap<CertificateTemplate>(`/certificate-templates/${id}`, { method: "PATCH", body }),
    archive: (id: string) => unwrap<void>(`/certificate-templates/${id}`, { method: "DELETE" }),
    assetUploadUrl: (
      id: string,
      body: { kind: "logo" | "signature"; filename: string; contentType: string; sizeBytes: number },
    ) => unwrap<PresignedUpload>(`/certificate-templates/${id}/asset-upload-url`, { method: "POST", body }),
    attached: (subject: "courses" | "roadmaps", id: string) =>
      unwrap<{ templateId: string | null }>(`/${subject}/${id}/certificate-template`),
    attach: (subject: "courses" | "roadmaps", id: string, templateId: string | null) =>
      unwrap<{ templateId: string | null }>(`/${subject}/${id}/certificate-template`, {
        method: "PUT",
        body: { templateId },
      }),
  },
  notifications: {
    list: (params: { limit: number; before?: string }) =>
      unwrap<{ items: UiNotification[]; nextCursor: string | null }>(
        `/notifications?limit=${params.limit}${params.before ? `&before=${encodeURIComponent(params.before)}` : ""}&${NOTIFICATION_SCOPE}`,
      ),
    unreadCount: () => unwrap<{ count: number }>(`/notifications/unread-count?${NOTIFICATION_SCOPE}`),
    // keepalive: clicking a notification navigates at once, and the browser would cancel a plain request.
    markRead: (id: string) => unwrap<void>(`/notifications/${id}/read`, { method: "PATCH", keepalive: true }),
    markAllRead: () =>
      unwrap<{ marked: number }>(`/notifications/read-all?${NOTIFICATION_SCOPE}`, { method: "PATCH", keepalive: true }),
  },
};

/**
 * Những loại thông báo có nghĩa với giảng viên: quyết định trên bài của chính họ, và
 * thông báo hệ thống. KHÔNG bao gồm "khoá học/bài viết mới ra mắt" — những sự kiện đó
 * gửi `audienceType: ALL` cho mọi người đã đăng nhập, kể cả giảng viên, nhưng chúng dành
 * cho người học chứ không phải cho tác giả của chính nội dung đó.
 *
 * `CONTENT_ARCHIVED` và `REMOVAL_REQUEST_DENIED` trước đây vắng mặt, và đó là một lỗ thật
 * chứ không phải lựa chọn: notification-service vẫn gửi cả hai cho đúng tác giả, chỉ là
 * bộ lọc này chặn lại trước khi tới chuông. Hệ quả là hai kết cục quan trọng nhất của một
 * yêu cầu xin gỡ — được duyệt, hoặc bị từ chối — không bao giờ hiện ra, và tác giả chỉ
 * biết nội dung mình đã biến mất bằng cách tự mở trang ra xem. `COMMERCE_UPDATED` phải
 * đi cùng phạm vi này để giảng viên nhận được thông báo có học viên vừa mua khóa học.
 */
const NOTIFICATION_SCOPE =
  "types=CONTENT_APPROVED,CONTENT_CHANGES_REQUESTED,CONTENT_REJECTED,CONTENT_ARCHIVED,REMOVAL_REQUEST_DENIED,ADMIN_ANNOUNCEMENT,COMMERCE_UPDATED";

export interface ReferencedItem {
  id: string;
  title: string;
  slug: string;
}

/** Một loại dữ liệu đang chặn xoá, backend đã viết sẵn `label` tiếng Việt đứng sau số đếm. */
export interface UsageBlocker {
  kind: string;
  label: string;
  count: number;
}
