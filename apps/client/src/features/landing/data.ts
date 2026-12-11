import type { PlanCatalog } from "@codementor/types";
import type { CourseSummary, RoadmapSummary } from "@/types/catalogue";

// Landing làm mới mỗi 5 phút từ các endpoint công khai: khóa học, lộ trình và gói nhóm học.
// Bài tập, chủ đề chi tiết và nhóm học đều cần phiên nên không có số liệu ở đây.
export const LANDING_REVALIDATE = 300;

/**
 * Khóa học và lộ trình được đưa lên landing. Chỉ là thứ tự ưu tiên: tên, giá, số bài luôn
 * đọc từ API, và slug nào không còn công khai thì phần tử kế tiếp của API lấp vào chỗ đó.
 * API chưa có cờ "nổi bật" nên danh sách nằm ở đây (quyết định 2026-12-11).
 */
export const FEATURED_COURSE_SLUGS = [
  "nhap-mon-lap-trinh-c-cs50",
  "javascript-cho-nguoi-moi",
  "cau-truc-du-lieu-giai-thuat-mit-6006",
  "react-tu-component-toi-ung-dung",
];
export const FEATURED_ROADMAP_SLUGS = [
  "lo-trinh-nhap-mon",
  "lo-trinh-frontend",
  "lo-trinh-backend-developer",
  "lo-trinh-cau-truc-du-lieu-giai-thuat",
  "lo-trinh-fullstack-javascript",
  "lo-trinh-frontend-nang-cao",
];

/** `null` nghĩa là gọi API thất bại (khác với danh sách rỗng): giao diện báo lỗi thay vì "chưa có". */
async function publicData<T>(path: string): Promise<T | null> {
  const base = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
  if (!base) return null;
  try {
    const res = await fetch(`${base}${path}`, { next: { revalidate: LANDING_REVALIDATE } });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: T };
    return body.data ?? null;
  } catch {
    // Landing không được sập vì gateway chậm: phần thiếu dữ liệu tự hiện trạng thái lỗi.
    return null;
  }
}

export async function loadLanding() {
  const [courses, roadmaps, plans] = await Promise.all([
    publicData<{ items: CourseSummary[] }>("/courses?limit=100"),
    publicData<{ items: RoadmapSummary[] }>("/roadmaps?limit=100"),
    publicData<PlanCatalog>("/workspace-billing/plans"),
  ]);
  return {
    courses: courses ? courses.items : null,
    roadmaps: roadmaps ? roadmaps.items : null,
    plans: plans && plans.plans.length > 0 ? plans : null,
  };
}

export type LandingData = Awaited<ReturnType<typeof loadLanding>>;

/** Phần tử theo thứ tự `slugs` trước, rồi lấp bằng phần còn lại theo thứ tự API, tối đa `count`. */
export function pickFeatured<T extends { slug: string }>(items: T[], slugs: string[], count: number): T[] {
  const bySlug = new Map(items.map((item) => [item.slug, item]));
  const picked = slugs.flatMap((slug) => bySlug.get(slug) ?? []);
  const rest = items.filter((item) => !slugs.includes(item.slug));
  return [...picked, ...rest].slice(0, count);
}

/** Cùng nhãn và thứ tự với bộ lọc chủ đề ở trang /courses. */
export const CATEGORY_LABELS: Record<string, string> = {
  foundations: "Nền tảng",
  web: "Web & JavaScript",
  systems: "Hệ thống",
  database: "Cơ sở dữ liệu",
  algorithms: "Thuật toán",
  data_ai: "Dữ liệu & AI",
};

export interface TopicCategory {
  key: string;
  label: string;
  courseCount: number;
  topics: string[];
  /** `/courses?topics=` lọc khóa có ÍT NHẤT một chủ đề trong danh sách — đúng bằng courseCount. */
  href: string;
}

/** Nhóm chủ đề thật của các khóa đang công khai, theo `category` của từng chủ đề. */
export function topicCategories(courses: CourseSummary[]): TopicCategory[] {
  const groups = new Map<string, { ids: Set<string>; names: Set<string>; courses: Set<string> }>();
  for (const course of courses) {
    for (const topic of course.topics ?? []) {
      if (!CATEGORY_LABELS[topic.category]) continue;
      const group = groups.get(topic.category) ?? { ids: new Set(), names: new Set(), courses: new Set() };
      group.ids.add(topic.id);
      group.names.add(topic.name);
      group.courses.add(course.id);
      groups.set(topic.category, group);
    }
  }
  return Object.keys(CATEGORY_LABELS)
    .filter((key) => groups.has(key))
    .map((key) => {
      const group = groups.get(key)!;
      return {
        key,
        label: CATEGORY_LABELS[key],
        courseCount: group.courses.size,
        topics: [...group.names],
        href: `/courses?topics=${[...group.ids].join(",")}`,
      };
    });
}

const LEVEL_ORDER = ["none", "basic", "intermediate", "experienced"];

/** Lộ trình xếp theo trình độ đầu vào; mỗi nhóm một bậc. Không suy ra thứ tự học giữa các lộ trình. */
export function roadmapsByLevel(roadmaps: RoadmapSummary[]) {
  return LEVEL_ORDER.map((level) => ({ level, roadmaps: roadmaps.filter((r) => r.level === level) })).filter(
    (stage) => stage.roadmaps.length > 0,
  );
}
