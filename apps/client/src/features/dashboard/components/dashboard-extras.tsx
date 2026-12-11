import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { CoverImage } from '@codementor/ui';
import { Article, Certificate, Group } from '@codementor/ui/icons';
import type { LearningDashboard } from '../types';
import type { DashboardExtras } from '../dashboard-service';
import { DashboardEmpty, DashboardUnavailable, SectionHeading, SectionLink } from './dashboard-section';
import { TickTrack } from './tick-track';

const ARTICLE_COVER_FALLBACK = '/article-cover-fallback.svg';

function shortDate(value: string, timeZone?: string) {
  // vi-VN joins day and month with '-', the rest of the page writes 11/12.
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone }).formatToParts(new Date(value))
    .filter((part) => part.type !== 'literal').map((part) => part.value).join('/');
}

/** A picture that falls back to a quiet tile with the kind's glyph when it is missing or broken. */
function Picture({ src, glyph: Glyph, sizes, className = '' }: { src: string | null | undefined; glyph: typeof Group; sizes: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return <span aria-hidden className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-primary-tint text-navy ${className}`}>
    {src && !failed ? <CoverImage src={src} sizes={sizes} className="media-zoom object-cover" onError={() => setFailed(true)} /> : <Glyph className="size-6" />}
  </span>;
}

/**
 * Certificates already earned, and the courses or roadmaps closest to earning one: anything at
 * 70% or more that has no certificate yet. Progress comes from the enrolments, never estimated.
 */
export function DashboardCertificates({ extras, learning, isLoading, onRetry }: {
  extras: DashboardExtras | null;
  learning: LearningDashboard | null | undefined;
  isLoading: boolean;
  onRetry: () => void;
}) {
  const issued = extras?.certificates ?? [];
  const earned = new Set(issued.map((item) => item.subjectId));
  const close = [
    ...(learning?.courses ?? []).map((item) => ({ id: item.courseId, title: item.title, progress: item.progressPercent, href: `/courses/${item.courseId}`, kind: 'Khóa học' })),
    ...(learning?.roadmaps ?? []).map((item) => ({ id: item.roadmapId, title: item.title, progress: item.progressPercent, href: `/roadmaps/${item.roadmapId}`, kind: 'Lộ trình' })),
  ].filter((item) => item.progress >= 70 && item.progress < 100 && !earned.has(item.id)).sort((a, b) => b.progress - a.progress).slice(0, 2);

  return <section aria-labelledby="certificates-title" className="rounded-2xl bg-surface shadow-raised p-5 sm:p-6">
    <SectionHeading id="certificates-title" title="Chứng chỉ" meta={issued.length ? `${issued.length} đã nhận` : undefined}><SectionLink href="/my-certificates">Tất cả</SectionLink></SectionHeading>
    {isLoading ? <div className="h-16 animate-pulse rounded-lg bg-border-soft" />
      : extras?.certificates === null ? <div className="-mx-4"><DashboardUnavailable what="chứng chỉ" onRetry={onRetry} /></div>
      : <>
        {issued.length > 0 && <ul className="space-y-3">{issued.slice(0, 2).map((item) => <li key={item.id}>
          <Link href={`/certificates/${item.code}`} className="-mx-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-border-soft/70">
            <Certificate className="size-5 text-navy" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-navy">{item.data.subjectTitle}</span>
              <span className="block text-xs text-text-muted">{item.subject === 'course' ? 'Khóa học' : 'Lộ trình'} · cấp {shortDate(item.issuedAt, learning?.timezone)}</span>
            </span>
          </Link>
        </li>)}</ul>}
        {close.length > 0 && <div className={issued.length ? 'mt-4 border-t border-border-soft pt-4' : ''}>
          <p className="mb-2 text-xs font-medium text-text-muted">Sắp hoàn thành</p>
          <ul className="space-y-3">{close.map((item) => <li key={item.id}>
            <Link href={item.href} className="-mx-2 block rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-border-soft/70">
              <span className="flex items-baseline justify-between gap-3 text-xs">
                <span className="truncate font-medium text-navy">{item.title}</span>
                <span className="shrink-0 tabular-nums text-text-muted">còn {Math.round(100 - item.progress)}%</span>
              </span>
              <TickTrack value={item.progress} label={`${item.kind} ${item.title}: ${Math.round(item.progress)}%`} className="mt-1.5" />
            </Link>
          </li>)}</ul>
        </div>}
        {issued.length === 0 && close.length === 0 && <p className="text-sm leading-relaxed text-text-muted">Hoàn thành một khóa học hoặc lộ trình để nhận chứng chỉ đầu tiên.</p>}
      </>}
  </section>;
}

/** The learner's study groups, with the unread count across all of them. */
export function DashboardGroups({ extras, isLoading, onRetry, timeZone }: { extras: DashboardExtras | null; isLoading: boolean; onRetry: () => void; timeZone?: string }) {
  const groups = extras?.groups;
  const unread = extras?.groupSummary?.unreadCount ?? 0;
  if (!isLoading && groups && groups.length === 0) return null;
  return <section aria-labelledby="groups-title">
    <SectionHeading id="groups-title" title="Nhóm học tập" meta={extras?.groupSummary ? `${extras.groupSummary.total} nhóm${unread ? ` · ${unread} tin chưa đọc` : ''}` : undefined}>
      <SectionLink href="/workspace">Tất cả nhóm</SectionLink>
    </SectionHeading>
    {isLoading ? <div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((index) => <div key={index} className="h-44 animate-pulse rounded-2xl bg-border-soft" />)}</div>
      : groups === null ? <div className="rounded-2xl bg-surface shadow-raised"><DashboardUnavailable what="nhóm học tập" onRetry={onRetry} /></div>
      : <ul className="grid gap-5 md:grid-cols-3">{(groups ?? []).map((group, index) => <li key={group.id} className="animate-rise min-w-0" style={{ '--i': index } as CSSProperties}>
        <Link href={`/workspace/${group.slug}`} className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-surface shadow-raised transition-shadow duration-150 hover:ring-1 hover:ring-primary/35">
          <Picture src={group.coverUrl} glyph={Group} sizes="(min-width: 768px) 25vw, 100vw" className="aspect-[3/1] w-full border-b border-border-soft" />
          <span className="flex flex-1 flex-col gap-1 p-4">
            <span className="line-clamp-1 text-sm font-semibold text-navy">{group.name}</span>
            <span className="text-xs text-text-muted">{[group.topic, `${group.memberCount} thành viên`].filter(Boolean).join(' · ')}</span>
            <span className="mt-auto pt-2 text-2xs text-text-muted">Hoạt động {shortDate(group.lastActivityAt, timeZone)}</span>
          </span>
        </Link>
      </li>)}</ul>}
  </section>;
}

/** Articles the learner saved to read later. */
export function DashboardSaved({ extras, isLoading, onRetry }: { extras: DashboardExtras | null; isLoading: boolean; onRetry: () => void }) {
  const items = (extras?.savedArticles ?? []).filter((item) => item.available !== false && item.contentSlug);
  return <section aria-labelledby="saved-title" className="rounded-2xl bg-surface shadow-raised p-5 sm:p-6">
    <SectionHeading id="saved-title" title="Bài viết đã lưu"><SectionLink href="/saved">Đã lưu</SectionLink></SectionHeading>
    {isLoading ? <div className="h-24 animate-pulse rounded-lg bg-border-soft" />
      : extras?.savedArticles === null ? <div className="-mx-4"><DashboardUnavailable what="bài viết đã lưu" onRetry={onRetry} /></div>
      : items.length === 0 ? <div className="-mx-4"><DashboardEmpty text="Lưu bài viết để đọc sau." href="/articles" action="Xem bài viết" /></div>
      : <ul className="space-y-3">{items.map((item) => <li key={item.id}>
        <Link href={`/articles/${item.contentSlug}`} className="-mx-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-border-soft/70">
          <Picture src={item.coverImageUrl || ARTICLE_COVER_FALLBACK} glyph={Article} sizes="128px" className="aspect-video w-20 rounded-lg border border-border-soft" />
          <span className="min-w-0">
            <span className="line-clamp-2 text-sm font-medium text-navy">{item.title}</span>
            {item.authorName && <span className="mt-0.5 block truncate text-xs text-text-muted">{item.authorName}</span>}
          </span>
        </Link>
      </li>)}</ul>}
  </section>;
}
