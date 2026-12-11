import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { formatVndPrice } from "@codementor/ui";
import type { CourseSummary } from "@/types/catalogue";
import { LEVEL_OPTIONS } from "@/lib/catalogue/level";
import { FEATURED_COURSE_SLUGS, pickFeatured } from "./data";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

const levelLabel = (level: string) => LEVEL_OPTIONS.find((o) => o.value === level)?.label;
/** The platform's house account: shown on every course, so it tells the visitor nothing. */
const HOUSE_AUTHOR = "Codementor Lecturer";

function CourseRow({ course }: { course: CourseSummary }) {
  const price = course.priceVnd ?? null;
  const discounted = price !== null && course.listPriceVnd != null && course.listPriceVnd > price;
  const topics = (course.topics ?? []).slice(0, 3).map((t) => t.name);
  const author = course.authorName && course.authorName !== HOUSE_AUTHOR ? course.authorName : null;
  return (
    <li>
      <Link href={`/courses/${course.id}`} className={s.courseRow}>
        <span className={s.thumb}>
          {course.coverImageUrl && <Image src={course.coverImageUrl} alt="" fill sizes="160px" />}
        </span>
        {/* Title first for screen readers; the meta line is drawn above it. */}
        <span className={s.courseMain}>
          <b>{course.title}</b>
          <span className={`${s.meta} ${s.courseMeta}`}>
            {[levelLabel(course.level), `${course.totalLessons} bài học`, course.durationHours ? `${course.durationHours} giờ` : null, author]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {topics.length > 0 && <span className={s.courseTopics}>{topics.join(" · ")}</span>}
        </span>
        {price !== null && (
          <span className={s.coursePrice}>
            {discounted && <s>{formatVndPrice(course.listPriceVnd!)}</s>}
            <strong>{formatVndPrice(price)}</strong>
          </span>
        )}
      </Link>
    </li>
  );
}

/** `courses === null` means the public catalogue could not be reached. */
export function FeaturedCourses({ courses }: { courses: CourseSummary[] | null }) {
  const picks = courses ? pickFeatured(courses, FEATURED_COURSE_SLUGS, 4) : [];
  const free = courses?.filter((c) => c.priceVnd === 0).length ?? 0;
  return (
    <section id="khoa-hoc" aria-labelledby="courses-title" className={s.section}>
      <div className={s.wrap}>
        <div className={s.headRow}>
          <div className={s.head}>
            <Reveal as="h2" variant="mask" id="courses-title" className={s.h2}>
              Khóa học do giảng viên biên soạn.
            </Reveal>
            {courses && courses.length > 0 && (
              <p className={s.lede}>
                Từ chưa có nền tới nâng cao; {free} trên {courses.length} khóa học miễn phí.
              </p>
            )}
          </div>
          {courses && courses.length > 0 && (
            <Link href="/courses" className={s.arrowLink}>
              Xem tất cả {courses.length} khóa học <ArrowRightIcon aria-hidden className="size-4" />
            </Link>
          )}
        </div>
        {courses === null ? (
          <p role="status" className={s.state}>
            Chưa tải được danh mục khóa học lúc này. <Link href="/courses">Mở trang khóa học</Link> để thử lại.
          </p>
        ) : picks.length === 0 ? (
          <p className={s.state}>Danh mục chưa có khóa học công khai.</p>
        ) : (
          <Reveal as="ul" variant="stagger" className={s.courseList}>
            {picks.map((course) => (
              <CourseRow key={course.id} course={course} />
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}
