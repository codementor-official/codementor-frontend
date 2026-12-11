"use client";

import Link from "next/link";
import { useRef } from "react";
import { ListIcon } from "@phosphor-icons/react/ssr";
import s from "./landing.module.css";

/**
 * A native popover: Esc and a tap outside close it for free. Choosing an anchor closes it
 * too, so the menu never covers the section the visitor just jumped to.
 */
export function MobileMenu({ items }: { items: { label: string; href: string }[] }) {
  const panel = useRef<HTMLElement>(null);
  const close = () => panel.current?.hidePopover();
  return (
    <div className={s.menu}>
      <button type="button" popoverTarget="landing-menu" aria-label="Mở menu" className={s.menuButton}>
        <ListIcon aria-hidden className="size-5" />
      </button>
      <nav id="landing-menu" ref={panel} popover="auto" aria-label="Điều hướng trên di động" className={s.menuPanel}>
        {items.map((item) => (
          <a key={item.href} href={item.href} onClick={close}>
            {item.label}
          </a>
        ))}
        <Link href="/login" onClick={close}>
          Đăng nhập
        </Link>
        <Link href="/signup" className={s.primary} onClick={close}>
          Bắt đầu học miễn phí
        </Link>
      </nav>
    </div>
  );
}
