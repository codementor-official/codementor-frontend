import Image from "next/image";
import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import s from "./landing.module.css";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className={s.hero}>
      <div className={s.wrap}>
        <h1 id="hero-title" className={s.display}>
          Học lập&nbsp;trình bằng code&nbsp;thật, được chấm từng&nbsp;test.
        </h1>
        <p className={s.lede}>
          Trình chấm chạy code của bạn với từng test, 8 ngôn ngữ ngay trên trình duyệt. Bí thì trợ lý AI Codey chỉ
          chỗ cần xem lại — không đưa lời giải.
        </p>
        <div className={s.heroActions}>
          <Link href="/signup" className={s.primary}>
            Bắt đầu học miễn phí
          </Link>
          <a href="#nen-tang" className={s.quiet}>
            Khám phá nền tảng <CaretRightIcon aria-hidden className="size-4" />
          </a>
        </div>
      </div>

      {/* Real capture of /solve (2026-12-11): a buggy attempt, the judge's verdicts, Codey's reply. */}
      <div className={s.stage}>
        <div className={s.plane}>
          <figure className={s.shot}>
            <Image
              quality={90}
              src="/landing/hero-run.webp"
              width={2142}
              height={1270}
              priority
              sizes="(min-width: 1280px) 1120px, 165vw"
              alt="Màn hình làm bài của CodeMentor: code Python của người học cho bài tìm kiếm nhị phân, kết quả chạy 2 trên 4 test đạt, và Codey giải thích lỗi ở điều kiện dừng vòng lặp, gợi hướng sửa mà không viết lời giải."
            />
          </figure>
        </div>
      </div>
      <div className={s.wrap}>
        <p className={`${s.meta} ${s.provenance}`}>
          <i aria-hidden />
          Ảnh chụp thật từ màn hình làm bài: lần chạy đạt 2/4 test, và Codey giải thích vì sao mà không viết lời giải hộ.
        </p>
      </div>
    </section>
  );
}
