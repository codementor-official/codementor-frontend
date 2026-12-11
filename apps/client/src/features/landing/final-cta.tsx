"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

/** Same rule as /certificates/[code]: ten letters or digits. */
const CODE = /^[0-9A-Za-z]{10}$/;

function VerifyCertificate() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    const value = code.trim();
    if (!CODE.test(value)) return setError(true);
    router.push(`/certificates/${value}`);
  }
  return (
    <form className={s.verify} onSubmit={submit} noValidate>
      <label htmlFor="verify-code">Mỗi chứng chỉ CodeMentor có một mã riêng. Có mã? Kiểm tra ngay.</label>
      <div>
        <input
          id="verify-code"
          value={code}
          onChange={(e) => { setCode(e.target.value); setError(false); }}
          placeholder="Mã 10 ký tự"
          maxLength={10}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error || undefined}
          aria-describedby={error ? "verify-help verify-error" : "verify-help"}
        />
        <button type="submit" className={s.quiet}>Xác minh</button>
      </div>
      <p id="verify-help" className={s.verifyHelp}>Mã gồm đúng 10 chữ hoặc số.</p>
      {error && (
        <p id="verify-error" role="alert" className={s.verifyError}>
          <WarningCircleIcon aria-hidden className="size-4 shrink-0" /> Mã chưa đúng định dạng: cần đúng 10 chữ hoặc số.
        </p>
      )}
    </form>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="final-title" className={s.final}>
      <div className={s.wrap}>
        <Reveal as="h2" variant="mask" id="final-title" className={s.display}>Viết dòng code đầu&nbsp;tiên hôm&nbsp;nay.</Reveal>
        <Reveal delay={180}>
          <p className={s.lede}>Tạo tài khoản miễn phí, chọn một lộ trình và chạy bài đầu tiên ngay trong trình duyệt.</p>
          <div className={s.heroActions}>
            <Link href="/signup" className={s.primary}>Bắt đầu học miễn phí</Link>
            <Link href="/roadmaps" className={s.quiet}>Xem lộ trình</Link>
          </div>
        </Reveal>
        <VerifyCertificate />
      </div>
    </section>
  );
}
