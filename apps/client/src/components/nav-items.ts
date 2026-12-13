import {
  Article,
  Author,
  Certificate,
  Course,
  Dashboard,
  Explore,
  Group,
  Practice,
  Receipt,
  Roadmap,
  Saved,
  Tutor,
} from "@codementor/ui/icons";
import type { AppNavItem } from "@codementor/ui";

/**
 * AUTHORING — pending a product decision.
 *
 * The sidebar's elevated "Tạo bài tập" action was removed on 2026-08-16: it is not settled
 * whether a learner may author and contribute lessons, and a nav slot is a strong claim that
 * they may. The route and its forms are intact, reachable only by URL, so turning it back on
 * is re-adding one entry to `navItems` (or restoring the elevated action in `Sidebar`).
 *
 * Components that exist only for that flow, and that should be revisited — kept or deleted —
 * with the same decision:
 *   - app/(app)/create-problem/page.tsx
 *   - components/create-problem/*            (code-problem-form, theory-lesson-form, tab nav)
 *   - app/(app)/lessons/[lessonId]/page.tsx  (renders an authored theory lesson)
 *   - data/authored-problems.ts              (that lesson page is its only consumer now)
 */
export const createAction = { href: "/create-problem", label: "Tạo bài tập", icon: Author };

export const navItems: { href: string; label: string; icon: AppNavItem["icon"] }[] = [
  { href: "/dashboard", label: "Tổng quan", icon: Dashboard },
  { href: "/explore", label: "Khám phá", icon: Explore },
  { href: "/courses", label: "Khóa học", icon: Course },
  { href: "/roadmaps", label: "Lộ trình", icon: Roadmap },
  { href: "/practice", label: "Luyện tập", icon: Practice },
  { href: "/articles", label: "Bài viết", icon: Article },
  { href: "/workspace", label: "Nhóm học tập", icon: Group },
  { href: "/saved", label: "Đã lưu", icon: Saved },
  { href: "/purchases", label: "Khóa học đã mua", icon: Receipt },
  { href: "/my-certificates", label: "Chứng chỉ", icon: Certificate },
  { href: "/ai-tutor", label: "Trợ lý Tutor", icon: Tutor },
];
