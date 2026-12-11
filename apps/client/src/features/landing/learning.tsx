import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import type { RoadmapSummary } from "@/types/catalogue";
import { LEVEL_OPTIONS } from "@/lib/catalogue/level";
import { Parallax } from "@/components/motion/parallax";
import { FEATURED_ROADMAP_SLUGS, pickFeatured, roadmapsByLevel } from "./data";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

function Ladder({ roadmaps }: { roadmaps: RoadmapSummary[] | null }) {
  if (roadmaps === null) {
    return (
      <p role="status" className={s.state}>
        Chưa tải được danh sách lộ trình. <Link href="/roadmaps">Mở trang lộ trình</Link> để thử lại.
      </p>
    );
  }
  const stages = roadmapsByLevel(pickFeatured(roadmaps, FEATURED_ROADMAP_SLUGS, 6));
  if (stages.length === 0) return <p className={s.state}>Chưa có lộ trình công khai.</p>;
  return (
    <div>
      <Reveal variant="ladder" className={s.ladder}>
        {stages.map((stage) => (
          <div key={stage.level} className={s.rung}>
            <span>{LEVEL_OPTIONS.find((o) => o.value === stage.level)?.label}</span>
            <ul>
              {stage.roadmaps.map((r) => (
                <li key={r.id}>
                  <Link href={`/roadmaps/${r.id}`}>
                    <b>{r.title.replace(/^Lộ trình\s+/i, "")}</b>
                    {/* Totals stay on the roadmap page; here only what helps choose a level. */}
                    <small>
                      {[`${r.courseCount} khóa`, r.estimatedHours ? `${r.estimatedHours} giờ` : null, r.pricing?.totalVnd === 0 ? "Miễn phí" : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Reveal>
      <Link href="/roadmaps" className={s.arrowLink}>
        Tất cả lộ trình <ArrowRightIcon aria-hidden className="size-4" />
      </Link>
    </div>
  );
}

export function LearningExperience({ roadmaps }: { roadmaps: RoadmapSummary[] | null }) {
  return (
    <section id="lo-trinh" aria-labelledby="learn-title" className={s.section}>
      <div className={s.wrap}>
        <Reveal className={s.head}>
          <h2 id="learn-title" className={s.h2}>
            Biết học gì trước, và còn bao xa.
          </h2>
          <p className={s.lede}>Lộ trình xếp khóa theo trình độ đầu vào. Trong mỗi khóa, bài sau mở khi bạn xong bài trước.</p>
        </Reveal>
        <div className={s.learn}>
          <Ladder roadmaps={roadmaps} />
          <Reveal as="figure" variant="scale" delay={120}>
            <Parallax distance={56}>
              <div className={`${s.flatShot} ${s.fragment}`}>
                <Image
                  quality={90}
                  src="/landing/course-outline.webp"
                  width={1920}
                  height={1120}
                  sizes="990px"
                  alt="Trang khóa học Python cơ bản: trình độ chưa có nền, 4 chương, 16 bài học, 6 giờ; các bài sau khóa cho tới khi xong bài trước."
                />
              </div>
              <figcaption className={s.meta}>Chương trình một khóa học: bài nào mở, bài nào chờ bài trước.</figcaption>
            </Parallax>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
