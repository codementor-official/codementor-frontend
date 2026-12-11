import { useCallback, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { CoverImage, SegmentedTabs } from '@codementor/ui';
import { api } from '@/lib/api';
import { COURSE_COVER_FALLBACK, EXERCISE_COVER_FALLBACK, roadmapCoverFallback } from '@/lib/cover-fallback';
import { useRecommendations } from '@/features/recommendations/use-recommendations';
import { RecommendationNotice } from '@/features/recommendations/recommendation-feedback';
import type { RecommendedItem } from '@/types/recommendation';
import { DashboardEmpty, DashboardUnavailable, SectionHeading, SectionLink } from './dashboard-section';
import { withDashboardTimeout } from '../dashboard-service';
import { ORANGE_TABS } from './dashboard-trends';

type Kind = 'exercises' | 'courses' | 'roadmaps';
const OPTIONS = [
  { value: 'exercises', label: 'Bài luyện tập', href: '/practice' },
  { value: 'courses', label: 'Khóa học', href: '/courses' },
  { value: 'roadmaps', label: 'Lộ trình', href: '/roadmaps' },
] as const;

/**
 * The ranking carries no images. Courses are looked up in the catalogue for their own cover, as
 * the explore page does; roadmaps use the catalogue's field illustration, and exercises the
 * code-exercise one. A failed lookup only costs the covers, never the suggestions.
 */
async function loadSuggestions(kind: Kind) {
  // Ask for 6: items already in the plan are filtered out, and 3 should still be left.
  const ranked = await api.recommendations[kind](6);
  let covers: Record<string, string | null> = {};
  if (kind === 'courses' && ranked.items.length) {
    const page = await api.courses.catalogue({ ids: ranked.items.map((item) => item.id).join(','), limit: ranked.items.length }).catch(() => null);
    covers = Object.fromEntries((page?.items ?? []).map((course) => [course.id, course.coverImageUrl ?? null]));
  }
  return { ...ranked, covers };
}

function coverFor(kind: Kind, item: RecommendedItem, covers: Record<string, string | null>) {
  if (kind === 'courses') return covers[item.id] || COURSE_COVER_FALLBACK;
  if (kind === 'roadmaps') return roadmapCoverFallback(item.field ?? '');
  return EXERCISE_COVER_FALLBACK;
}

export function DashboardRecommendations({ excludeHrefs = [] }: { excludeHrefs?: string[] }) {
  const [kind, setKind] = useState<Kind>('exercises');
  const load = useCallback(() => withDashboardTimeout(() => loadSuggestions(kind)), [kind]);
  const { data, error, isLoading, reload } = useRecommendations(load);
  const selected = OPTIONS.find((option) => option.value === kind)!;
  const itemHref = (id: string) => `${kind === 'exercises' ? '/solve' : selected.href}/${id}`;
  const visibleItems = data?.items.filter((item) => !excludeHrefs.includes(itemHref(item.id))).slice(0, 3) ?? [];

  return <section aria-labelledby="suggest-title">
    <SectionHeading id="suggest-title" title="Gợi ý tiếp theo"><SectionLink href={selected.href}>Xem tất cả</SectionLink></SectionHeading>
    <SegmentedTabs className={`mb-4 ${ORANGE_TABS}`} options={OPTIONS.map(({ value, label }) => ({ value, label }))} value={kind} onChange={(value) => setKind(value as Kind)} />
    {/* The skeleton has the cards' own shape (cover, two-line title, a reason line, tags), so
        switching kinds never changes the height of the section or what sits below it. */}
    {isLoading ? <ul className="grid gap-5 md:grid-cols-3" aria-label="Đang tải gợi ý">{[0, 1, 2].map((index) => <li key={index} className="flex flex-col overflow-hidden rounded-2xl bg-surface shadow-raised"><div className="aspect-video animate-pulse border-b border-border-soft bg-border-soft" /><div className="flex flex-1 flex-col gap-1.5 p-5"><div className="h-5 w-4/5 animate-pulse rounded bg-border-soft" /><div className="h-5 w-1/2 animate-pulse rounded bg-border-soft" /><div className="h-4 w-full animate-pulse rounded bg-border-soft" /><div className="mt-auto pt-2"><div className="h-3.5 w-1/3 animate-pulse rounded bg-border-soft" /></div></div></li>)}</ul>
      : error ? <div className="rounded-2xl bg-surface shadow-raised"><DashboardUnavailable what="gợi ý" onRetry={reload} /></div>
      : !visibleItems.length ? <div className="rounded-2xl bg-surface shadow-raised"><DashboardEmpty text="Chưa có nội dung mới ngoài kế hoạch hiện tại." href={selected.href} action="Khám phá danh mục" /></div>
      : <ul className="grid gap-5 md:grid-cols-3">{visibleItems.map((item, index) => <li key={item.id} className="animate-rise min-w-0" style={{ '--i': index } as CSSProperties}>
        <Link href={itemHref(item.id)} className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-surface shadow-raised transition-shadow duration-150 hover:ring-1 hover:ring-primary/35">
          <span className="relative block aspect-video overflow-hidden border-b border-border-soft bg-primary-tint">
            <CoverImage src={coverFor(kind, item, data?.covers ?? {})} sizes="(min-width: 768px) 33vw, 100vw" className="media-zoom object-cover" />
          </span>
          <span className="flex flex-1 flex-col gap-1.5 p-5">
            <span className="line-clamp-2 text-sm font-semibold text-navy">{item.title}</span>
            <span className="line-clamp-2 text-xs leading-relaxed text-text-muted">{item.reasons[0] ?? 'Từ danh mục công khai.'}</span>
            {item.tags.length > 0 && <span className="mt-auto truncate pt-2 text-2xs text-text-muted">{item.tags.slice(0, 3).join(' · ')}</span>}
          </span>
        </Link>
      </li>)}</ul>}
    {/* The notice's line stays reserved while the next kind loads. */}
    {(isLoading || (data && !error)) && <div className={`mt-3 ${isLoading ? 'invisible' : ''}`}><RecommendationNotice personalized={data?.personalized ?? false} /></div>}
  </section>;
}
