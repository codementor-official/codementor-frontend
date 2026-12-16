import { createApiClient } from "@codementor/api-client";
import type { CertificateDesign, CertificateRawData } from "@codementor/ui";
import type { ApiResponse } from "@codementor/types";
import type {
  JudgeRunPayload,
  JudgeRunResult,
  JudgeSpecPayload,
  SuggestTestCasesInput,
  SuggestedTestCase,
} from "@codementor/solve";
import { apiBaseUrl } from "@/lib/env";
import type {
  AiStatus,
  AiDocument,
  AiPage,
  TutorDocument,
  TutorSessionSummary,
  TutorTurn,
} from "@/features/ai-tutor/types";
import type {
  LecterContentCheck,
  LecterSessionSummary,
} from "@/features/workspace/lecter/types";
import type { Message } from "@ag-ui/client";
import type { CodeySessionSummary } from "@/features/codey/types";
import type { NotificationPage } from "@/types/notification";
import type {
  ExerciseSolutionComment,
  ExerciseSolutionInput,
  ExerciseSolutionsPage,
} from "@/types/exercise-solutions";
import type { RecommendationList } from "@/types/recommendation";
import type {
  DashboardInsight,
  LearningDashboard,
  PendingAssignment,
} from "@/features/dashboard/types";
import type {
  WorkspaceDetail,
  PublicWorkspaceDetail,
  WorkspaceMembersPage,
  WorkspaceAssignment,
  WorkspaceContentPage,
  WorkspaceDocument,
  WorkspaceExercise,
  WorkspaceExerciseDetail,
  WorkspaceSubmission,
  WorkspaceMemberDetail,
  WorkspaceJoinRequest,
  WorkspaceOverview,
  WorkspacePage,
  WorkspacePermission,
  WorkspaceRole,
  WorkspaceSummary,
  WorkspaceUploadConfig,
  PresignedWorkspaceUpload,
  WorkspaceMessage,
  WorkspaceMessagePage,
} from "@/features/workspace/types";
import type {
  ArticleDetail,
  ArticleSummary,
  CatalogueParams,
  CourseDetail,
  CourseEnrollment,
  CourseProgress,
  CourseSummary,
  EnrolledCourse,
  ExerciseDetail,
  ExerciseProgressSummary,
  ExerciseSummary,
  ExerciseTopicSummary,
  LessonContent,
  LessonProgress,
  Page,
  ProgressStatus,
  RoadmapDetail,
  RoadmapEnrollment,
  EnrolledRoadmap,
  RoadmapProgress,
  RoadmapSummary,
} from "@/types/catalogue";
import type {
  AccountProfile,
  EmailVerificationStatus,
  BookmarkPage,
  BookmarkSort,
  BookmarkTarget,
  ContentReport,
  ReportCategory,
  ReportTarget,
  PresignedAvatarUpload,
  UserActivityEntry,
  UserLearningPreferences,
  UserActivityCalendar,
  UserLearningStats,
  LearningLeaderboardEntry,
  UserSettings,
} from "@/features/account/types";

/**
 * The single place that knows a backend URL. Everything below calls the gateway, so
 * moving a resource between services is a change to kong.yml and to nothing here.
 */
let readAccessToken: () => string | null = () => null;

/** Called once by the auth provider; keeps the client free of React imports. */
export function setAccessTokenReader(reader: () => string | null): void {
  readAccessToken = reader;
}

/**
 * Token của phiên popup, hoặc `null` với phiên đăng nhập bằng mật khẩu (token nằm trong cookie
 * HttpOnly). Chỉ những nơi KHÔNG đi qua `request()` mới cần nó — hiện chỉ có SSE của Lecter,
 * và ở đó `null` là hợp lệ: tầng Node `/api/copilotkit` gắn token hộ từ cookie.
 */
export function currentAccessToken(): string | null {
  return readAccessToken();
}

/** Phiên Google/Facebook: token nằm trong tab, gọi thẳng gateway như trước. */
const direct = createApiClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => readAccessToken(),
});

/**
 * Phiên đăng nhập bằng mật khẩu: token nằm trong cookie HttpOnly nên trình duyệt không
 * gắn `Authorization` được. Proxy cùng origin ở `/api/backend` gắn hộ phía server.
 */
const viaBff = createApiClient({ baseUrl: "/api/backend" });

function request<T>(
  path: string,
  options?: Parameters<typeof direct>[1],
): Promise<T> {
  return readAccessToken()
    ? direct<T>(path, options)
    : viaBff<T>(path, options);
}

export interface TutorUsage {
  used: number;
  limit: number;
  resetsAt: string;
}

/** Every backend response is wrapped by the response interceptor in libs/platform. */
export async function unwrap<T>(
  path: string,
  options?: Parameters<typeof request>[1],
): Promise<T> {
  const response = await request<ApiResponse<T> | undefined>(path, options);
  // 204 No Content — mọi lệnh DELETE trả về thế này. Không có thân thì không có `data` để
  // bóc, và đọc `.data` của `undefined` là chỗ "can't access property data" nổ ra ngay khi
  // xoá thành công: bản ghi đã mất rồi mà màn hình vẫn báo lỗi.
  return response?.data as T;
}

function query(
  params: CatalogueParams | Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : "";
}

/** A pending offer to hand a study group to another member. */
export interface OwnershipOffer {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  toMembershipId: string;
  status: "pending" | "accepted" | "declined" | "cancelled";
  expiresAt: string;
  createdAt: string;
  /** True when the current user is the recipient. */
  forMe?: boolean;
}

export type CertificateSubject = "course" | "roadmap";

/** Chứng chỉ đã cấp — `design` và `data` là ảnh chụp lúc cấp (ADR 0005). */
export interface IssuedCertificate {
  id: string;
  code: string;
  subject: CertificateSubject;
  subjectId: string;
  recipientName: string;
  data: CertificateRawData;
  design: CertificateDesign;
  issuedAt: string;
}

export type CertificateStatus =
  | { status: "locked"; progressPercent: number; preview: { design: CertificateDesign; data: CertificateRawData } }
  | { status: "claimable"; preview: { design: CertificateDesign; data: CertificateRawData } }
  | { status: "issued"; certificate: IssuedCertificate };

export const api = {
  ai: {
    prepare: (slug: string, documentIds: string[]) =>
      unwrap<Pick<AiDocument, "id" | "state" | "chunkCount" | "error">[]>(
        `/workspaces/${encodeURIComponent(slug)}/ai/documents/prepare`,
        { method: "POST", body: { documentIds } },
      ),
    documentStates: (slug: string, documentIds: string[]) =>
      unwrap<Pick<AiDocument, "id" | "state" | "chunkCount" | "error">[]>(
        `/workspaces/${encodeURIComponent(slug)}/ai/documents/status`,
        { method: "POST", body: { documentIds } },
      ),
    status: (slug: string) =>
      unwrap<AiStatus>(`/workspaces/${encodeURIComponent(slug)}/ai/status`, {
        cache: "no-store",
      }),
    documents: (
      slug: string,
      params: { page?: number; limit?: number; q?: string } = {},
    ) =>
      unwrap<AiPage<AiDocument>>(
        `/workspaces/${encodeURIComponent(slug)}/ai/documents${query(params)}`,
        { cache: "no-store" },
      ),
    index: (slug: string, id: string) =>
      unwrap<Pick<AiDocument, "id" | "state" | "chunkCount" | "error">>(
        `/workspaces/${encodeURIComponent(slug)}/ai/documents/${id}/index`,
        { method: "POST" },
      ),
  },
  me: () => unwrap<AccountProfile>("/me"),
  dashboard: {
    insight: () => unwrap<DashboardInsight>("/ai/dashboard/insight"),
    generateInsight: () =>
      unwrap<DashboardInsight>("/ai/dashboard/insight", { method: "POST" }),
    applyInsight: () =>
      unwrap<DashboardInsight>("/ai/dashboard/insight/apply", {
        method: "POST",
      }),
    removeAppliedInsight: () =>
      unwrap<DashboardInsight>("/ai/dashboard/insight/apply", {
        method: "DELETE",
      }),
    setInsightHidden: (hidden: boolean) =>
      unwrap<{ hidden: boolean }>("/ai/dashboard/insight/visibility", {
        method: "PATCH",
        body: { hidden },
      }),
    learning: () => unwrap<LearningDashboard>("/activity/me/dashboard"),
    assignments: () =>
      unwrap<PendingAssignment[]>("/workspaces/me/pending-assignments"),
  },
  account: {
    emailVerification: () =>
      unwrap<EmailVerificationStatus>("/me/email-verification", {
        cache: "no-store",
      }),
    sendVerificationEmail: () =>
      unwrap<EmailVerificationStatus & { sent: boolean }>(
        "/me/email-verification",
        { method: "POST" },
      ),
    updateProfile: (
      body: Partial<
        Pick<
          AccountProfile,
          | "displayName"
          | "handle"
          | "bio"
          | "avatarUrl"
          | "websiteUrl"
          | "githubHandle"
          | "locale"
          | "timezone"
        >
      >,
    ) => unwrap<AccountProfile>("/me", { method: "PATCH", body }),
    /** Needs the current password; the server then signs the account out everywhere. */
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      unwrap<{ signedOut: boolean }>("/me/password", { method: "POST", body }),
    avatarUploadUrl: (body: {
      filename: string;
      contentType: string;
      sizeBytes: number;
    }) =>
      unwrap<PresignedAvatarUpload>("/me/avatar/upload-url", {
        method: "POST",
        body,
      }),
    settings: () => unwrap<UserSettings>("/me/settings"),
    updateSettings: (body: Partial<UserSettings>) =>
      unwrap<UserSettings>("/me/settings", { method: "PATCH", body }),
    resetSettings: () =>
      unwrap<UserSettings>("/me/settings", { method: "DELETE" }),
    preferences: () => unwrap<UserLearningPreferences>("/me/preferences"),
    updatePreferences: (
      body: Partial<Omit<UserLearningPreferences, "completedAt">> & {
        completedAt?: never;
      },
    ) =>
      unwrap<UserLearningPreferences>("/me/preferences", {
        method: "PATCH",
        body,
      }),
    stats: () => unwrap<UserLearningStats>("/me/stats"),
    leaderboard: (limit = 5) =>
      unwrap<LearningLeaderboardEntry[]>(
        `/users/leaderboard${query({ limit })}`,
      ),
    activityCalendar: (weeks = 13) =>
      unwrap<UserActivityCalendar>(`/activity/me/calendar${query({ weeks })}`),
    recentActivity: (limit = 10) =>
      unwrap<UserActivityEntry[]>(`/activity/me${query({ limit })}`),
    bookmarks: (
      params: {
        type?: BookmarkTarget;
        q?: string;
        sort?: BookmarkSort;
        page?: number;
        limit?: number;
      } = {},
    ) => unwrap<BookmarkPage>(`/me/bookmarks${query(params)}`),
    bookmarkStatus: (targetType: BookmarkTarget, targetId: string) =>
      unwrap<{ saved: boolean }>(`/me/bookmarks/${targetType}/${targetId}`),
    saveBookmark: (body: {
      targetType: BookmarkTarget;
      targetId: string;
      targetRef?: string;
    }) =>
      unwrap<BookmarkPage["items"][number]>("/me/bookmarks", {
        method: "POST",
        body,
      }),
    removeBookmark: (targetType: BookmarkTarget, targetId: string) =>
      unwrap<{ removed: true }>(`/me/bookmarks/${targetType}/${targetId}`, {
        method: "DELETE",
      }),
    submitReport: (body: {
      targetType: ReportTarget;
      targetId: string;
      targetRef?: string;
      category: ReportCategory;
      note?: string;
    }) => unwrap<ContentReport>("/me/reports", { method: "POST", body }),
  },

  /**
   * The public catalogue: published, public content from every author.
   *
   * These are the same gateway routes the lecturer app calls, but only the read side —
   * a learner browses, it does not author. The `/…/mine` variants are deliberately absent.
   */
  roadmaps: {
    catalogue: (params: CatalogueParams = {}) =>
      unwrap<Page<RoadmapSummary>>(`/roadmaps${query(params)}`),
    topics: () => unwrap<ExerciseTopicSummary[]>("/roadmaps/topics"),
    /** Takes the UUID, not the slug — the service has no slug lookup. */
    detail: (id: string) => unwrap<RoadmapDetail>(`/roadmaps/${id}`),
    mine: () => unwrap<EnrolledRoadmap[]>("/roadmaps/enrollments/mine"),
    enroll: (id: string) =>
      unwrap<RoadmapEnrollment>(`/roadmaps/${id}/enroll`, { method: "POST" }),
    unenroll: (id: string) =>
      unwrap<void>(`/roadmaps/${id}/enroll`, { method: "DELETE" }),
    progress: (id: string) =>
      unwrap<RoadmapProgress>(`/roadmaps/${id}/progress`),
  },
  certificates: {
    status: (subject: CertificateSubject, id: string) =>
      unwrap<CertificateStatus>(`/certificates/status/${subject}/${id}`),
    claim: (subject: CertificateSubject, subjectId: string, recipientName: string) =>
      unwrap<Extract<CertificateStatus, { status: "issued" }>>("/certificates", {
        method: "POST",
        body: { subject, subjectId, recipientName },
      }),
    mine: () => unwrap<IssuedCertificate[]>("/certificates/mine"),
  },
  courses: {
    catalogue: (params: CatalogueParams & { ids?: string } = {}) =>
      unwrap<Page<CourseSummary>>(`/courses${query(params)}`),
    topics: () => unwrap<ExerciseTopicSummary[]>("/courses/topics"),
    detail: (id: string) => unwrap<CourseDetail>(`/courses/${id}`),

    /** "Khoá học của tôi" — every course I'm enrolled in, most recently active first. */
    mine: () => unwrap<EnrolledCourse[]>("/courses/enrollments/mine"),

    enroll: (id: string, viaRoadmapId?: string) =>
      unwrap<CourseEnrollment>(`/courses/${id}/enroll`, {
        method: "POST",
        body: viaRoadmapId ? { viaRoadmapId } : {},
      }),
    unenroll: (id: string) =>
      unwrap<void>(`/courses/${id}/enroll`, { method: "DELETE" }),

    lessonContent: (courseId: string, lessonId: string) =>
      unwrap<LessonContent | null>(
        `/courses/${courseId}/lessons/${lessonId}/content`,
      ),

    /** Works before enrolling too — `enrollment` is null and the lessons still come back. */
    progress: (id: string) => unwrap<CourseProgress>(`/courses/${id}/progress`),

    /**
     * `timeSpentSeconds` is this session only; the server adds it to the running total.
     * Sending a cumulative figure would double-count on every save.
     */
    recordProgress: (
      courseId: string,
      lessonId: string,
      body: {
        status: ProgressStatus;
        timeSpentSeconds?: number;
        lastPositionSeconds?: number | null;
      },
    ) =>
      unwrap<LessonProgress>(
        `/courses/${courseId}/lessons/${lessonId}/progress`,
        {
          method: "PUT",
          body,
        },
      ),
  },
  exercises: {
    bank: (params: CatalogueParams = {}) =>
      unwrap<Page<ExerciseSummary>>(`/exercises${query(params)}`),
    topics: () => unwrap<ExerciseTopicSummary[]>("/exercises/topics"),
    progressSummary: () =>
      unwrap<ExerciseProgressSummary>("/exercises/progress-summary"),
    /** Takes the UUID, not the slug — the service has no slug lookup. */
    detail: (id: string) => unwrap<ExerciseDetail>(`/exercises/${id}`),
    solutions: {
      list: (
        exerciseId: string,
        params: {
          page?: number;
          sort?: "newest" | "popular";
          q?: string;
          language?: string;
        } = {},
      ) =>
        unwrap<ExerciseSolutionsPage>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions${query(params)}`,
        ),
      create: (exerciseId: string, body: ExerciseSolutionInput) =>
        unwrap<{ id: string }>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions`,
          { method: "POST", body: { ...body } },
        ),
      update: (
        exerciseId: string,
        solutionId: string,
        body: ExerciseSolutionInput,
      ) =>
        unwrap<{ id: string }>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions/${solutionId}`,
          { method: "PATCH", body: { ...body } },
        ),
      remove: (exerciseId: string, solutionId: string) =>
        unwrap<{ deleted: boolean }>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions/${solutionId}`,
          { method: "DELETE" },
        ),
      vote: (exerciseId: string, solutionId: string, voted: boolean) =>
        unwrap<{ voted: boolean }>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions/${solutionId}/vote`,
          { method: voted ? "DELETE" : "POST" },
        ),
      comments: (exerciseId: string, solutionId: string) =>
        unwrap<ExerciseSolutionComment[]>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions/${solutionId}/comments`,
        ),
      comment: (exerciseId: string, solutionId: string, body: string) =>
        unwrap<{ id: string }>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions/${solutionId}/comments`,
          { method: "POST", body: { body } },
        ),
      removeComment: (
        exerciseId: string,
        solutionId: string,
        commentId: string,
      ) =>
        unwrap<{ deleted: boolean }>(
          `/exercises/${encodeURIComponent(exerciseId)}/solutions/${solutionId}/comments/${commentId}`,
          { method: "DELETE" },
        ),
    },
  },

  /**
   * Đề xuất theo hồ sơ học tập. `userId` luôn lấy từ token — không route nào ở đây nhận id
   * người dùng, nên không có gì để truyền vào. Cờ tắt/bật gợi ý thích ứng do service đọc
   * lấy: khi tắt, `personalized` về `false` và danh sách là bảng phổ biến chung.
   */
  recommendations: {
    roadmaps: (limit = 6) =>
      unwrap<RecommendationList>(
        `/recommendations/roadmaps${query({ limit })}`,
      ),
    courses: (limit = 6) =>
      unwrap<RecommendationList>(`/recommendations/courses${query({ limit })}`),
    exercises: (limit = 6) =>
      unwrap<RecommendationList>(
        `/recommendations/exercises${query({ limit })}`,
      ),
    articles: (limit = 6) =>
      unwrap<RecommendationList>(
        `/recommendations/articles${query({ limit })}`,
      ),
    /**
     * Bài viết liên quan bài đang đọc. Service bỏ chính bài đó khỏi kết quả và ưu tiên
     * bài cùng chủ đề — vẫn xếp theo hồ sơ học tập, không phải danh sách cùng tag thuần.
     */
    relatedArticles: (articleId: string, limit = 4) =>
      unwrap<RecommendationList>(
        `/recommendations/articles/related${query({ articleId, limit })}`,
      ),
    /** Chỉ nhóm CÔNG KHAI và đang hoạt động; nhóm đã tham gia bị service loại sẵn. */
    groups: (limit = 6) =>
      unwrap<RecommendationList>(`/recommendations/groups${query({ limit })}`),
    /** Một bài kế tiếp sau khi vừa nộp đạt — trả về cùng dạng danh sách, nhiều nhất 1 mục. */
    nextExercise: (exerciseId: string) =>
      unwrap<RecommendationList>(
        `/recommendations/exercises/next${query({ exerciseId })}`,
      ),
  },

  /**
   * Từ vựng chủ đề dùng chung, cho ô chọn chủ đề ở Studio bài tập workspace.
   * Chỉ đọc: `POST /tags` giới hạn cho admin và giảng viên, người học không tạo chủ đề mới.
   */
  tags: {
    list: () => unwrap<{ id: string; slug: string; name: string }[]>("/tags"),
  },

  /**
   * Bài viết. Trước đây trang `/articles` đọc `src/data/articles.ts` — nghĩa là bài admin
   * vừa đăng, và cả liên kết trong thông báo trỏ tới nó, đều ra 404.
   */
  articles: {
    catalogue: (params: CatalogueParams & { tag?: string } = {}) =>
      unwrap<Page<ArticleSummary>>(`/articles${query(params)}`),
    tags: () => unwrap<{ name: string; count: number }[]>("/articles/tags"),
    read: (slug: string) => unwrap<ArticleDetail>(`/articles/${slug}`),
  },

  /**
   * Lịch sử thông báo. WebSocket chỉ mang thông báo phát sinh khi tab đang mở; mọi thứ
   * còn lại — đăng nhập lại, F5, vừa hết mạng — đều đọc từ đây.
   */
  notifications: {
    list: (params: { limit?: number; before?: string } = {}) =>
      unwrap<NotificationPage>(`/notifications${query(params)}`),
    unreadCount: () => unwrap<{ count: number }>("/notifications/unread-count"),
    // keepalive: clicking a notification navigates at once, and the browser would cancel a plain request.
    markRead: (id: string) =>
      unwrap<void>(`/notifications/${id}/read`, { method: "PATCH", keepalive: true }),
    markAllRead: () =>
      unwrap<{ marked: number }>("/notifications/read-all", {
        method: "PATCH",
        keepalive: true,
      }),
  },

  workspaces: {
    messages: (
      slug: string,
      params: { before?: string; limit?: number } = {},
    ) =>
      unwrap<WorkspaceMessagePage>(
        `/workspaces/${encodeURIComponent(slug)}/messages${query(params)}`,
      ),
    unreadMessages: (slug: string) =>
      unwrap<{ count: number }>(
        `/workspaces/${encodeURIComponent(slug)}/messages/unread`,
      ),
    messageResources: (slug: string) =>
      unwrap<{
        items: Array<{
          url: string;
          title: string;
          kind: "file" | "link";
          senderName: string;
          createdAt: string;
        }>;
        total: number;
        scannedMessages: number;
      }>(`/workspaces/${encodeURIComponent(slug)}/messages/resources`),
    /** Link ký sẵn cho một tệp chat: tệp nằm dưới `private/`, URL thô trong tin nhắn không mở được. */
    messageAttachmentView: (slug: string, url: string) =>
      unwrap<{ url: string; expiresInSeconds: number }>(
        `/workspaces/${encodeURIComponent(slug)}/messages/attachments/view?url=${encodeURIComponent(url)}`,
      ),
    messageAttachmentUploadUrl: (
      slug: string,
      body: { filename: string; contentType: string; sizeBytes: number },
    ) =>
      unwrap<PresignedWorkspaceUpload & { maxBytes: number }>(
        `/workspaces/${encodeURIComponent(slug)}/messages/attachments/upload-url`,
        { method: "POST", body },
      ),
    createMessage: (slug: string, content: string) =>
      unwrap<WorkspaceMessage>(
        `/workspaces/${encodeURIComponent(slug)}/messages`,
        { method: "POST", body: { content } },
      ),
    updateMessage: (slug: string, messageId: string, content: string) =>
      unwrap<WorkspaceMessage>(
        `/workspaces/${encodeURIComponent(slug)}/messages/${encodeURIComponent(messageId)}`,
        { method: "PATCH", body: { content } },
      ),
    deleteMessage: (slug: string, messageId: string) =>
      unwrap<WorkspaceMessage>(
        `/workspaces/${encodeURIComponent(slug)}/messages/${encodeURIComponent(messageId)}`,
        { method: "DELETE" },
      ),
    markMessagesRead: (slug: string) =>
      unwrap<{ readAt: string }>(
        `/workspaces/${encodeURIComponent(slug)}/messages/read`,
        { method: "POST" },
      ),
    list: (
      params: {
        ids?: string;
        scope?: "all" | "mine" | "owned" | "joined" | "public" | "discover" | "archived";
        q?: string;
        topic?: string;
        page?: number;
        limit?: number;
      } = {},
    ) => unwrap<WorkspacePage>(`/workspaces${query(params)}`),
    summary: () => unwrap<WorkspaceSummary>("/workspaces/summary"),
    detail: (slug: string) =>
      unwrap<WorkspaceDetail>(`/workspaces/${encodeURIComponent(slug)}`),
    publicDetail: (slug: string) =>
      unwrap<PublicWorkspaceDetail>(
        `/workspaces/${encodeURIComponent(slug)}/public`,
      ),
    overview: (
      slug: string,
      params: {
        activitySearch?: string;
        activityPage?: number;
        activityLimit?: number;
      } = {},
    ) =>
      unwrap<WorkspaceOverview>(
        `/workspaces/${encodeURIComponent(slug)}/overview${query(params)}`,
      ),
    documents: (
      slug: string,
      params: {
        page?: number;
        limit?: number;
        q?: string;
        status?: string;
        type?: string;
      } = {},
    ) =>
      unwrap<WorkspaceContentPage<WorkspaceDocument>>(
        `/workspaces/${encodeURIComponent(slug)}/documents${query(params)}`,
      ),
    documentUploadConfig: (slug: string) =>
      unwrap<WorkspaceUploadConfig>(
        `/workspaces/${encodeURIComponent(slug)}/documents/upload-config`,
      ),
    documentUploadUrl: (
      slug: string,
      body: { filename: string; contentType: string; sizeBytes: number },
    ) =>
      unwrap<PresignedWorkspaceUpload>(
        `/workspaces/${encodeURIComponent(slug)}/documents/upload-url`,
        { method: "POST", body },
      ),
    createDocument: (
      slug: string,
      body: {
        filename: string;
        contentType: string;
        sizeBytes: number;
        title: string;
        docType: string;
        topic?: string;
        storageKey: string;
        url: string;
      },
    ) =>
      unwrap<WorkspaceDocument>(
        `/workspaces/${encodeURIComponent(slug)}/documents`,
        { method: "POST", body },
      ),
    updateDocument: (
      slug: string,
      id: string,
      body: {
        title?: string;
        topic?: string | null;
        status?: string;
        reason?: string;
      },
    ) =>
      unwrap<WorkspaceDocument>(
        `/workspaces/${encodeURIComponent(slug)}/documents/${id}`,
        { method: "PATCH", body },
      ),
    /** One document, for a link straight to it (admin opening a reported file). */
    document: (slug: string, id: string) =>
      unwrap<WorkspaceDocument>(`/workspaces/${encodeURIComponent(slug)}/documents/${encodeURIComponent(id)}`),
    deleteDocument: (slug: string, id: string, reason: string) =>
      unwrap<void>(`/workspaces/${encodeURIComponent(slug)}/documents/${id}`, {
        method: "DELETE",
        body: { reason },
      }),
    pendingDocumentCount: (slug: string) =>
      unwrap<{ count: number }>(
        `/workspaces/${encodeURIComponent(slug)}/documents/pending-count`,
      ),
    restoreDocument: (slug: string, id: string) =>
      unwrap<{ restored: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/documents/${id}/restore`,
        { method: "POST" },
      ),
    purgeDocument: (slug: string, id: string) =>
      unwrap<void>(
        `/workspaces/${encodeURIComponent(slug)}/documents/${id}/permanent`,
        { method: "DELETE" },
      ),
    reportDocument: (
      slug: string,
      id: string,
      body: { category: string; note?: string },
    ) =>
      unwrap<{ id: string; status: string; createdAt: string }>(
        `/workspaces/${encodeURIComponent(slug)}/documents/${id}/reports`,
        { method: "POST", body },
      ),
    documentDownload: (slug: string, id: string, preview = false) =>
      unwrap<{ url: string | null; expiresInSeconds: number | null }>(
        `/workspaces/${encodeURIComponent(slug)}/documents/${id}/download${preview ? "?preview=1" : ""}`,
      ),
    assetUploadUrl: (
      slug: string,
      body: {
        filename: string;
        contentType: string;
        sizeBytes: number;
        kind: "cover";
      },
    ) =>
      unwrap<PresignedWorkspaceUpload>(
        `/workspaces/${encodeURIComponent(slug)}/assets/upload-url`,
        { method: "POST", body },
      ),
    coverPreview: (slug: string) =>
      unwrap<{ url: string | null; expiresInSeconds: number | null }>(
        `/workspaces/${encodeURIComponent(slug)}/assets/cover`,
      ),
    workspaceExercises: (
      slug: string,
      params: {
        page?: number;
        limit?: number;
        q?: string;
        status?: string;
        difficulty?: string;
        scope?: "all" | "assigned" | "public";
      } = {},
    ) =>
      unwrap<WorkspaceContentPage<WorkspaceExercise>>(
        `/workspaces/${encodeURIComponent(slug)}/exercises${query(params)}`,
      ),
    attachExercise: (
      slug: string,
      body: {
        exerciseId: string;
        dueAt?: string;
        attemptLimit?: number;
        allowRetry?: boolean;
        allowLateSubmission?: boolean;
        memberIds: string[];
      },
    ) =>
      unwrap<{ attached: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/attach`,
        { method: "POST", body },
      ),
    createWorkspaceExercise: (
      slug: string,
      body: {
        slug?: string;
        title: string;
        summary?: string;
        difficulty: "easy" | "medium" | "hard";
        source?: "manual" | "ai";
        xpReward?: number;
        estimatedMinutes?: number | null;
        timeLimitMs?: number;
        memoryLimitKb?: number;
        content: Record<string, unknown>;
        tagIds?: string[];
        dueAt?: string;
        attemptLimit?: number;
        allowRetry?: boolean;
        allowLateSubmission?: boolean;
        memberIds: string[];
      },
    ) =>
      unwrap<WorkspaceExercise>(
        `/workspaces/${encodeURIComponent(slug)}/exercises`,
        { method: "POST", body },
      ),
    generateWorkspaceExerciseDraft: (
      slug: string,
      body: {
        prompt: string;
        documentIds?: string[];
        difficulty?: "easy" | "medium" | "hard";
      },
    ) =>
      unwrap<{
        title: string;
        summary: string;
        difficulty: "easy" | "medium" | "hard";
        source: "ai";
        content: Record<string, unknown>;
        sourceDocuments: Array<{ id: string; title: string }>;
      }>(`/workspaces/${encodeURIComponent(slug)}/exercises/generate-draft`, {
        method: "POST",
        body,
      }),
    duplicateWorkspaceExercise: (slug: string, id: string) =>
      unwrap<WorkspaceExercise>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/${id}/duplicate`,
        { method: "POST" },
      ),
    updateWorkspaceExercise: (
      slug: string,
      id: string,
      body: {
        dueAt?: string | null;
        attemptLimit?: number | null;
        allowRetry?: boolean;
        allowLateSubmission?: boolean;
        memberIds?: string[];
        title?: string;
        estimatedMinutes?: number | null;
        timeLimitMs?: number;
        memoryLimitKb?: number;
        summary?: string | null;
        difficulty?: "easy" | "medium" | "hard";
        xpReward?: number;
        publicationStatus?: "published" | "hidden";
        reason?: string;
        content?: Record<string, unknown>;
        tagIds?: string[];
      },
    ) =>
      unwrap<{ updated: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/${id}`,
        { method: "PATCH", body },
      ),
    deleteWorkspaceExercise: (slug: string, id: string, reason: string) =>
      unwrap<void>(`/workspaces/${encodeURIComponent(slug)}/exercises/${id}`, {
        method: "DELETE",
        body: { reason },
      }),
    restoreWorkspaceExercise: (slug: string, id: string) =>
      unwrap<{ restored: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/${id}/restore`,
        { method: "POST" },
      ),
    purgeWorkspaceExercise: (slug: string, id: string) =>
      unwrap<void>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/${id}/permanent`,
        { method: "DELETE" },
      ),
    workspaceExerciseDetail: (slug: string, id: string) =>
      unwrap<WorkspaceExerciseDetail>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/${id}/detail`,
      ),
    workspaceExerciseForSolve: (slug: string, id: string) =>
      unwrap<ExerciseDetail>(
        `/workspaces/${encodeURIComponent(slug)}/exercises/${id}/solve`,
      ),
    assignments: (
      slug: string,
      params: {
        page?: number;
        limit?: number;
        q?: string;
        status?: string;
        groupExerciseId?: string;
      } = {},
    ) =>
      unwrap<WorkspaceContentPage<WorkspaceAssignment>>(
        `/workspaces/${encodeURIComponent(slug)}/assignments${query(params)}`,
      ),
    updateAssignment: (
      slug: string,
      id: string,
      body: {
        status?: string;
        reviewStatus?: string;
        feedback?: string | null;
      },
    ) =>
      unwrap<{ updated: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/assignments/${id}`,
        { method: "PATCH", body },
      ),
    submissionHistory: (slug: string, id: string) =>
      unwrap<{ items: WorkspaceSubmission[]; canReview: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/assignments/${id}/submissions`,
      ),
    create: (body: { name: string; description?: string; topic?: string }) =>
      unwrap<WorkspaceDetail>("/workspaces", { method: "POST", body }),
    join: (inviteCode: string) =>
      unwrap<{
        status: "joined" | "pending";
        requestId?: string;
        workspaceSlug: string;
      }>("/workspaces/join", {
        method: "POST",
        body: { inviteCode },
      }),
    update: (
      slug: string,
      body: {
        name?: string;
        description?: string | null;
        topic?: string | null;
        privacy?: "public" | "private";
        joinPolicy?: "open" | "approval" | "invite_only";
        avatarUrl?: string | null;
        avatarKey?: string | null;
        coverUrl?: string | null;
        coverKey?: string | null;
        coverPosition?: "top" | "center" | "bottom";
        coverFit?: "cover" | "contain";
        coverHeight?: "compact" | "medium" | "tall";
      },
    ) =>
      unwrap<WorkspaceDetail>(`/workspaces/${encodeURIComponent(slug)}`, {
        method: "PATCH",
        body,
      }),
    archive: (slug: string) =>
      unwrap<{ archived: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/archive`,
        { method: "POST" },
      ),
    restore: (slug: string) =>
      unwrap<{ restored: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/restore`,
        { method: "POST" },
      ),
    remove: (slug: string) =>
      unwrap<{ deleted: boolean }>(`/workspaces/${encodeURIComponent(slug)}`, {
        method: "DELETE",
      }),
    rotateInviteCode: (slug: string) =>
      unwrap<{ inviteCode: string }>(
        `/workspaces/${encodeURIComponent(slug)}/invite-code/rotate`,
        { method: "POST" },
      ),
    leave: (slug: string) =>
      unwrap<{ left: boolean }>(
        `/workspaces/${encodeURIComponent(slug)}/leave`,
        { method: "POST" },
      ),
    members: (
      slug: string,
      params: {
        search?: string;
        q?: string;
        role?: WorkspaceRole;
        page?: number;
        limit?: number;
        progress?: "not_started" | "in_progress" | "completed";
        activityLevel?: "low" | "medium" | "high";
        submissionStatus?: "not_submitted" | "submitted" | "passed";
        joinedFrom?: string;
        joinedTo?: string;
      } = {},
    ) =>
      unwrap<WorkspaceMembersPage>(
        `/workspaces/${encodeURIComponent(slug)}/members${query(params)}`,
      ),
    memberDetail: (slug: string, memberId: string) =>
      unwrap<WorkspaceMemberDetail>(
        `/workspaces/${encodeURIComponent(slug)}/members/${memberId}`,
      ),
    updateMemberPermissions: (
      slug: string,
      memberId: string,
      permissions: Partial<Record<WorkspacePermission, boolean | null>>,
    ) =>
      unwrap<WorkspaceMemberDetail>(
        `/workspaces/${encodeURIComponent(slug)}/members/${memberId}/permissions`,
        { method: "PUT", body: { permissions } },
      ),
    requestJoin: (slug: string, message?: string) =>
      unwrap<{ status: string; requestId?: string; workspaceSlug: string }>(
        `/workspaces/${encodeURIComponent(slug)}/join-request`,
        { method: "POST", body: { message } },
      ),
    joinRequests: (
      slug: string,
      status: "pending" | "rejected" | "all" = "pending",
    ) =>
      unwrap<{ items: WorkspaceJoinRequest[] }>(
        `/workspaces/${encodeURIComponent(slug)}/join-requests${query({ status })}`,
      ),
    reviewJoinRequest: (
      slug: string,
      requestId: string,
      decision: "approve" | "reject",
    ) =>
      unwrap<{ status: string }>(
        `/workspaces/${encodeURIComponent(slug)}/join-requests/${requestId}/${decision}`,
        { method: "POST" },
      ),
    invite: (slug: string, handle: string) =>
      unwrap<{
        invitationId: string;
        user: { id: string; displayName: string; avatarUrl: string | null };
      }>(`/workspaces/${encodeURIComponent(slug)}/invitations`, {
        method: "POST",
        body: { handle },
      }),
    invitations: (
      slug: string,
      params: {
        search?: string;
        q?: string;
        page?: number;
        limit?: number;
      } = {},
    ) =>
      unwrap<{
        items: Array<{
          id: string;
          user: { id: string; displayName: string; avatarUrl: string | null };
          role: WorkspaceRole;
          invitedAt: string;
        }>;
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      }>(`/workspaces/${encodeURIComponent(slug)}/invitations${query(params)}`),
    acceptInvitation: (slug: string, invitationId: string) =>
      unwrap<WorkspaceDetail>(
        `/workspaces/${encodeURIComponent(slug)}/invitations/${invitationId}/accept`,
        { method: "POST" },
      ),
    revokeInvitation: (slug: string, invitationId: string) =>
      unwrap<void>(
        `/workspaces/${encodeURIComponent(slug)}/invitations/${invitationId}`,
        { method: "DELETE" },
      ),
    updateMemberRole: (
      slug: string,
      memberId: string,
      role: Exclude<WorkspaceRole, "owner">,
    ) =>
      unwrap<void>(
        `/workspaces/${encodeURIComponent(slug)}/members/${memberId}/role`,
        {
          method: "PATCH",
          body: { role },
        },
      ),
    removeMember: (slug: string, memberId: string, reason: string) =>
      unwrap<void>(
        `/workspaces/${encodeURIComponent(slug)}/members/${memberId}`,
        { method: "DELETE", body: { reason } },
      ),
    transferOwnership: (slug: string, memberId: string) =>
      unwrap<{ status: "pending"; offer: OwnershipOffer }>(
        `/workspaces/${encodeURIComponent(slug)}/transfer-ownership`,
        {
          method: "POST",
          body: { memberId },
        },
      ),
    pendingTransfer: (slug: string) =>
      unwrap<OwnershipOffer | null>(`/workspaces/${encodeURIComponent(slug)}/transfer-ownership`, { cache: "no-store" }),
    acceptTransfer: (slug: string, offerId: string) =>
      unwrap<{ transferred: true }>(`/workspaces/${encodeURIComponent(slug)}/transfer-ownership/${offerId}/accept`, { method: "POST" }),
    declineTransfer: (slug: string, offerId: string) =>
      unwrap<{ declined: true }>(`/workspaces/${encodeURIComponent(slug)}/transfer-ownership/${offerId}/decline`, { method: "POST" }),
    cancelTransfer: (slug: string, offerId: string) =>
      unwrap<{ cancelled: true }>(`/workspaces/${encodeURIComponent(slug)}/transfer-ownership/${offerId}/cancel`, { method: "POST" }),
    updateRolePermissions: (
      slug: string,
      role: Exclude<WorkspaceRole, "owner">,
      permissions: Partial<Record<WorkspacePermission, boolean>>,
    ) =>
      unwrap<WorkspaceDetail>(
        `/workspaces/${encodeURIComponent(slug)}/permissions/roles/${role}`,
        {
          method: "PUT",
          body: { permissions },
        },
      ),
  },

  /**
   * Lecter trong nhóm học — ai-service, KHÔNG qua Nest.
   *
   * Lượt chat KHÔNG đi qua đây: nó là SSE và đi qua `/api/copilotkit/w/<slug>` để tầng Node
   * gắn token hộ phiên đăng nhập bằng mật khẩu. Ba lời gọi dưới đây là REST thường nên dùng
   * chung đường `request()` như mọi thứ khác — nhánh `direct`/`viaBff` tự lo hai loại phiên.
   */
  codey: {
    /** Mọi hội thoại Codey của người dùng, mọi bài — mỗi dòng mang tên bài của nó. */
    sessions: () =>
      unwrap<{ items: CodeySessionSummary[] }>("/ai/codey/sessions", {
        cache: "no-store",
      }),
    session: (threadId: string) =>
      unwrap<{ messages: Message[] }>(
        `/ai/codey/sessions/${encodeURIComponent(threadId)}`,
        { cache: "no-store" },
      ),
    removeSession: (threadId: string) =>
      unwrap<void>(`/ai/codey/sessions/${encodeURIComponent(threadId)}`, {
        method: "DELETE",
      }),
  },

  /**
   * Trợ lý AI tài liệu nhóm — ai-service, KHÔNG qua Nest. Cùng cách với `lecter` bên dưới: lượt
   * chat là SSE qua `/api/copilotkit/t/<slug>`, còn lịch sử là REST thường.
   */
  tutor: {
    /** Lượt hỏi hôm nay của chính người dùng (hạn mức ngày, làm mới 00:00 UTC). */
    usage: () => unwrap<TutorUsage>("/ai/tutor/usage", { cache: "no-store" }),
    sessions: (slug: string) =>
      unwrap<{ items: TutorSessionSummary[] }>(
        `/ai/tutor/workspace/${encodeURIComponent(slug)}/sessions`,
        { cache: "no-store" },
      ),
    session: (slug: string, threadId: string) =>
      unwrap<{
        messages: Message[];
        grounding?: Record<string, TutorTurn>;
        documents?: TutorDocument[];
      }>(
        `/ai/tutor/workspace/${encodeURIComponent(slug)}/sessions/${encodeURIComponent(threadId)}`,
        { cache: "no-store" },
      ),
    removeSession: (slug: string, threadId: string) =>
      unwrap<void>(
        `/ai/tutor/workspace/${encodeURIComponent(slug)}/sessions/${encodeURIComponent(threadId)}`,
        { method: "DELETE" },
      ),
  },

  lecter: {
    sessions: (slug: string) =>
      unwrap<{ items: LecterSessionSummary[] }>(
        `/ai/lecter/workspace/${encodeURIComponent(slug)}/sessions`,
        { cache: "no-store" },
      ),
    removeSession: (slug: string, threadId: string) =>
      unwrap<void>(
        `/ai/lecter/workspace/${encodeURIComponent(slug)}/sessions/${encodeURIComponent(threadId)}`,
        { method: "DELETE" },
      ),
    /**
     * Chạy CHÍNH lời giải nằm trong `content` qua bộ chấm, ngay trước khi người soạn bấm áp
     * vào form. `validate_exercise_content` của agent chỉ thấy `referenceSolution` là một
     * chuỗi không rỗng, còn `run_solution` thì chạy đoạn code agent tự chọn — hai thứ đó đã
     * từng khác nhau.
     */
    checkExerciseContent: (content: Record<string, unknown>) =>
      unwrap<LecterContentCheck>("/ai/lecter/check/exercise-content", {
        method: "POST",
        body: { content },
      }),
  },

  /**
   * Gợi ý test case — ai-service, KHÔNG qua Nest.
   *
   * Cùng lý do `judge.run` gọi thẳng judge: người soạn đã được xác thực, kết quả không đụng
   * vào dữ liệu nào, và thêm một vòng qua backend chỉ để chuyển tiếp một lời gọi thì không
   * mua thêm gì. ai-service tự kiểm JWT Keycloak trên `/api/v1/ai/*`.
   */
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
   * judge-service chấm đồng bộ trong sandbox Docker. Đây là đường chạy thử: không tạo bài
   * nộp, không ghi lịch sử. Bài nộp thật sẽ đi qua submission-service và Kafka khi service
   * đó được viết.
   */
  judge: {
    run: (
      body: Omit<JudgeRunPayload, "spec"> & {
        spec?:
          | JudgeRunPayload["spec"]
          | {
              functionName: string;
              parameters: { name: string; type: Record<string, unknown> }[];
              returnType: Record<string, unknown>;
            };
        context?: { courseId: string; lessonId: string; exerciseId: string };
      },
    ) =>
      unwrap<JudgeRunResult>("/judge/run", {
        method: "POST",
        body: body as unknown as Record<string, unknown>,
      }),
    starter: (body: { languages: string[]; spec: JudgeSpecPayload }) =>
      unwrap<{
        starters: Record<string, string>;
        unsupported: Record<string, string>;
      }>("/judge/starter", { method: "POST", body }),
  },

  submissions: {
    create: (body: {
      exerciseId: string;
      assignmentId?: string;
      language: string;
      sourceCode: string;
      courseId?: string;
      lessonId?: string;
      /** Một khoá cho mỗi lượt bấm Nộp: gửi lại cùng khoá thì backend trả bài đã có, không tính lượt mới. */
      idempotencyKey?: string;
    }) =>
      unwrap<
        JudgeRunResult & {
          id: string;
          exerciseId: string;
          assignmentId: string | null;
          attemptNumber: number;
          submittedAt: string;
          /** XP cộng ở lượt này: chỉ lần đạt đầu tiên mới > 0. Vắng ở lượt gửi lại cùng khoá. */
          xpAwarded?: number;
        }
      >("/submissions", { method: "POST", body }),
    mine: (
      params: { exerciseId?: string; page?: number; limit?: number } = {},
    ) => {
      const search = new URLSearchParams();
      if (params.exerciseId) search.set("exerciseId", params.exerciseId);
      if (params.page) search.set("page", String(params.page));
      if (params.limit) search.set("limit", String(params.limit));
      return unwrap<{
        items: Array<{
          id: string;
          exerciseId: string;
          assignmentId: string | null;
          language: string;
          verdict: string;
          score: number | null;
          passedTests: number | null;
          totalTests: number | null;
          runtimeMs: number | null;
          memoryKb: number | null;
          attemptNumber: number;
          isLate: boolean;
          submittedAt: string;
        }>;
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      }>(`/submissions/mine${search.size ? `?${search}` : ""}`);
    },
  },
};
