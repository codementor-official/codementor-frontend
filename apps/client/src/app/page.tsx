import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Assistants } from "@/features/landing/assistants";
import { loadLanding } from "@/features/landing/data";
import { Faq } from "@/features/landing/faq";
import { FeaturedCourses } from "@/features/landing/featured-courses";
import { FinalCta } from "@/features/landing/final-cta";
import { Groups } from "@/features/landing/groups";
import { Hero } from "@/features/landing/hero";
import { LandingFooter } from "@/features/landing/landing-footer";
import { LandingHeader } from "@/features/landing/landing-header";
import { LearningExperience } from "@/features/landing/learning";
import { PlatformLoop } from "@/features/landing/platform";
import { Pricing } from "@/features/landing/pricing";
import s from "@/features/landing/landing.module.css";

// Chỉ dữ liệu thật từ các endpoint công khai; phần nào không tải được tự báo lỗi. Phải là literal để Next đọc được.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "CodeMentor — Học lập trình bằng code thật",
  description:
    "Khóa học và lộ trình do giảng viên biên soạn, trình chấm 8 ngôn ngữ ngay trên trình duyệt, và Codey gợi ý chỗ cần xem lại thay vì đưa lời giải.",
};

// Designed for Vietnamese first: the face keeps stacked diacritics clean at display sizes.
const landingFont = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export default async function LandingPage() {
  const data = await loadLanding();
  return (
    <div className={`${landingFont.className} ${s.landing}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50">
        Bỏ qua tới nội dung
      </a>
      <LandingHeader />
      <main id="main">
        <Hero />
        <PlatformLoop />
        <Assistants />
        <FeaturedCourses courses={data.courses} />
        <LearningExperience roadmaps={data.roadmaps} />
        <Groups />
        <Pricing catalog={data.plans} />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
