import type { DashboardData } from './dashboard-service';
import type { DashboardInsight } from './types';

export interface DashboardAction {
  id: string;
  kind: 'assignment' | 'course' | 'roadmap' | 'coach' | 'practice';
  title: string;
  href: string;
  label: string;
  reason: string;
  cta: string;
  progress?: number;
  status?: string;
  /** Set for group assignments; drives the deadline text and its colour. */
  dueAt?: string | null;
  overdue?: boolean;
  /** One short fact for a list row ("2/5 bài học", "Bước 2"); `reason` stays the full sentence. */
  meta?: string;
  paused?: boolean;
  /** The course's or roadmap's own cover image, when it has one. */
  cover?: string | null;
  /** A roadmap's field, to pick its default cover when it has none. */
  field?: string;
}

const DAY = 24 * 60 * 60 * 1000;

function assignmentAction(data: DashboardData, index = 0): DashboardAction | null {
  const assignment = data.assignments?.[index];
  if (!assignment) return null;
  const due = assignment.dueAt ? Date.parse(assignment.dueAt) : null;
  const overdue = due !== null && due < data.fetchedAt;
  return {
    id: assignment.id,
    kind: 'assignment',
    title: assignment.exerciseTitle,
    href: `/workspace/${assignment.workspaceSlug}?tab=exercises`,
    label: 'Bài tập nhóm',
    reason: overdue
      ? `${assignment.workspaceName} · Đã quá hạn, kiểm tra xem nhóm có nhận nộp muộn không.`
      : `${assignment.workspaceName} · ${assignment.dueAt ? 'Ưu tiên theo hạn nộp.' : 'Bài đang chờ bạn xử lý.'}`,
    cta: 'Mở bài tập',
    status: assignment.status === 'inprogress' ? 'Đang làm' : 'Chưa làm',
    dueAt: assignment.dueAt,
    overdue,
    meta: assignment.workspaceName,
  };
}

function learningActions(data: DashboardData): (DashboardAction & { date: string })[] {
  return [
    ...(data.learning?.courses ?? [])
      .filter((item) => item.status === 'active' || item.status === 'paused')
      .map((item) => ({
        id: item.id,
        kind: 'course' as const,
        title: item.title,
        href: `/courses/${item.courseId}`,
        label: item.progressPercent > 0 ? 'Khóa học đang học' : 'Khóa học mới ghi danh',
        reason: item.progressPercent > 0
          ? `Đã xong ${item.completedLessons}/${item.totalLessons} bài học. Tiếp tục từ tiến độ đã lưu.`
          : 'Bạn chưa học bài nào. Bắt đầu từ bài đầu tiên.',
        cta: item.progressPercent > 0 ? 'Tiếp tục học' : 'Bắt đầu học',
        progress: item.progressPercent,
        meta: `${item.completedLessons}/${item.totalLessons} bài học`,
        paused: item.status === 'paused',
        cover: item.coverImageUrl,
        date: item.lastActivityAt ?? item.startedAt,
      })),
    ...(data.learning?.roadmaps ?? [])
      .filter((item) => item.status === 'active' || item.status === 'paused')
      .map((item) => ({
        id: item.id,
        kind: 'roadmap' as const,
        title: item.title,
        href: `/roadmaps/${item.roadmapId}`,
        label: 'Lộ trình đang học',
        reason: `Đã xong ${item.completedCourses}/${item.totalCourses} khóa. Tiếp tục theo lộ trình của bạn.`,
        cta: 'Tiếp tục lộ trình',
        progress: item.progressPercent,
        meta: `${item.completedCourses}/${item.totalCourses} khóa học`,
        paused: item.status === 'paused',
        cover: item.coverImageUrl,
        field: item.field,
        date: item.lastActivityAt ?? item.startedAt,
      })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

function newestLearningAction(data: DashboardData): DashboardAction | null {
  const selected = learningActions(data)[0];
  if (!selected) return null;
  const { date, ...action } = selected;
  return data.fetchedAt - Date.parse(date) > 7 * DAY
    ? { ...action, reason: `Quay lại bằng một bước ngắn. Tiến độ ${Math.round(action.progress ?? 0)}% của bạn vẫn được lưu.` }
    : action;
}

function coachSteps(coach: DashboardInsight | null): DashboardAction[] {
  if (!coach?.appliedAt) return [];
  return (coach.insight?.steps ?? []).map((step, index) => ({
    id: `coach:${index}:${step.href}`,
    kind: 'coach' as const,
    title: step.title,
    href: step.href,
    label: 'Từ kế hoạch AI Coach',
    reason: index === 0 ? step.task : step.reason,
    cta: 'Mở nội dung',
    meta: `Bước ${index + 1}`,
  }));
}

export function selectPrimaryAction(
  data: DashboardData,
  coach: DashboardInsight | null,
): DashboardAction {
  const firstAssignment = data.assignments?.[0];
  const due = firstAssignment?.dueAt ? Date.parse(firstAssignment.dueAt) : null;
  const urgent = due !== null && due - data.fetchedAt <= DAY;
  if (urgent) return assignmentAction(data) as DashboardAction;
  return (
    coachSteps(coach)[0] ??
    newestLearningAction(data) ??
    assignmentAction(data) ??
    (!data.preferences?.learningGoal
      ? {
          id: 'profile:goal',
          kind: 'practice',
          title: 'Thiết lập mục tiêu học tập của bạn',
          href: '/profile?tab=personalization',
          label: 'Bước khởi đầu',
          reason: 'Chọn mục tiêu và lịch học để Tổng quan sắp xếp nội dung đúng với bạn.',
          cta: 'Thiết lập mục tiêu',
        }
      : {
          id: 'practice:start',
          kind: 'practice',
          title: 'Bắt đầu một phiên luyện tập',
          href: '/practice',
          label: 'Bước khởi đầu',
          reason: 'Chọn một chủ đề phù hợp với mục tiêu để bắt đầu tích lũy tiến độ.',
          cta: 'Chọn bài luyện tập',
        })
  );
}

export interface DashboardPlan {
  assignments: DashboardAction[];
  coach: DashboardAction[];
  learning: DashboardAction[];
}

/**
 * Everything the learner could do after the primary action, grouped by where it came from.
 * Each item appears once on the page: the primary action wins, then the groups in order.
 */
export function selectPlan(
  data: DashboardData,
  coach: DashboardInsight | null,
  primary: DashboardAction,
  perGroup = 3,
): DashboardPlan {
  // Assignments of one group share a link (the group's exercise tab), so they are told apart by id.
  const key = (item: DashboardAction) => (item.kind === 'assignment' ? `assignment:${item.id}` : item.href);
  const seen = new Set([key(primary)]);
  const take = (items: DashboardAction[]) => items.filter((item) => {
    if (seen.has(key(item))) return false;
    seen.add(key(item));
    return true;
  }).slice(0, perGroup);
  const assignments = Array.from({ length: data.assignments?.length ?? 0 }, (_, index) => assignmentAction(data, index))
    .filter((item): item is DashboardAction => item !== null);
  return {
    assignments: take(assignments),
    coach: take(coachSteps(coach)),
    learning: take(learningActions(data)),
  };
}

/** Days until (positive) or since (negative) a deadline, counted in calendar days of `timeZone`. */
export function dueLabel(dueAt: string, now: number, timeZone?: string): { text: string; overdue: boolean; soon: boolean } {
  const due = Date.parse(dueAt);
  const day = (value: number) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
  const diff = Math.round((Date.parse(day(due)) - Date.parse(day(now))) / DAY);
  const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(due));
  const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone }).format(new Date(due));
  if (due < now) return { text: diff === 0 ? `Quá hạn lúc ${time}` : `Quá hạn ${-diff} ngày`, overdue: true, soon: false };
  if (diff === 0) return { text: `Hạn hôm nay ${time}`, overdue: false, soon: true };
  if (diff === 1) return { text: `Hạn ngày mai ${time}`, overdue: false, soon: true };
  return { text: `Hạn ${date}`, overdue: false, soon: diff <= 3 };
}
