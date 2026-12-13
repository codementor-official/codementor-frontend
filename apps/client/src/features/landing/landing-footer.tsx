import Link from "next/link";
import { roleHomes } from "@/lib/env";
import { LandingLogo } from "./landing-header";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

export function LandingFooter() {
  const groups = [
    { title: "Học tập", links: [["Khóa học", "/courses"], ["Lộ trình", "/roadmaps"], ["Luyện tập", "/practice"], ["Bài viết", "/articles"]] },
    { title: "Cộng đồng", links: [["Nhóm học", "/workspace"], ["Gói nhóm học", "/workspace/pricing"], ["Trợ lý Tutor", "/ai-tutor"]] },
    { title: "Tài khoản", links: [["Đăng nhập", "/login"], ["Đăng ký", "/signup"], ["Khóa học đã mua", "/purchases"]] },
    ...(roleHomes.lecturerAppUrl ? [{ title: "Giảng dạy", links: [["Kênh giảng viên", roleHomes.lecturerAppUrl]] }] : []),
  ];
  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <Reveal variant="fade" className={s.footGrid}>
          <div>
            <LandingLogo />
            <p>Học lập trình bằng code thật, với trình chấm tự động và trợ lý gợi ý hướng đi.</p>
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-labelledby={`foot-${group.title}`}>
              <h2 id={`foot-${group.title}`}>{group.title}</h2>
              <ul>
                {group.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </Reveal>
        <div className={s.footBase}>
          <span>© {new Date().getFullYear()} CodeMentor</span>
          <span>Học tốt hơn – Lập trình tự tin hơn</span>
        </div>
      </div>
    </footer>
  );
}
