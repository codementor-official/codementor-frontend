import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SegmentedTabs } from '@codementor/ui';
import { Course, Judge, Roadmap } from '@codementor/ui/icons';
import type { DashboardData } from '../dashboard-service';
import { DashboardEmpty, DashboardUnavailable, SectionHeading, SectionLink } from './dashboard-section';
import { TickTrack } from './tick-track';

const RANGE_OPTIONS = [
  { value: '7', label: '7 ngày' },
  { value: '28', label: '28 ngày' },
  { value: '56', label: '8 tuần' },
];

type ActivityRange = 7 | 28 | 56;

/** The selected tab in orange (the shared control is ink; this page re-colours only its own):
 * the sliding indicator, and the selected label on it. */
export const ORANGE_TABS = '[&_[data-tab-indicator]]:bg-primary-active [&_[aria-selected=true]]:text-on-ink';
const ACTIVITY = {
  roadmap_enrolled: { label: 'Bắt đầu lộ trình', glyph: Roadmap },
  course_enrolled: { label: 'Bắt đầu khóa học', glyph: Course },
  course_completed: { label: 'Hoàn thành khóa học', glyph: Course },
  lesson_completed: { label: 'Hoàn thành bài học', glyph: Course },
  exercise_solved: { label: 'Giải đạt bài tập', glyph: Judge },
} as const;

/** Activity over time, with the range switch beside the title. */
export function DashboardTrends({ data, onRetry }: { data: DashboardData; onRetry: () => void }) {
  const [range, setRange] = useState<ActivityRange>(28);
  const calendar = data.learning?.calendar;
  // Memoised so a re-render with the same data hands the chart the same array: bars animate when
  // the range or the data changes, never because something else on the page re-rendered.
  const days = useMemo(() => calendar?.days.slice(-range) ?? [], [calendar, range]);
  const previousDays = calendar?.days.slice(-range * 2, -range) ?? [];
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const previous = previousDays.reduce((sum, day) => sum + day.count, 0);
  const active = days.filter((day) => day.count > 0).length;
  const delta = previousDays.length === range ? total - previous : null;

  return <section aria-labelledby="activity-title" className="flex h-full flex-col">
    <SectionHeading id="activity-title" title="Hoạt động">
      {calendar && <SegmentedTabs className={ORANGE_TABS} options={RANGE_OPTIONS} value={String(range)} onChange={(value) => setRange(Number(value) as ActivityRange)} />}
    </SectionHeading>
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl bg-surface shadow-raised">
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {!calendar ? <div className="-m-4"><DashboardUnavailable what="biểu đồ hoạt động" onRetry={onRetry} /></div> : <>
          <p className="text-sm text-text-muted">
              {/* A range switch shows another window, not a changed value: no count-up here. */}
              <strong className="font-semibold tabular-nums text-navy">{total}</strong> hoạt động
              {delta !== null && <> · <span className="tabular-nums text-navy">{delta >= 0 ? '+' : ''}{delta}</span> so với {range === 56 ? '8 tuần' : `${range} ngày`} trước</>}
              {' · '}<span className="tabular-nums text-navy">{active}/{days.length}</span> ngày có học
          </p>
          <div className="mt-4 h-40 min-w-0 xl:h-auto xl:min-h-56 xl:flex-1" role="img" aria-label={`Biểu đồ cột: ${total} hoạt động trong ${range} ngày, ${active} ngày có học`}>
            {/* Keyed on the range: a new window grows from the baseline instead of morphing bars by
                index, which would draw 28-day values on 7-day dates for a moment. */}
            <ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart key={range} data={days} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-border-soft)" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} minTickGap={24} tickFormatter={(value: string) => `${value.slice(8)}/${value.slice(5, 7)}`} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={28} tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} />
              <Tooltip animationDuration={160} animationEasing="ease-out" cursor={{ fill: 'var(--color-border-soft)', radius: 6 }} contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-navy)', fontSize: 12 }} labelFormatter={(label) => `Ngày ${String(label).split('-').reverse().join('/')}`} />
              <Bar dataKey="count" name="Hoạt động" radius={[4, 4, 1, 1]} maxBarSize={16} animationDuration={600} animationEasing="ease-out">
                {/* Today is the deeper orange: the chart's "you are here". */}
                {days.map((day, index) => <Cell key={day.date} fill={index === days.length - 1 ? 'var(--color-primary-active)' : 'var(--color-primary)'} fillOpacity={index === days.length - 1 ? 1 : 0.82} />)}
              </Bar>
            </BarChart></ResponsiveContainer>
          </div>
        </>}
      </div>
    </div>
  </section>;
}

/** Practice by topic, most-worked first: how much of the public bank the learner has solved. */
export function DashboardTopics({ data, onRetry }: { data: DashboardData; onRetry: () => void }) {
  const topics = useMemo(() => (data.topics ?? [])
    .filter((topic) => topic.count > 0)
    .sort((a, b) => ((b.solved ?? 0) + (b.attempted ?? 0)) - ((a.solved ?? 0) + (a.attempted ?? 0)) || b.count - a.count)
    .slice(0, 5), [data.topics]);

  return <section aria-labelledby="topics-title" className="rounded-2xl bg-surface shadow-raised p-5 sm:p-6">
    <SectionHeading id="topics-title" title="Chủ đề luyện tập"><SectionLink href="/practice">Luyện tập</SectionLink></SectionHeading>
    {data.topics === null ? <div className="-mx-4"><DashboardUnavailable what="chủ đề luyện tập" onRetry={onRetry} /></div>
      : topics.length === 0 ? <div className="-mx-4"><DashboardEmpty text="Chưa luyện chủ đề nào." href="/practice" action="Chọn bài tập" /></div>
      : <ul className="mt-1 space-y-3.5">{topics.map((topic) => {
        const solved = topic.solved ?? 0;
        return <li key={topic.id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate font-medium text-navy">{topic.name}</span>
            <span className="shrink-0 tabular-nums text-text-muted">{solved}/{topic.count} bài</span>
          </div>
          <TickTrack value={(solved / topic.count) * 100} ticks={Math.min(topic.count, 12)} label={`${topic.name}: đã giải ${solved} trên ${topic.count} bài`} />
        </li>;
      })}</ul>}
  </section>;
}

/** The latest learning milestones, each with the glyph of what it was about. */
export function DashboardMilestones({ data, onRetry }: { data: DashboardData; onRetry: () => void }) {
  const activities = data.learning?.activities?.slice(0, 5) ?? [];
  // vi-VN joins day and month with '-', the rest of the page writes 11/12.
  const date = (value: string) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: data.learning?.timezone }).formatToParts(new Date(value)).filter((part) => part.type !== 'literal').map((part) => part.value).join('/');
  return <section aria-labelledby="milestones-title" className="rounded-2xl bg-surface shadow-raised p-5 sm:p-6">
    <SectionHeading id="milestones-title" title="Mốc gần đây" />
    {data.learning?.activities === null ? <div className="-mx-4"><DashboardUnavailable what="hoạt động gần đây" onRetry={onRetry} /></div>
      : activities.length === 0 ? <div className="-mx-4"><DashboardEmpty text="Chưa có mốc học tập nào." href="/courses" action="Bắt đầu học" /></div>
      : <ol className="space-y-3.5">{activities.map((item, index) => {
        const Glyph = ACTIVITY[item.kind].glyph;
        return <li key={`${item.kind}:${item.occurredAt}:${index}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
          <Glyph className="mt-0.5 size-4 text-text-muted" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-navy">{item.title}</p>
            <p className="truncate text-xs text-text-muted">{ACTIVITY[item.kind].label}{item.detail ? ` · ${item.detail}` : ''}</p>
          </div>
          <time dateTime={item.occurredAt} className="mt-0.5 text-xs tabular-nums text-text-muted">{date(item.occurredAt)}</time>
        </li>;
      })}</ol>}
  </section>;
}
