import type { createApiClient } from "@codementor/api-client";
import type { ApiResponse } from "@codementor/types";
import type { CertificateDesign, CertificateRawData, CompletionsPage, CompletionsQuery, LearningReportData, UiNotification } from "@codementor/ui";
import { KINDS } from "@/features/moderation/types";
import type {
  ContentKind,
  ModerationDecision,
  QueueItem,
} from "@/features/moderation/types";

/**
 * Hàng chờ duyệt. Bốn loại nội dung, bốn service, bốn đường dẫn — không có endpoint gộp
 * ở backend, vì một endpoint như thế buộc một service đọc bảng của service khác. Bảng
 * đường dẫn nằm ở `features/moderation/types.ts`, cạnh chỗ hiển thị chúng.
 */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Hàm gọi do `useAdminApi()` trả về. Mọi lời gọi đi qua `/api/backend`, nơi BFF gắn
 * access token phía server — trình duyệt không bao giờ cầm nó.
 *
 * Lấy kiểu từ chính `createApiClient` thay vì tự khai lại: khai lại thì hai bên trôi
 * khỏi nhau mà không ai báo.
 */
type Request = ReturnType<typeof createApiClient>;

async function unwrap<T>(
  request: Request,
  path: string,
  options?: Parameters<Request>[1],
) {
  const response = await request<ApiResponse<T> | undefined>(path, options);
  // 204 No Content — mọi lệnh DELETE trả về thế này. Không có thân thì không có `data` để
  // bóc, và đọc `.data` của `undefined` là chỗ "can't access property data" nổ ra ngay khi
  // xoá thành công: bản ghi đã mất rồi mà màn hình vẫn báo lỗi.
  return response?.data as T;
}

/**
 * Gửi kèm `updatedAt` của bản admin đang xem cho ba quyết định duyệt: giảng viên rút về,
 * sửa, gửi lại trong lúc admin đang mở thì backend trả 409 thay vì duyệt bản chưa xem (C-02).
 * Không gửi cho archive/restore/revert: ghi danh và nộp bài cũng chạm `updated_at` của nội
 * dung đang công khai, nên sẽ ra 409 oan.
 */
function versionGuard(decision: ModerationDecision, seenUpdatedAt?: string) {
  const review = decision === "approve" || decision === "reject";
  return review && seenUpdatedAt ? { expectedUpdatedAt: seenUpdatedAt } : {};
}

/** Thanh bên và trang duyệt cùng đọc một hàng chờ ngay lúc mở trang: dùng chung request đang chạy. */
const pendingQueues = new Map<string, Promise<Page<QueueItem>>>();

export const moderationApi = {
  /**
   * `status` bỏ trống = đang chờ duyệt, hành vi cũ. Truyền vào để xem lại những gì ĐÃ
   * quyết — bốn service đều nhận `?status=` ở đúng đường dẫn này.
   */
  queue: (request: Request, kind: ContentKind, status?: string): Promise<Page<QueueItem>> => {
    const key = `${kind}:${status ?? ""}`;
    const running = pendingQueues.get(key);
    if (running) return running;
    const started = moderationApi.readQueue(request, kind, status).finally(() => {
      if (pendingQueues.get(key) === started) pendingQueues.delete(key);
    });
    pendingQueues.set(key, started);
    return started;
  },
  readQueue: async (request: Request, kind: ContentKind, status?: string): Promise<Page<QueueItem>> => {
    // Đọc hết các trang: trước đây chỉ lấy 50 mục đầu và bỏ qua `nextCursor`, nên khay
    // "Xin gỡ" có thể sót yêu cầu nằm ở trang sau (C-05).
    // ponytail: tối đa 20 trang × 50 = 1000 mục mỗi loại; vượt thì cần phân trang thật trên màn.
    const items: QueueItem[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 20; page++) {
      const result: Page<QueueItem> = await unwrap<Page<QueueItem>>(
        request,
        `${KINDS[kind].queuePath}?limit=50${status ? `&status=${status}` : ""}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      items.push(...result.items);
      cursor = result.nextCursor;
      if (!cursor) break;
    }
    return { items, nextCursor: cursor };
  },
  /** Bản đầy đủ, để xem trước trước khi quyết. */
  detail: <T>(request: Request, kind: ContentKind, id: string) =>
    unwrap<T>(request, KINDS[kind].detailPath(id)),
  /** Khóa học như học viên đang thấy (không `?revision=1`). */
  live: <T>(request: Request, courseId: string) => unwrap<T>(request, `/courses/${courseId}`),
  decide: (
    request: Request,
    kind: ContentKind,
    id: string,
    decision: ModerationDecision,
    reason?: string,
    seenUpdatedAt?: string,
    /** Chỉ khoá học, khi gỡ/hoàn tác: gỡ luôn bài code chỉ khoá này dùng. */
    withExercises = false,
  ) =>
    unwrap<QueueItem>(request, KINDS[kind].moderatePath(id), {
      method: "POST",
      body: {
        decision,
        ...(reason ? { reason } : {}),
        ...versionGuard(decision, seenUpdatedAt),
        ...(withExercises ? { withExercises } : {}),
      },
      // Request bắt đầu trước quyết định này mang dữ liệu cũ: đừng để lượt tải lại dùng chung nó.
    }).finally(() => pendingQueues.clear()),
  /** Từ chối yêu cầu xin gỡ của tác giả — nội dung vẫn giữ nguyên `published`. */
  denyRemoval: (request: Request, kind: ContentKind, id: string) =>
    unwrap<QueueItem>(request, KINDS[kind].denyRemovalPath(id), {
      method: "POST",
    }).finally(() => pendingQueues.clear()),
  /**
   * Thân bài lý thuyết của một bài học, để xem trước bên trong hàng chờ duyệt khoá học.
   *
   * Cùng endpoint mà studio giảng viên dùng (`GET /courses/:id/lessons/:lessonId/content`)
   * — nó không giới hạn `@Roles`, quyền đọc nằm ở use case (`get()` cho phép admin đọc
   * mọi khoá học bất kể trạng thái), nên không cần đường riêng cho admin.
   */
  lessonContent: (request: Request, courseId: string, lessonId: string) =>
    unwrap<{
      summary?: string;
      objectives?: string[];
      contentHtml?: string;
      exerciseBrief?: string[];
      media?: { url: string; durationSeconds?: number; captionsUrl?: string };
    } | null>(request, `/courses/${courseId}/lessons/${lessonId}/content?revision=1`),

  /**
   * Lịch sử kiểm duyệt của MỘT nội dung: ai đã quyết gì, lúc nào, vì sao.
   *
   * Cùng bảng `audit_logs` mà drawer tài khoản đọc — `ModerationAuditConsumer` bên
   * core-service ghi một dòng cho mỗi quyết định, kể cả những lần hoàn tác. Nhờ vậy
   * "admin lỡ bấm rồi sửa lại" vẫn để lại dấu vết thay vì biến mất cùng trạng thái cũ.
   */
  history: (request: Request, kind: Exclude<ContentKind, "pricing">, id: string) =>
    unwrap<AuditLogEntry[]>(
      request,
      `/audit-logs${search({ targetType: AUDIT_TARGET_TYPE[kind], targetId: id, limit: 20 })}`,
    ),
};

export type ReportStatus = "PENDING" | "RESOLVED" | "REJECTED";
export type ReportTargetType =
  "DOCUMENT" | "POST" | "COURSE" | "ROADMAP" | "EXERCISE" | "WORKSPACE";
export type ReportCategory =
  "SPAM" | "MISLEADING" | "INAPPROPRIATE" | "COPYRIGHT" | "OTHER";

export interface AdminContentReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetRef: string | null;
  category: ReportCategory;
  note: string | null;
  status: ReportStatus;
  reporterName: string;
  reporterEmail: string;
  resolutionNote: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Nội dung bị báo cáo, đọc từ bảng của từng loại; `null` khi nội dung đã bị xoá. */
  targetTitle: string | null;
  targetSlug: string | null;
  targetStatus: string | null;
  /** Tên nhóm chứa tài liệu (chỉ với DOCUMENT). */
  targetParentName: string | null;
  ownerId: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerRole: string | null;
  ownerStatus: string | null;
  /** Tổng số báo cáo cho cùng nội dung, kể cả báo cáo này. */
  sameTargetCount: number;
}

export type ReportActionKind = "STATUS_CHANGED" | "USER_SUSPENDED" | "ROLLED_BACK";

export interface ReportAction {
  id: string;
  action: ReportActionKind;
  actorEmail: string;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus | null;
  note: string;
  sanctionedUserId: string | null;
  sanctionedUserName: string | null;
  revertsActionId: string | null;
  revertedAt: string | null;
  /** Hạn khoá với USER_SUSPENDED; `null` là khoá không thời hạn. */
  suspendedUntil: string | null;
  createdAt: string;
  /** Lý do không hoàn tác được, do server tính; `null` là hoàn tác được. */
  rollbackBlocker: string | null;
}

export interface AdminReportDetail extends AdminContentReport {
  submittedAt: string;
  actions: ReportAction[];
}

export const reportsApi = {
  list: (
    request: Request,
    params: {
      q?: string;
      status?: ReportStatus;
      targetType?: ReportTargetType;
      category?: ReportCategory;
      page?: number;
      limit?: number;
    },
  ) =>
    unwrap<{
      items: AdminContentReport[];
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    }>(request, `/reports${search(params)}`),
  detail: (request: Request, id: string) => unwrap<AdminReportDetail>(request, `/reports/${id}`),
  /** RESOLVED cũng khoá tác giả nếu khoá được; `days` null = không thời hạn. */
  changeStatus: (
    request: Request,
    id: string,
    status: ReportStatus,
    resolutionNote: string,
    days: number | null = null,
  ) =>
    unwrap<AdminReportDetail>(request, `/reports/${id}`, {
      method: "PATCH",
      body: { status, resolutionNote, days },
    }),
  /** `days` null = khoá không thời hạn (tới khi có người mở). */
  suspendOwner: (request: Request, id: string, note: string, days: number | null) =>
    unwrap<AdminReportDetail>(request, `/reports/${id}/sanctions`, { method: "POST", body: { note, days } }),
  rollback: (request: Request, id: string, actionId: string, note: string) =>
    unwrap<AdminReportDetail>(request, `/reports/${id}/actions/${actionId}/rollback`, {
      method: "POST",
      body: { note },
    }),
};

/** Khớp `TARGET_TYPE` ở `moderation-audit.consumer.ts` — lệch nhau là lịch sử ra rỗng. */
const AUDIT_TARGET_TYPE: Record<Exclude<ContentKind, "pricing">, string> = {
  articles: "article",
  courses: "course",
  roadmaps: "roadmap",
  exercises: "exercise",
};

/* ------------------------------------------------------------------- Users */

export interface AdminUser {
  id: string;
  /** `sub` của Keycloak. Null nghĩa là hàng này chưa gắn với tài khoản Keycloak nào. */
  externalId: string | null;
  email: string;
  handle: string | null;
  displayName: string;
  avatarUrl: string | null;
  role: string;
  status: string;
  lastActiveAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UsersQuery extends Record<
  string,
  string | number | undefined
> {
  q?: string;
  role?: string;
  status?: string;
  limit?: number;
  cursor?: string;
}

function search(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const encoded = query.toString();
  return encoded ? `?${encoded}` : "";
}

/** Bộ đếm dẫn xuất từ bài nộp. `null` khi tài khoản chưa giải bài nào. */
export interface AdminUserStats {
  xp: number;
  solvedCount: number;
  currentStreakDays: number;
  longestStreakDays: number;
  lastSolvedOn: string | null;
}

/** Khảo sát định hướng, làm một lần lúc mới vào. */
export interface AdminUserPreferences {
  learningGoal: string | null;
  careerGoal: string | null;
  currentLevel: string | null;
  weeklyStudyHours: number | null;
  interestedFields: string[];
  completedAt: string | null;
}

export interface AdminUserDetail extends AdminUser {
  bio: string | null;
  websiteUrl: string | null;
  githubHandle: string | null;
  locale: string;
  timezone: string;
  emailVerifiedAt: string | null;
  stats: AdminUserStats | null;
  preferences: AdminUserPreferences | null;
}

/** Một việc người học đã làm. Xem `UserActivityUseCases` bên learning-service. */
export interface ActivityEntry {
  kind:
    | "roadmap_enrolled"
    | "course_enrolled"
    | "course_completed"
    | "lesson_completed"
    | "exercise_solved"
    | "course_purchased"
    | "group_activity"
    | "report_submitted"
    | "article_written";
  title: string;
  detail: string | null;
  occurredAt: string;
}

/** Một dòng nhật ký kiểm toán. Chỉ ghi thêm, không bao giờ sửa. */
export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

/** Một lần đăng nhập, đăng xuất hoặc đăng nhập hỏng, từ Keycloak. */
export interface LoginEvent {
  type: string;
  occurredAt: string;
  ipAddress: string | null;
  clientId: string | null;
  error: string | null;
}

/**
 * Vai trò như KEYCLOAK gọi. Khác với `role` trong danh sách (`learner`/`lecturer`/`admin`),
 * là giá trị enum trong Postgres.
 *
 * Hai bộ từ vựng cho cùng một khái niệm, và không bộ nào sai: Keycloak sở hữu việc gán
 * vai trò, Postgres sở hữu hồ sơ. Gửi nhầm chỉ nhận 400, nhưng đọc code mà không biết có
 * hai bộ thì rất dễ gửi nhầm — nên tên kiểu nói thẳng ra.
 */
export type KeycloakRole = "STUDENT" | "LECTURER" | "ADMIN";

/** Đổi vai trò của một hàng trong danh sách sang từ vựng Keycloak. */
export const KEYCLOAK_ROLE_OF: Record<string, KeycloakRole> = {
  learner: "STUDENT",
  lecturer: "LECTURER",
  admin: "ADMIN",
};

/** Tài khoản như Keycloak trả về sau khi tạo hoặc sửa. */
export interface ManagedUser {
  id: string;
  email: string;
  displayName: string;
  enabled: boolean;
  roles: KeycloakRole[];
}

/** Đếm trên bảng `users`, không tính tài khoản đã xoá. */
export interface AdminUserSummary {
  total: number;
  byRole: Record<string, number>;
  byStatus: Record<string, number>;
  newLast30Days: number;
}

export const usersApi = {
  list: (request: Request, query: UsersQuery = {}) =>
    unwrap<Page<AdminUser>>(request, `/users${search(query)}`),
  summary: (request: Request) => unwrap<AdminUserSummary>(request, "/users/summary"),
  growth: (request: Request) =>
    unwrap<{ month: string; newUsers: number; total: number }[]>(
      request,
      "/users/growth",
    ),
  detail: (request: Request, id: string) =>
    unwrap<AdminUserDetail>(request, `/users/${id}`),

  // Ba đường dưới đây đều nhận `users.id`, không phải id Keycloak — kể cả lịch sử đăng
  // nhập, dù dữ liệu gốc nằm ở Keycloak. Một hệ định danh duy nhất ở mặt API; backend tự
  // tra `external_id`. Hai bên đều là uuid nên gửi nhầm sẽ không báo lỗi, chỉ ra rỗng.
  loginHistory: (request: Request, id: string) =>
    unwrap<LoginEvent[]>(request, `/users/${id}/login-history`),
  auditTrail: (request: Request, id: string) =>
    unwrap<AuditLogEntry[]>(
      request,
      `/audit-logs${search({ targetType: "user", targetId: id })}`,
    ),
  /** Nhật ký kiểm toán gần đây, mọi đối tượng — cho bảng "Hoạt động gần đây". */
  recentAudit: (request: Request, limit = 8) =>
    unwrap<AuditLogEntry[]>(request, `/audit-logs${search({ limit })}`),
  activity: (request: Request, id: string) =>
    unwrap<ActivityEntry[]>(request, `/activity/users/${id}`),

  // ------------------------------------------------------------------ ghi
  //
  // CHÚ Ý: ba hàm dưới đây nhận `externalId` (id Keycloak), KHÁC với các hàm đọc ở trên
  // vốn nhận `users.id`. Không gộp được: chúng thao tác thẳng trên Keycloak, nơi không
  // biết gì về `users.id`. Tên tham số nói rõ để không phải nhớ.
  //
  // Không có hàm xoá, và đó là chủ ý — xem `0002_identity.sql`: tài khoản ngừng dùng đặt
  // `status = 'deleted'`, không xoá vật lý, để bài viết và bài nộp họ từng tạo vẫn còn
  // tác giả hợp lệ. "Xoá" ở giao diện quản trị nghĩa là tạm khoá.
  create: (
    request: Request,
    body: {
      email: string;
      displayName: string;
      role: KeycloakRole;
      password: string;
    },
  ) => unwrap<ManagedUser>(request, "/users", { method: "POST", body }),

  /** `reason` bắt buộc: ghi vào nhật ký kiểm toán. */
  setRole: (request: Request, externalId: string, role: KeycloakRole, reason: string) =>
    unwrap<ManagedUser>(request, `/users/${externalId}/role`, {
      method: "PATCH",
      body: { role, reason },
    }),

  setStatus: (
    request: Request,
    externalId: string,
    status: "ACTIVE" | "SUSPENDED",
    reason: string,
  ) =>
    unwrap<ManagedUser>(request, `/users/${externalId}/status`, {
      method: "PATCH",
      body: { status, reason },
    }),
};

/* ----------------------------------------------------- Course/Roadmap/Exercise */

/** Lọc dùng chung cho ba trang quản lý — cùng hình dạng query mà `/admin` của mỗi
 * service chấp nhận (xem `ListCoursesQueryDto` và tương đương ở roadmap/exercise). */
export interface AdminContentQuery extends Record<
  string,
  string | number | undefined
> {
  q?: string;
  status?: string;
  authorId?: string;
  updatedFrom?: string;
  updatedTo?: string;
  limit?: number;
  cursor?: string;
}

export interface AdminCourseListItem {
  id: string;
  slug: string;
  title: string;
    coverImageUrl: string | null;
  level: string;
  status: string;
  durationHours: number | null;
  totalChapters: number;
  totalLessons: number;
  createdBy: string | null;
  authorName: string | null;
  /** Tác giả đang xin gỡ nội dung này và chờ admin quyết — xem `QueueItem.removalRequested`. */
  removalRequested: boolean;
  updatedAt: string;
}

/** `GET /courses/admin/summary` — xem `CourseAdminSummary` ở learning-service. */
export interface AdminCourseSummary {
  byStatus: Record<string, number>;
  removalRequested: number;
  enrollments: number;
  avgRating: number | null;
}

export const coursesApi = {
  summary: (request: Request) =>
    unwrap<AdminCourseSummary>(request, "/courses/admin/summary"),
  list: (
    request: Request,
    query: AdminContentQuery & { level?: string } = {},
  ) =>
    unwrap<Page<AdminCourseListItem>>(
      request,
      `/courses/admin${search(query)}`,
    ),
  update: (
    request: Request,
    id: string,
    body: { title?: string; description?: string | null; level?: string },
  ) => unwrap<unknown>(request, `/courses/${id}`, { method: "PATCH", body }),
  remove: (request: Request, id: string) =>
    unwrap<void>(request, `/courses/${id}`, { method: "DELETE" }),
  references: (request: Request, id: string) =>
    unwrap<{
      roadmaps: { id: string; title: string; slug: string }[];
      blockers: { kind: string; label: string; count: number }[];
      exercises: { id: string; title: string }[];
    }>(request, `/courses/${id}/references`),
};

export interface AdminRoadmapListItem {
  id: string;
  slug: string;
  title: string;
    coverImageUrl: string | null;
  field: string;
  level: string;
  status: string;
  estimatedHours: number | null;
  courseCount: number;
  createdBy: string | null;
  authorName: string | null;
  /** Tác giả đang xin gỡ nội dung này và chờ admin quyết — xem `QueueItem.removalRequested`. */
  removalRequested: boolean;
  updatedAt: string;
}

/** `GET /roadmaps/admin/summary` — xem `RoadmapAdminSummary` ở learning-service. */
export interface AdminRoadmapSummary {
  byStatus: Record<string, number>;
  removalRequested: number;
  enrollments: number;
}

export const roadmapsApi = {
  summary: (request: Request) =>
    unwrap<AdminRoadmapSummary>(request, "/roadmaps/admin/summary"),
  list: (
    request: Request,
    query: AdminContentQuery & { field?: string; level?: string } = {},
  ) =>
    unwrap<Page<AdminRoadmapListItem>>(
      request,
      `/roadmaps/admin${search(query)}`,
    ),
  update: (
    request: Request,
    id: string,
    body: {
      title?: string;
      description?: string | null;
      field?: string;
      level?: string;
    },
  ) => unwrap<unknown>(request, `/roadmaps/${id}`, { method: "PATCH", body }),
  remove: (request: Request, id: string) =>
    unwrap<void>(request, `/roadmaps/${id}`, { method: "DELETE" }),
};

export interface AdminExerciseListItem {
  id: string;
  slug: string;
  title: string;
  kind: string;
  difficulty: string;
  status: string;
  visibility: string;
  authorId: string | null;
  authorName: string | null;
  /** XP thưởng — của bản sửa nếu đang có bản sửa chờ duyệt. */
  xpReward: number;
  /** Tác giả đang xin gỡ nội dung này và chờ admin quyết — xem `QueueItem.removalRequested`. */
  removalRequested: boolean;
  forkedFromId: string | null;
  updatedAt: string;
}

/** `GET /exercises/admin/summary`. `byDifficulty` chỉ đếm bài đang công khai. */
export interface AdminExerciseSummary {
  byStatus: Record<string, number>;
  byDifficulty: Record<string, number>;
  removalRequested: number;
}

export const exercisesApi = {
  summary: (request: Request) =>
    unwrap<AdminExerciseSummary>(request, "/exercises/admin/summary"),
  list: (
    request: Request,
    query: AdminContentQuery & { kind?: string; difficulty?: string } = {},
  ) =>
    unwrap<Page<AdminExerciseListItem>>(
      request,
      `/exercises/admin${search(query)}`,
    ),
  update: (
    request: Request,
    id: string,
    body: { title?: string; summary?: string | null; difficulty?: string },
  ) => unwrap<unknown>(request, `/exercises/${id}`, { method: "PATCH", body }),
  remove: (request: Request, id: string) =>
    unwrap<void>(request, `/exercises/${id}`, { method: "DELETE" }),
  /** Bản học viên đang làm — không kèm `?revision=1`, để so với bản sửa chờ duyệt. */
  live: <T>(request: Request, id: string) => unwrap<T>(request, `/exercises/${id}`),
};

/* ---------------------------------------------------------------- Articles */

export interface AdminArticle {
  rejectionReason: string | null;
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  status: string;
  readMinutes: number | null;
  authorId: string | null;
  authorName: string | null;
  /** Tác giả đang xin gỡ nội dung này và chờ admin quyết — xem `QueueItem.removalRequested`. */
  removalRequested: boolean;
  tagName: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleDetail extends AdminArticle {
  takeaway: string | null;
  rejectionReason: string | null;
  tagId: string | null;
  contentHtml: string;
}

export const articlesApi = {
  list: (
    request: Request,
    query: {
      q?: string;
      status?: string;
      limit?: number;
      cursor?: string;
    } = {},
  ) => unwrap<Page<AdminArticle>>(request, `/articles/manage${search(query)}`),
  detail: (request: Request, id: string) =>
    unwrap<ArticleDetail>(request, `/articles/manage/${id}`),
  summary: (request: Request) =>
    unwrap<Record<string, number>>(request, "/articles/manage/summary"),
  create: (request: Request, body: { title: string; slug?: string }) =>
    unwrap<ArticleDetail>(request, "/articles", { method: "POST", body }),
  update: (
    request: Request,
    id: string,
    body: {
      title?: string;
      slug?: string;
      excerpt?: string;
      takeaway?: string;
      readMinutes?: number;
      tagId?: string;
    },
  ) =>
    unwrap<ArticleDetail>(request, `/articles/${id}`, {
      method: "PATCH",
      body,
    }),
  saveContent: (request: Request, id: string, contentHtml: string) =>
    unwrap<ArticleDetail>(request, `/articles/${id}/content`, {
      method: "PUT",
      body: { contentHtml },
    }),
  /** Bốn nhánh giống hệt kiểm duyệt khoá học/lộ trình/bài code. */
  moderate: (
    request: Request,
    id: string,
    decision: ModerationDecision,
    reason?: string,
    seenUpdatedAt?: string,
  ) =>
    unwrap<ArticleDetail>(request, `/articles/${id}/moderate`, {
      method: "POST",
      body: { decision, ...(reason ? { reason } : {}), ...versionGuard(decision, seenUpdatedAt) },
    }),
  remove: (request: Request, id: string) =>
    unwrap<void>(request, `/articles/${id}`, { method: "DELETE" }),
};

/** Chủ đề dùng chung cho bài viết và bài tập, do core-service sở hữu. */
export interface Tag {
  id: string;
  slug: string;
  name: string;
}

/**
 * Không nhầm với `GET /articles/tags` bên learning-service: đường đó chỉ trả chủ đề đã có
 * bài công khai, nên bài đầu tiên của một chủ đề mới sẽ không bao giờ gắn được chủ đề đó.
 */
export const tagsApi = {
  list: (request: Request) => unwrap<Tag[]>(request, "/tags"),
};

/* ----------------------------------------------------------- Thông báo */

/**
 * Cùng API mà hai ứng dụng kia đọc. notification-service lọc theo đối tượng nhận lấy từ
 * token, nên quản trị viên thấy thông báo gửi cho vai trò `admin` và thông báo chung —
 * không phải hộp thư của tất cả mọi người.
 */
/**
 * Những loại thông báo có nghĩa với quản trị viên: nội dung đang chờ họ duyệt, và thông
 * báo hệ thống. KHÔNG bao gồm "khoá học/bài viết mới ra mắt" — những sự kiện đó gửi
 * `audienceType: ALL` cho mọi người đã đăng nhập, kể cả admin, nhưng chúng dành cho người
 * học chứ không phải cho người vận hành nền tảng.
 */
const NOTIFICATION_TYPES = [
  "CONTENT_REVIEW_REQUESTED",
  // Tác giả xin gỡ một nội dung đang công khai — cũng là việc chờ quản trị viên quyết,
  // và nó KHÔNG rơi vào hàng chờ duyệt (nội dung vẫn `published`), nên thiếu dòng này thì
  // yêu cầu xin gỡ không xuất hiện ở bất kỳ đâu trong giao diện quản trị.
  "CONTENT_REMOVAL_REQUESTED",
  "ADMIN_ANNOUNCEMENT",
  // Payments and promotions that need an administrator: promotion requests, Workspace orders
  // paid or waiting for review. Addressed to each admin by id, so nobody else sees them.
  "COMMERCE_UPDATED",
];

export const notificationsApi = {
  list: (request: Request, params: { limit: number; before?: string }) =>
    unwrap<{ items: UiNotification[]; nextCursor: string | null }>(
      request,
      `/notifications${search({
        limit: params.limit,
        before: params.before,
        types: NOTIFICATION_TYPES.join(","),
      })}`,
    ),
  unreadCount: (request: Request) =>
    unwrap<{ count: number }>(
      request,
      `/notifications/unread-count${search({ types: NOTIFICATION_TYPES.join(",") })}`,
    ),
  // keepalive: clicking a notification navigates at once, and the browser would cancel a plain request.
  markRead: (request: Request, id: string) =>
    unwrap<void>(request, `/notifications/${id}/read`, { method: "PATCH", keepalive: true }),
  markAllRead: (request: Request) =>
    unwrap<{ marked: number }>(
      request,
      `/notifications/read-all${search({ types: NOTIFICATION_TYPES.join(",") })}`,
      { method: "PATCH", keepalive: true },
    ),
};

export interface AdminWorkspaceUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  email?: string;
  handle?: string;
}

export interface AdminWorkspace {
  id: string;
  slug: string;
  name: string;
  topic: string | null;
  status: "active" | "archived";
  privacy: "public" | "private";
  joinPolicy: "open" | "approval" | "invite_only";
  memberCount: number;
  avatarUrl: string | null;
  owner: AdminWorkspaceUser;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string | null;
}

export interface AdminWorkspaceMember {
  id: string;
  user: AdminWorkspaceUser;
  role: "owner" | "deputy" | "member";
  joinedAt: string;
}

export interface AdminWorkspaceDetail extends AdminWorkspace {
  description: string | null;
  inviteCode: string;
  members: { items: AdminWorkspaceMember[]; total: number };
}

export interface AdminWorkspaceSummary {
  total: number;
  active: number;
  archived: number;
  /** Người dùng khác nhau đang ở ít nhất một nhóm còn hoạt động. */
  members: number;
  pendingDocuments: number;
  public: number;
  private: number;
}

/** Đường quản trị của workspace-service — xem `AdminWorkspaceController`. */
export const workspacesApi = {
  list: (
    request: Request,
    query: { q?: string; status?: string; privacy?: string; page?: number; limit?: number } = {},
  ) =>
    unwrap<{ items: AdminWorkspace[]; total: number }>(
      request,
      `/workspaces/manage${search(query)}`,
    ),
  summary: (request: Request) =>
    unwrap<AdminWorkspaceSummary>(request, "/workspaces/manage/summary"),
  detail: (request: Request, id: string) =>
    unwrap<AdminWorkspaceDetail>(request, `/workspaces/manage/${id}${search({ limit: 100 })}`),
  archive: (request: Request, id: string, reason: string) =>
    unwrap<unknown>(request, `/workspaces/manage/${id}/archive`, { method: "POST", body: { reason } }),
  restore: (request: Request, id: string) =>
    unwrap<unknown>(request, `/workspaces/manage/${id}/restore`, { method: "POST" }),
  removeMember: (request: Request, id: string, memberId: string, reason: string) =>
    unwrap<void>(request, `/workspaces/manage/${id}/members/${memberId}`, {
      method: "DELETE",
      body: { reason },
    }),
};

export interface AuditLogSummary {
  total: number;
  last24h: number;
  last7d: number;
  /** Số admin khác nhau đã thao tác trong 7 ngày. */
  actors7d: number;
}

export const auditLogsApi = {
  summary: (request: Request) => unwrap<AuditLogSummary>(request, "/audit-logs/summary"),
  list: (request: Request, query: { targetType?: string; targetId?: string; action?: string; limit?: number } = {}) =>
    unwrap<AuditLogEntry[]>(request, `/audit-logs${search(query)}`),
};

/* ----------------------------------------------------------------------- Code judge */

/** `GET /submissions/admin/stats` — chỉ bài NỘP; lượt "Chạy thử" không được lưu. */
export interface SubmissionStats {
  days: number;
  total: number;
  /** Đã chấm xong (khác `pending`) — mẫu số của tỉ lệ AC. */
  completed: number;
  accepted: number;
  byVerdict: Record<string, number>;
  byLanguage: { language: string; total: number; accepted: number; avgRuntimeMs: number | null }[];
  runtimeMs: { p50: number | null; p95: number | null };
  memoryKb: { p50: number | null; p95: number | null };
  /** `pending` quá 5 phút trên toàn bảng: judge đã lỗi, lượt đó không bao giờ tự xong. */
  stuckPending: number;
  daily: { date: string; total: number; accepted: number }[];
}

/** `GET /judge/admin/config` — cấu hình judge-service đang chạy, chỉ đọc. */
export interface JudgeConfig {
  engine: string;
  dockerExecutionConcurrency: number;
  maxSourceBytes: number;
  maxTestCases: number;
  maxTestCaseBytes: number;
  languages: { id: string; image: string; functionMode: boolean }[];
}

export const judgeApi = {
  stats: (request: Request, days: 7 | 30) =>
    unwrap<SubmissionStats>(request, `/submissions/admin/stats${search({ days })}`),
  config: (request: Request) => unwrap<JudgeConfig>(request, "/judge/admin/config"),
};

/* ---------------------------------------------------------------------- AI operations */

export type AiAgent =
  | "codey"
  | "lecter"
  | "lecter_workspace"
  | "tutor"
  | "rag"
  | "rag_index"
  | "suggest"
  | "dashboard";

/** `GET /ai/admin/stats` — đọc `ai_call_events` của ai-service (giữ 90 ngày). */
export interface AiStats {
  days: number;
  agents: {
    agent: AiAgent;
    /** Lời gọi model. Lần chặn hạn mức và run hỏng không tính ở đây. */
    calls: number;
    /** Lỗi của nhà cung cấp + run agent hỏng; KHÔNG gồm chặn hạn mức. */
    errors: number;
    limitHits: number;
    inputTokens: number;
    outputTokens: number;
    users: number;
    p50LatencyMs: number | null;
    p95LatencyMs: number | null;
    /** `null` với bề mặt không có hội thoại (index, gợi ý testcase, dashboard). */
    conversations: number | null;
  }[];
  daily: { date: string; tokens: number; calls: number; errors: number }[];
  recentErrors: { at: string; agent: AiAgent; model?: string | null; errorType?: string; errorMessage?: string }[];
  config: {
    configured: boolean;
    chatModel: string;
    smartModel: string;
    embeddingModel: string;
    codeyReasoningEffort: string;
    dailyLimits: Partial<Record<AiAgent, number>>;
  };
}

export const aiApi = {
  stats: (request: Request, days: 7 | 30) =>
    unwrap<AiStats>(request, `/ai/admin/stats${search({ days })}`),
  config: (request: Request) => unwrap<AiStats["config"]>(request, "/ai/admin/config"),
};

/* -------------------------------------------------------------------------- System */

export type ServiceState = "up" | "degraded" | "down";

/** `GET /system/activity` (core-service). */
export interface SystemActivity {
  services: {
    name: string;
    state: ServiceState;
    latencyMs: number;
    dependencies: Record<string, boolean>;
    error?: string;
  }[];
  /** Chỉ sự kiện CHƯA đẩy lên Kafka. */
  outbox: {
    pending: number;
    oldestPendingAt: string | null;
    byTopic: { topic: string; pending: number; oldestAt: string }[];
  };
  /** Consumer có xử lý sự kiện trong 7 ngày gần nhất. */
  consumers: { consumer: string; last24h: number; lastAt: string }[];
  email: {
    byStatus: { status: string; last24h: number; last7d: number }[];
    recentFailures: { template: string; error: string | null; at: string; attempts: number }[];
  };
  checkedAt: string;
}

/** `GET /system/settings` — cấu hình core-service đọc được, không kèm secret. */
export interface PlatformSettings {
  storage: {
    region: string | null;
    bucket: string | null;
    credentialsConfigured: boolean;
    maxUploadMb: { video: number; document: number; image: number };
  };
  email: {
    enabled: boolean;
    /** Thiếu ở backend cũ (khi đó luôn là SES). */
    provider?: "ses" | "smtp";
    /** Chỉ với SMTP: đã đủ host/user/mật khẩu chưa. Mật khẩu không bao giờ rời backend. */
    smtpConfigured?: boolean | null;
    fromEmail: string | null;
    fromName: string | null;
    reminderPollSeconds: number;
    learningInactivityDays: number;
  };
}

/** The signed-in administrator's own account. */
export const accountApi = {
  changePassword: (request: Request, body: { currentPassword: string; newPassword: string }) =>
    unwrap<{ signedOut: boolean }>(request, "/me/password", { method: "POST", body }),
};

export const systemApi = {
  activity: (request: Request) => unwrap<SystemActivity>(request, "/system/activity"),
  settings: (request: Request) => unwrap<PlatformSettings>(request, "/system/settings"),
};

/** Mẫu chứng chỉ (ADR 0005). Admin chỉ sửa mẫu mặc định của nền tảng (`isDefault`). */
export interface CertificateTemplate {
  id: string;
  name: string;
  subject: "course" | "roadmap" | null;
  design: CertificateDesign;
  isDefault: boolean;
  editable: boolean;
  updatedAt: string;
}

interface PresignedUpload {
  uploadUrl: string;
  headers: Record<string, string>;
  publicUrl: string;
}

export interface AdminCertificate {
  id: string;
  code: string;
  subject: "course" | "roadmap";
  subjectId: string;
  recipientName: string;
  email: string | null;
  data: CertificateRawData;
  design: CertificateDesign;
  issuedAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
}

/** Báo cáo học tập toàn nền tảng (ADR 0005). Chỉ admin. */
export const learningReportsApi = {
  get: (request: Request, days: 7 | 30) =>
    unwrap<LearningReportData>(request, `/learning-reports?days=${days}`),
};

export const certificatesApi = {
  issued: (request: Request, query: { q?: string; status?: "active" | "revoked"; subject?: "course" | "roadmap"; page: number; limit?: number }) =>
    unwrap<{ items: AdminCertificate[]; total: number }>(request, `/certificates/admin${search({ ...query, limit: query.limit ?? 20 })}`),
  revoke: (request: Request, id: string, reason: string) =>
    unwrap<void>(request, `/certificates/${id}/revoke`, { method: "POST", body: { reason } }),
  /** Learners who completed a course or roadmap, with their certificate if claimed. */
  completions: (request: Request, subject: "course" | "roadmap", id: string, query: CompletionsQuery) =>
    unwrap<CompletionsPage>(request, `/certificates/completions/${subject}/${id}${search({ ...query })}`),
  templates: (request: Request) => unwrap<CertificateTemplate[]>(request, "/certificate-templates"),
  updateTemplate: (request: Request, id: string, body: { name: string; subject: null; design: CertificateDesign }) =>
    unwrap<CertificateTemplate>(request, `/certificate-templates/${id}`, { method: "PATCH", body }),
  /** Presign → PUT thẳng lên kho đối tượng → URL công khai để lưu vào thiết kế. */
  uploadImage: async (request: Request, id: string, kind: "logo" | "signature", file: File) => {
    const signed = await unwrap<PresignedUpload>(request, `/certificate-templates/${id}/asset-upload-url`, {
      method: "POST",
      body: { kind, filename: file.name, contentType: file.type, sizeBytes: file.size },
    });
    const response = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
    if (!response.ok) throw new Error(`Tải ảnh thất bại (${response.status})`);
    return signed.publicUrl;
  },
};
