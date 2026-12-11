import Link from 'next/link';
import { ArrowRightIcon } from '@phosphor-icons/react/ssr';
import { AnimatePresence, motion } from 'motion/react';
import { DURATION, EASE, SPRING } from '@/components/motion/tokens';
import type { DashboardAction, DashboardPlan } from '../dashboard-priority';
import { dueLabel } from '../dashboard-priority';
import { ActionThumb } from './action-thumb';
import { DashboardEmpty, DashboardUnavailable, SectionLink } from './dashboard-section';
import { TickTrack } from './tick-track';

const KIND_NAME: Record<DashboardAction['kind'], string> = {
  assignment: 'Bài tập nhóm',
  coach: 'AI Coach',
  course: 'Khóa học',
  roadmap: 'Lộ trình',
  practice: 'Luyện tập',
};

function Trailing({ item, now, timeZone }: { item: DashboardAction; now: number; timeZone?: string }) {
  if (item.kind === 'assignment') {
    const due = item.dueAt ? dueLabel(item.dueAt, now, timeZone) : null;
    return <span className={`text-xs tabular-nums ${due?.overdue ? 'font-semibold text-primary-active' : due?.soon ? 'font-semibold text-navy' : 'text-text-muted'}`}>{due?.text ?? 'Không có hạn'}</span>;
  }
  if (item.progress !== undefined) {
    return <span className="flex w-40 items-center gap-2.5 max-sm:w-28">
      <TickTrack value={item.progress} label={`Tiến độ ${item.title}`} className="flex-1" />
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-navy">{Math.round(item.progress)}%</span>
    </span>;
  }
  return null;
}

function Step({ item, last, now, timeZone }: { item: DashboardAction; last: boolean; now: number; timeZone?: string }) {
  const detail = item.kind === 'assignment' ? [item.meta, item.status]
    : item.kind === 'coach' ? [item.meta]
    : [item.meta, item.paused ? 'Tạm dừng' : null];
  // Steps added or removed (AI Coach applied or taken back) arrive and leave; the rest slide to
  // their new places instead of jumping.
  return <motion.li
    layout="position"
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, transition: { duration: DURATION.fast, ease: EASE.standard } }}
    transition={{ layout: SPRING.layout, duration: DURATION.base, ease: EASE.out }}
    className="relative pl-28"
    title={item.kind === 'coach' ? item.reason : undefined}
  >
    {/* The ladder: a rail between thumbnails, like the roadmap page. */}
    {!last && <span aria-hidden className="absolute top-[4.25rem] bottom-0 left-12 w-px bg-border-soft" />}
    <span className="absolute top-2.5 left-0 w-24"><ActionThumb action={item} className="w-full" /></span>
    <Link href={item.href} className="group -mr-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-lg py-3 pr-2 pl-3 transition-colors duration-150 hover:bg-border-soft/70">
      <span className="min-w-0 flex-1 basis-60">
        <span className="block text-2xs font-medium text-text-muted">{KIND_NAME[item.kind]}{detail.filter(Boolean).length ? ` · ${detail.filter(Boolean).join(' · ')}` : ''}</span>
        <span className="mt-1 block truncate text-sm font-semibold text-navy">{item.title}</span>
              </span>
      <span className="flex items-center gap-3">
        <Trailing item={item} now={now} timeZone={timeZone} />
        <ArrowRightIcon className="nudge size-4 text-text-faint transition-colors duration-150 group-hover:text-navy" aria-hidden />
      </span>
    </Link>
  </motion.li>;
}

/**
 * What comes after the next action, as one ladder: group work first, then the applied AI
 * Coach steps, then courses and roadmaps in progress. Each step names its kind, so the three
 * sources read as one plan instead of three cards.
 */
export function DashboardPlanList({ plan, now, timeZone, unavailable, onRetry }: {
  plan: DashboardPlan;
  now: number;
  timeZone?: string;
  /** Names of the sources that failed to load, so the plan can say what it is missing. */
  unavailable: string[];
  onRetry: () => void;
}) {
  const steps = [...plan.assignments, ...plan.coach, ...plan.learning];
  return <section aria-labelledby="plan-title" className="rounded-2xl bg-surface shadow-raised p-5 sm:p-6">
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id="plan-title" className="flex items-baseline gap-2 text-base font-semibold text-navy">
        Kế hoạch học
        {steps.length > 0 && <span className="text-xs font-normal tabular-nums text-text-muted">{steps.length} việc trong kế hoạch</span>}
      </h2>
      <span className="flex gap-4">
        {plan.assignments.length > 0 && <SectionLink href="/workspace">Nhóm học tập</SectionLink>}
        <SectionLink href="/courses">Khóa học</SectionLink>
      </span>
    </div>
    {steps.length > 0 && <ol className="relative">
      <AnimatePresence initial={false} mode="popLayout">
        {steps.map((item, index) => <Step key={item.id} item={item} last={index === steps.length - 1} now={now} timeZone={timeZone} />)}
      </AnimatePresence>
    </ol>}
    {steps.length === 0 && unavailable.length === 0 && <div className="-mx-4"><DashboardEmpty text="Không còn việc nào khác ngoài việc tiếp theo." href="/courses" action="Tìm khóa học" /></div>}
    {unavailable.length > 0 && <div className="-mx-4"><DashboardUnavailable what={unavailable.join(' và ')} onRetry={onRetry} /></div>}
  </section>;
}
