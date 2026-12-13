import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "./mobile-menu";
import s from "./landing.module.css";

export const LANDING_NAV = [
  { label: "Nền tảng", href: "#nen-tang" },
  { label: "Trợ lý AI", href: "#tro-ly" },
  { label: "Khóa học", href: "#khoa-hoc" },
  { label: "Lộ trình", href: "#lo-trinh" },
  { label: "Nhóm học", href: "#nhom-hoc" },
  { label: "Gói nhóm", href: "#bang-gia" },
];

/** The brand mark that matches the theme, and the two-tone wordmark. */
export function LandingLogo() {
  return (
    <Link href="/" aria-label="CodeMentor — trang chủ" className={s.logo}>
      <Image src="/brand-mark.png" alt="" width={30} height={30} priority className={s.markLight} />
      <Image src="/brand-mark-dark.png" alt="" width={30} height={30} priority className={s.markDark} />
      <b aria-hidden>
        Code<span>Mentor</span>
      </b>
    </Link>
  );
}

export function LandingHeader() {
  return (
    <header className={s.nav}>
      <div className={`${s.wrap} ${s.navInner}`}>
        <LandingLogo />
        <nav aria-label="Điều hướng trang chủ" className={s.navLinks}>
          {LANDING_NAV.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className={s.navEnd}>
          <Link href="/login" className={s.signIn}>
            Đăng nhập
          </Link>
          <Link href="/signup" className={s.primary}>
            Bắt đầu học
          </Link>
          <MobileMenu items={LANDING_NAV} />
        </div>
      </div>
    </header>
  );
}
