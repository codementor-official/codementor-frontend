import Link from 'next/link';
import { ArrowRightIcon, ArrowsClockwiseIcon, CalendarBlankIcon, CircleNotchIcon, ClockIcon, FireIcon } from '@phosphor-icons/react/ssr';
import type { CSSProperties, ReactNode } from 'react';
import { ActionThumb, KIND_GLYPH } from './action-thumb';
import type { DashboardAction } from '../dashboard-priority';
import { dueLabel } from '../dashboard-priority';
import type { DashboardData } from '../dashboard-service';
import { TickTrack } from './tick-track';
import { AnimatedCounter } from '@/components/motion/animated-counter';

export { KIND_GLYPH };

const DAYS = [
  { id: 'mon', label: 'T2', name: 'Thứ Hai' }, { id: 'tue', label: 'T3', name: 'Thứ Ba' }, { id: 'wed', label: 'T4', name: 'Thứ Tư' },
  { id: 'thu', label: 'T5', name: 'Thứ Năm' }, { id: 'fri', label: 'T6', name: 'Thứ Sáu' }, { id: 'sat', label: 'T7', name: 'Thứ Bảy' }, { id: 'sun', label: 'CN', name: 'Chủ Nhật' },
] as const;

/** Muted text on the hero surface. */
const dim = 'text-text-muted';

/** Sprite cells of `/mascot-sprite.png` (4 × 3), as background positions. */
const MOOD = {
  idle: '0% 0%',
  question: '100% 0%',
  typing: '0% 50%',
  celebrate: '66.666% 50%',
  sleeping: '0% 100%',
  reading: '66.666% 100%',
  rocket: '100% 100%',
} as const;

/**
 * Each sprite cell places Codey a little differently (the rocket and the book sit high and
 * left). Offsets, measured on the sheet in cell units, re-centre the character in its tile.
 */
const POSE_OFFSET: Partial<Record<keyof typeof MOOD, [number, number]>> = {
  typing: [0, 0.04],
  celebrate: [0, 0.06],
  reading: [0.08, 0.16],
  rocket: [0.11, 0.17],
};

/** One still pose of Codey for a stat: at the laptop, reading, celebrating, on a rocket. */
function CodeyPose({ pose }: { pose: keyof typeof MOOD }) {
  const [dx, dy] = POSE_OFFSET[pose] ?? [0, 0];
  return <span aria-hidden className="block size-12 shrink-0 overflow-hidden rounded-xl bg-primary-tint">
    <span className="mascot-sprite block size-full" style={{ backgroundPosition: MOOD[pose], transform: `translate(${dx * 140}%, ${dy * 140}%) scale(1.4)` }} />
  </span>;
}

/**
 * Codey's opening line, from the learner's clock and today's activity: a nudge to keep the
 * solving streak in the evening if nothing was done today, praise if something was, else a
 * greeting for the time of day. Late at night Codey is sleepy.
 */
function codeyGreeting({ now, timeZone, todayCount, streak }: { now: number; timeZone?: string; todayCount: number; streak: number }): { text: string; mood?: keyof typeof MOOD } {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone }).format(new Date(now)));
  if (todayCount > 0) return { text: `Hôm nay bạn đã có ${todayCount} hoạt động rồi, giỏi lắm!` };
  if (hour >= 18 && streak > 0) return { text: `Hôm nay chưa học gì đâu nhé. Giải một bài để giữ chuỗi ${streak} ngày!`, mood: 'question' };
  if (hour >= 22 || hour < 5) return { text: 'Khuya rồi, học nhẹ một bài rồi đi ngủ nhé.', mood: 'sleeping' };
  if (hour < 11) return { text: 'Chào buổi sáng! Bắt đầu ngày mới bằng một bài nhỏ nhé.' };
  if (hour < 13) return { text: 'Nghỉ trưa học một chút nhé.' };
  if (hour < 18) return { text: 'Chiều nay mình học gì nào?' };
  return { text: 'Buổi tối rồi, vào guồng thôi!' };
}

/** What Codey says about the next action, and the face it makes while saying it. */
function codeyLine(action: DashboardAction, due: ReturnType<typeof dueLabel> | null): { mood: keyof typeof MOOD; line: ReactNode } {
  const title = <strong className="font-semibold text-navy">{action.title}</strong>;
  if (action.kind === 'assignment') {
    if (due?.overdue) return { mood: 'question', line: <>Bài {title} đã quá hạn rồi. Mình xem nhóm còn nhận nộp muộn không nhé?</> };
    return { mood: 'idle', line: <>Nhóm đang chờ bài {title}{due ? ` (${due.text.toLowerCase()})` : ''}. Làm luôn nhé?</> };
  }
  if (action.kind === 'coach') return { mood: 'idle', line: <>Theo kế hoạch AI Coach, mình bắt đầu với {title} nhé?</> };
  if (action.progress !== undefined) {
    const progress = Math.round(action.progress);
    if (progress === 0) return { mood: 'rocket', line: <>Bắt đầu {title} thôi! Bài đầu tiên chỉ mất vài phút.</> };
    return { mood: progress >= 50 ? 'rocket' : 'idle', line: <>Học tiếp {title} nhé? Bạn đã đi được {progress}% rồi.</> };
  }
  return { mood: 'reading', line: <>Mình gợi ý bắt đầu bằng {title}.</> };
}

/** Codey, played like a GIF: wave, blink, smile, then back to the face for this moment. */
function Codey({ mood, className }: { mood: keyof typeof MOOD; className: string }) {
  // Each sprite cell keeps generous air around Codey; zoom into the cell so the character,
  // not the padding, fills the space (the wave's motion lines may clip at the edge).
  return <span aria-hidden className={`codey-bob block shrink-0 overflow-hidden ${className}`}>
    <span className="mascot-sprite codey-greet size-full scale-[1.4]" style={{ '--codey-mood': MOOD[mood] } as CSSProperties} />
  </span>;
}

function Week({ data }: { data: DashboardData }) {
  const preferences = data.preferences;
  const calendar = data.learning?.calendar;
  const today = calendar?.days.at(-1)?.date;
  const weekday = today ? (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const week = calendar?.days.slice(-(weekday + 1)) ?? [];
  const most = Math.max(1, ...week.map((day) => day.count));
  const activeDays = week.filter((day) => day.count > 0).length;
  const schedule = preferences?.schedule.filter((slot) => slot.enabled) ?? [];
  const next = DAYS.map((day, offset) => ({ offset: (offset - weekday + 7) % 7, day, slot: schedule.find((slot) => slot.weekday === day.id) }))
    .filter((entry) => entry.slot).sort((a, b) => a.offset - b.offset)[0];

  return <div className="min-w-0">
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-sm font-semibold">Tuần này</h2>
      <span className="text-xs font-medium tabular-nums">{calendar ? schedule.length ? `${activeDays}/${schedule.length} buổi` : `${activeDays} ngày học` : '—'}</span>
    </div>
    <p className={`mt-1 truncate text-xs ${dim}`}>{preferences?.learningGoal ? `${preferences.learningGoal}${preferences.weeklyStudyHours ? ` · ${preferences.weeklyStudyHours} giờ/tuần` : ''}` : 'Chưa đặt mục tiêu học tập'}</p>
    <ol className="mt-4 grid h-20 grid-cols-7 items-end gap-1.5" aria-label="Hoạt động từng ngày trong tuần">
      {DAYS.map((day, index) => {
        const count = week[index]?.count ?? 0;
        const isToday = Boolean(calendar) && index === weekday;
        const planned = schedule.some((slot) => slot.weekday === day.id);
        const future = index > weekday;
        return <li key={day.id} className="flex h-full flex-col items-center justify-end gap-1.5">
          <span
            role="img"
            aria-label={`${day.name}${isToday ? ' (hôm nay)' : ''}: ${count > 0 ? `${count} hoạt động` : future ? (planned ? 'có lịch' : 'chưa tới') : planned ? 'có lịch, chưa học' : 'không học'}`}
            className={`animate-grow-up w-full rounded-sm ${count > 0 ? 'bg-primary' : planned ? 'border border-dashed border-primary/45' : 'bg-primary/12'}`}
            style={{ height: count > 0 ? `${Math.max(22, (count / most) * 100)}%` : '22%', '--i': index } as CSSProperties}
          />
          <span className={`text-2xs ${isToday ? 'font-bold text-navy' : dim}`}>{day.label}</span>
        </li>;
      })}
    </ol>
    <dl className="mt-4 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-3">
        <dt className={`flex items-center gap-2 ${dim}`}><CalendarBlankIcon className="size-3.5" aria-hidden />Buổi tới</dt>
        <dd className="truncate font-medium tabular-nums">{next?.slot ? `${next.offset === 0 ? 'Hôm nay' : next.offset === 1 ? 'Ngày mai' : next.day.name} ${next.slot.startTime} · ${next.slot.durationMinutes} phút` : 'Chưa có lịch'}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className={`flex items-center gap-2 ${dim}`}><FireIcon className="size-3.5" aria-hidden />Chuỗi giải bài</dt>
        <dd className="font-medium tabular-nums">{data.stats ? `${data.stats.currentStreakDays} ngày · kỷ lục ${data.stats.longestStreakDays}` : '—'}</dd>
      </div>
    </dl>
    <Link href="/profile?tab=personalization" className={`mt-4 inline-block rounded-sm text-xs font-semibold underline decoration-primary/40 underline-offset-4 transition-colors duration-150 hover:text-navy hover:decoration-primary ${dim}`}>Mục tiêu và lịch học</Link>
  </div>;
}

/**
 * The top of the dashboard, on a plain surface like the rest of the page (an orange fill, an
 * ink console and a cream wash were tried and rejected). Orange is kept for what carries
 * meaning: the one button, the active days and the progress ticks. Codey greets the learner
 * and says what to do next in a speech bubble that holds the button.
 *
 * It renders the page's <h1> itself, so the dashboard has no PageHeader (DESIGN-SYSTEM.md,
 * "Dashboard").
 */
export function DashboardHero({ greeting, today, action, data, now, timeZone, refreshing, onRefresh }: {
  greeting: string;
  today: string;
  action: DashboardAction;
  data: DashboardData;
  now: number;
  timeZone?: string;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const Glyph = KIND_GLYPH[action.kind];
  const due = action.dueAt ? dueLabel(action.dueAt, now, timeZone) : null;
  const said = codeyLine(action, due);
  const opener = codeyGreeting({ now, timeZone, todayCount: data.learning?.calendar?.days.at(-1)?.count ?? 0, streak: data.stats?.currentStreakDays ?? 0 });
  // An overdue deadline outranks the clock; otherwise the clock may change Codey's face.
  const mood = said.mood === 'question' ? said.mood : opener.mood ?? said.mood;
  const line = said.line;
  const learning = data.learning;
  const completedLessons = learning?.courses?.reduce((sum, item) => sum + item.completedLessons, 0);
  const whole = (n: number) => Math.round(n).toLocaleString('vi-VN');
  const hours = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  // `null` is a total that did not load: it shows a dash, never a count.
  const totals: { label: string; value: number | null; format: (n: number) => string; unit?: string; pose: keyof typeof MOOD }[] = [
    { label: 'Giờ học', value: learning?.totalStudySeconds != null ? learning.totalStudySeconds / 3600 : null, format: hours, unit: 'giờ', pose: 'typing' },
    { label: 'Bài học xong', value: completedLessons ?? null, format: whole, pose: 'reading' },
    { label: 'Bài đã giải', value: data.stats?.solvedCount ?? null, format: whole, pose: 'celebrate' },
    { label: 'XP', value: data.stats?.xp ?? null, format: whole, pose: 'rocket' },
  ];

  return <section aria-labelledby="dashboard-greeting" className="rounded-2xl bg-surface p-5 text-navy shadow-raised sm:p-8">
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <Codey mood={mood} className="size-20 sm:hidden" />
        <div className="min-w-0">
          <h1 id="dashboard-greeting" className="text-xl leading-snug font-semibold tracking-tight text-balance sm:text-2xl">{greeting}</h1>
          <p className={`mt-1 text-sm first-letter:uppercase ${dim}`}>{today}</p>
        </div>
      </div>
      <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Cập nhật dữ liệu tổng quan" className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-2.5 text-xs font-semibold text-text-muted transition-colors duration-150 hover:bg-border-soft/70 hover:text-navy disabled:opacity-60">
        {refreshing ? <CircleNotchIcon className="size-4 animate-spin" aria-hidden /> : <ArrowsClockwiseIcon className="size-4" aria-hidden />}
        <span className="hidden sm:inline">Cập nhật</span>
      </button>
    </div>

    <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="flex min-w-0 items-end gap-2">
        <Codey mood={mood} className="hidden size-44 self-end sm:block" />
        <div key={action.id} className="animate-panel-in relative min-w-0 flex-1 rounded-2xl bg-surface p-5 shadow-raised sm:p-6 dark:bg-border-soft">
          {/* The bubble's tail, pointing at Codey. */}
          <svg aria-hidden viewBox="0 0 12 20" className="absolute bottom-10 -left-[11px] hidden h-5 w-3 fill-surface stroke-border-soft sm:block dark:fill-border-soft"><path d="M12 0 L0 10 L12 20" /></svg>
          {action.kind !== 'practice' && <ActionThumb action={action} sizes="256px" className="float-right mb-2 ml-4 hidden w-32 md:flex" />}
          <p className="flex min-w-0 items-center gap-2 text-xs text-text-muted">
            <Glyph className="size-4 shrink-0 text-navy" />
            <span className="truncate"><span className="font-semibold text-navy">Việc tiếp theo</span> · {action.label}{action.meta && action.kind === 'coach' ? ` · ${action.meta}` : ''}</span>
          </p>
          <p className="mt-3 text-sm font-semibold text-primary-active">{opener.text}</p>
          <p id="next-action-title" className="mt-1 text-lg leading-snug text-pretty text-text sm:text-xl">{line}</p>
          <p className="mt-2 line-clamp-2 max-w-[62ch] text-sm leading-relaxed text-text-muted">{action.reason}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href={action.href} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary-active px-5 text-sm font-semibold text-on-ink transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.98] active:brightness-95 max-sm:w-full">
              {action.cta}<ArrowRightIcon className="nudge size-4" aria-hidden />
            </Link>
            {action.progress !== undefined ? <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
              <TickTrack value={action.progress} label={`Tiến độ ${action.title}`} className="max-w-56 flex-1" />
              <span className="text-sm font-semibold tabular-nums">{Math.round(action.progress)}%</span>
              {action.meta && <span className="truncate text-xs text-text-muted">{action.meta}</span>}
            </div> : due ? <p className={`flex items-center gap-1.5 text-sm font-semibold ${due.overdue ? 'text-primary-active' : 'text-navy'}`}><ClockIcon className="size-4" aria-hidden />{due.text}</p> : null}
          </div>
        </div>
      </div>
      <div className="lg:border-l lg:border-border-soft lg:pl-10"><Week data={data} /></div>
    </div>

    <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border-soft pt-6 sm:grid-cols-4">
      {totals.map((item) => <div key={item.label} className="flex min-w-0 items-center gap-3">
        <CodeyPose pose={item.pose} />
        <div className="min-w-0">
          <dt className={`text-xs ${dim}`}>{item.label}</dt>
          <dd className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">{item.value === null ? '—' : <AnimatedCounter value={item.value} format={item.format} />}{item.unit && item.value !== null && <span className={`ml-1 text-xs font-normal ${dim}`}>{item.unit}</span>}</dd>
        </div>
      </div>)}
    </dl>
  </section>;
}
