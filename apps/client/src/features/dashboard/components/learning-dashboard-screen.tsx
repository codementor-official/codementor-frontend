"use client";

import type { CSSProperties } from 'react';
import { PageHeader } from '@/components/page-header';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { useRecommendations } from '@/features/recommendations/use-recommendations';
import { loadDashboard, loadDashboardExtras } from '../dashboard-service';
import { selectPlan, selectPrimaryAction } from '../dashboard-priority';
import { DashboardMilestones, DashboardTopics, DashboardTrends } from './dashboard-trends';
import { DashboardHero } from './dashboard-next-action';
import { DashboardCoach } from './dashboard-coach';
import { DashboardPlanList } from './dashboard-plan';
import { DashboardRecommendations } from './dashboard-recommendations';
import { DashboardUnavailable } from './dashboard-section';
import { DashboardCertificates, DashboardGroups, DashboardSaved } from './dashboard-extras';

/*
 * Composition: the console (what now, this week, totals) spans the page as its one dark,
 * focal surface. Below it, at ≥1280px, a main column (the plan, then activity) and a 320px
 * rail (AI Coach beside the plan, then practice topics). The rail is placed with explicit
 * grid rows so that, stacked on smaller screens, it sits between the plan and the activity.
 */
const GRID = 'grid min-w-0 items-start gap-x-8 gap-y-8 xl:grid-cols-[minmax(0,1fr)_320px] xl:grid-rows-[auto_1fr]';

function DashboardSkeleton() {
  const block = 'animate-pulse rounded-lg bg-border-soft';
  return <div aria-busy="true" aria-label="Đang tải tổng quan học tập">
    <div className={`mb-10 h-96 rounded-2xl ${block}`} />
    <div className={GRID}>
      <div className={`h-72 xl:col-start-1 ${block}`} />
      <div className={`h-56 xl:col-start-2 xl:row-start-1 ${block}`} />
    </div>
  </div>;
}

export function LearningDashboardScreen() {
  const { user } = useAuth();
  const { data, isLoading, error, reload } = useRecommendations(loadDashboard);
  const coach = useRecommendations(api.dashboard.insight);
  const extras = useRecommendations(loadDashboardExtras);
  const learning = data?.learning;
  const refreshing = isLoading || coach.isLoading;
  const refreshAll = () => { reload(); coach.reload(); extras.reload(); };
  const greeting = user?.displayName ? `Chào ${user.displayName}, hôm nay bạn muốn học gì nào?` : 'Chào bạn, hôm nay muốn học gì nào?';
  const today = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: learning?.timezone }).format(new Date());

  if (isLoading || error || !data) {
    return <div className="min-w-0">
      {isLoading ? <DashboardSkeleton /> : <>
        <PageHeader title={greeting} subtitle={today} />
        <div className="rounded-2xl bg-surface shadow-raised"><DashboardUnavailable what="tổng quan học tập" onRetry={reload} /></div>
      </>}
    </div>;
  }

  const primary = selectPrimaryAction(data, coach.data);
  const plan = selectPlan(data, coach.data, primary);
  const excludedHrefs = [primary, ...plan.assignments, ...plan.coach, ...plan.learning].map((item) => item.href);
  const overdue = data.assignments?.filter((item) => item.dueAt && Date.parse(item.dueAt) < data.fetchedAt).length ?? 0;
  const unavailable = [
    data.assignments === null && 'bài tập nhóm',
    (!learning || learning.courses === null || learning.roadmaps === null) && 'khóa học đang học',
  ].filter((item): item is string => Boolean(item));
  const status = [today, overdue > 0 ? `${overdue} bài nhóm quá hạn` : null].filter(Boolean).join(' · ');

  // The three bands arrive in order once the data is in (DESIGN-SYSTEM.md → Motion, `animate-rise`).
  const band = (index: number) => ({ className: 'animate-rise', style: { '--i': index } as CSSProperties });
  return <div className="min-w-0">
    <div {...band(0)}><DashboardHero greeting={greeting} today={status} action={primary} data={data} now={data.fetchedAt} timeZone={learning?.timezone} refreshing={refreshing} onRefresh={refreshAll} /></div>
    <div className={`mt-10 ${GRID} ${band(1).className}`} style={band(1).style}>
      <div className="min-w-0 xl:col-start-1">
        <div className="space-y-8">
          <DashboardPlanList plan={plan} now={data.fetchedAt} timeZone={learning?.timezone} unavailable={unavailable} onRetry={reload} />
          <DashboardGroups extras={extras.data} isLoading={extras.isLoading} onRetry={extras.reload} timeZone={learning?.timezone} />
        </div>
      </div>
      <aside aria-label="AI Coach, chứng chỉ, chủ đề luyện tập và mốc gần đây" className="grid min-w-0 gap-8 md:grid-cols-2 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:grid-cols-1">
        <div><DashboardCoach data={coach.data} isLoading={coach.isLoading} error={coach.error} reload={coach.reload} onDataChange={coach.replaceData} /></div>
        <DashboardCertificates extras={extras.data} learning={learning} isLoading={extras.isLoading} onRetry={extras.reload} />
        <DashboardTopics data={data} onRetry={reload} />
        <div className="md:col-span-2 xl:col-span-1"><DashboardMilestones data={data} onRetry={reload} /></div>
      </aside>
      <div className="min-w-0 xl:col-start-1 xl:row-start-2 xl:self-stretch">
        <DashboardTrends data={data} onRetry={reload} />
      </div>
    </div>
    <div className={`mt-12 grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_320px] ${band(2).className}`} style={band(2).style}>
      <div className="min-w-0"><DashboardRecommendations excludeHrefs={excludedHrefs} /></div>
      <div className="min-w-0 xl:pt-9"><DashboardSaved extras={extras.data} isLoading={extras.isLoading} onRetry={extras.reload} /></div>
    </div>
  </div>;
}
