import { useState } from 'react';
import type { ComponentType, SVGProps } from 'react';
import { CoverImage } from '@codementor/ui';
import { Coach, Course, Group, Practice, Roadmap } from '@codementor/ui/icons';
import { COURSE_COVER_FALLBACK, EXERCISE_COVER_FALLBACK, roadmapCoverFallback } from '@/lib/cover-fallback';
import type { DashboardAction } from '../dashboard-priority';

type Glyph = ComponentType<SVGProps<SVGSVGElement>>;

export const KIND_GLYPH: Record<DashboardAction['kind'], Glyph> = {
  assignment: Group,
  course: Course,
  roadmap: Roadmap,
  coach: Coach,
  practice: Practice,
};

/**
 * The picture for a plan item: its own cover, else the illustration the catalogue already uses
 * for that kind (roadmaps by field, courses, code exercises). AI Coach steps point at one of
 * those, so their link decides. Only a step that is none of them (setting a goal) has no picture.
 */
function defaultCover(action: DashboardAction): string | null {
  const target = action.kind === 'coach' ? action.href : '';
  if (action.kind === 'roadmap') return roadmapCoverFallback(action.field ?? '');
  if (action.kind === 'course' || target.startsWith('/courses')) return COURSE_COVER_FALLBACK;
  if (target.startsWith('/roadmaps')) return roadmapCoverFallback('');
  if (action.kind === 'assignment' || action.href.startsWith('/practice') || target.startsWith('/solve')) return EXERCISE_COVER_FALLBACK;
  return null;
}

/**
 * A 16:9 thumbnail for a plan item, with a cover always when the item has one or a default for
 * its kind; otherwise the kind's glyph on a tile of the same size, so the list stays aligned.
 */
export function ActionThumb({ action, className = '', sizes = '160px' }: { action: DashboardAction; className?: string; sizes?: string }) {
  const [failed, setFailed] = useState(false);
  const Glyph = KIND_GLYPH[action.kind];
  const fallback = defaultCover(action);
  const src = action.cover && !failed ? action.cover : fallback;
  return <span aria-hidden className={`relative flex aspect-video shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border-soft bg-primary-tint text-navy ${className}`}>
    {src
      ? <CoverImage key={src} src={src} sizes={sizes} className="object-cover" onError={() => setFailed(true)} />
      : <Glyph className="size-5" />}
  </span>;
}
