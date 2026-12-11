"use client";

import Link from "next/link";
import { SidebarSimpleIcon as PanelLeftClose, SidebarSimpleIcon as PanelLeftOpen, XIcon as X } from "@phosphor-icons/react/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";

export interface AppNavItem {
  href: string;
  label: string;
  icon: PhosphorIcon;
  /**
   * Số việc đang chờ ở màn hình đó. `0` hoặc bỏ trống thì không vẽ gì.
   *
   * Chỉ dùng cho thứ CÓ NGƯỜI PHẢI XỬ LÝ, không phải để khoe kích cỡ dữ liệu: một con
   * số đỏ trên mọi mục là một con số đỏ không ai còn nhìn.
   */
  badge?: number;
}

/** `label` omitted renders an ungrouped run of links — what a flat nav wants. */
export interface AppNavGroup {
  label?: string;
  items: AppNavItem[];
}

export interface AppSidebarProps {
  groups: AppNavGroup[];
  /**
   * Số việc đang chờ theo `href`. Truyền riêng chứ không nhét vào `groups`: danh sách
   * điều hướng là hằng số khai một lần, còn con số thì đổi mỗi lần tải lại.
   */
  badges?: Record<string, number>;
  /**
   * `usePathname()`. Khớp theo tiền tố, nên /courses/123/studio vẫn làm sáng "Khóa học".
   * Khi nhiều mục cùng khớp — /moderation và /moderation/exercises — chỉ mục KHỚP DÀI
   * NHẤT sáng: làm sáng cả hai thì thanh bên nói người dùng đang ở hai chỗ cùng lúc.
   */
  activePath: string;
  collapsed?: boolean;
  /** Absent hides the collapse control — a sidebar with no width to give. */
  onToggle?: () => void;
  /** Logo/wordmark block at the top. */
  brand?: ReactNode;
  /** Account block in the footer row, left of the collapse toggle. */
  footer?: ReactNode;
  /** Set for the mobile drawer copy: full height, always expanded, closeable. */
  mobile?: boolean;
  onClose?: () => void;
  ariaLabel?: string;
}

/**
 * The one sidebar all three applications render.
 *
 * They had three: same links-with-icons rail, three widths, three active-state colours,
 * and a collapse control that lived in the sidebar in one app and in the topbar in the
 * other two. Colours come from the `--sidebar*` tokens, so each application still looks
 * like itself without owning a copy of the markup.
 */
export function AppSidebar({
  groups,
  badges,
  activePath,
  collapsed = false,
  onToggle,
  brand,
  footer,
  mobile = false,
  onClose,
  ariaLabel = "Điều hướng",
}: AppSidebarProps) {
  // The drawer copy is never collapsed: it is already an explicit, temporary surface.
  const narrow = collapsed && !mobile;

  // Mục đang đứng: trong các mục khớp tiền tố, lấy đường dẫn dài nhất.
  const links = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  const activeHref = groups
    .flatMap((group) => group.items)
    .map((item) => item.href)
    .filter((href) => activePath === href || activePath.startsWith(href + "/"))
    .sort((left, right) => right.length - left.length)[0];

  // The current-page background is one indicator that slides to the new link on navigation,
  // instead of one row going dark while another lights up. It is placed by measuring the link;
  // until then (server render) the link paints its own background.
  const place = (animate: boolean) => {
    const box = links.current;
    const mark = indicator.current;
    if (!box || !mark) return;
    const link = box.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!link) {
      mark.style.opacity = "0";
      return;
    }
    mark.style.transitionDuration = animate ? "" : "0s";
    mark.style.opacity = "1";
    mark.style.transform = `translateY(${link.offsetTop}px)`;
    box.dataset.indicator = "ready";
  };
  useLayoutEffect(() => {
    place(placed.current);
    placed.current = true;
  }, [activeHref, narrow]);
  // Collapsing swaps group headings for dividers, which moves every link: follow without a slide.
  useLayoutEffect(() => {
    const box = links.current;
    if (!box) return;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      aria-label={ariaLabel}
      // Collapse and expand animate the width; the content column beside it follows.
      className={`shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground ${
        mobile ? "flex h-full w-60" : `hidden transition-[width] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none md:flex ${narrow ? "w-16" : "w-60"}`
      }`}
    >
      <div
        className={`flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border ${
          narrow ? "justify-center px-0" : "px-3"
        }`}
      >
        {brand}
        {mobile && onClose && (
          <button
            aria-label="Đóng menu"
            className="ml-auto flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      <div ref={links} className="group/nav relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
        <span
          ref={indicator}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-2 left-2 h-9 rounded-md bg-sidebar-accent opacity-0 transition-transform duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        />
        {groups.map((group, index) => (
          <section className="mb-3 last:mb-0" key={group.label ?? index}>
            {group.label &&
              (narrow ? (
                <div aria-hidden="true" className="mx-auto mb-1.5 h-px w-5 bg-sidebar-border" />
              ) : (
                <h2 className="mb-1 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </h2>
              ))}
            <nav aria-label={group.label} className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = item.href === activeHref;
                const Icon = item.icon;
                const badge = badges?.[item.href] ?? item.badge ?? 0;
                return (
                  <Link
                    aria-current={active ? "page" : undefined}
                    // The icon keeps (almost) its place while the width animates: a fixed left
                    // inset in both states, 14px when narrow (centred in 48px), 10px when wide.
                    className={`relative flex h-9 items-center gap-2.5 overflow-hidden rounded-md text-sm whitespace-nowrap transition-[padding,color,background-color] duration-200 ${
                      narrow ? "pl-3.5" : "px-2.5"
                    } ${
                      active
                        ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground group-data-[indicator=ready]/nav:bg-transparent"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    }`}
                    href={item.href}
                    key={item.href}
                    onClick={onClose}
                    title={narrow ? item.label : undefined}
                  >
                    {/* Same colour as the label: muted at rest, ink when current. The glyph's orange
                        detail is always on (icons.tsx). */}
                    <Icon aria-hidden="true" className="size-5 shrink-0" />
                    {/* Labels return once the rail has widened a little, instead of popping in clipped. */}
                    {!narrow && <span className="truncate motion-safe:animate-[fade-in_160ms_ease-out_80ms_backwards]">{item.label}</span>}
                    {badge > 0 &&
                      (narrow ? (
                        // Thu gọn thì không còn chỗ cho con số — chấm cam ở góc biểu tượng
                        // vẫn nói được "có việc", và đó là phần quan trọng hơn.
                        <span
                          aria-label={`${badge} mục đang chờ`}
                          className="notification-badge absolute top-1.5 right-2.5 size-2 rounded-full"
                        />
                      ) : (
                        <span className="notification-badge ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-2xs font-bold">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      ))}
                  </Link>
                );
              })}
            </nav>
          </section>
        ))}
      </div>

      {(footer || onToggle) && (
        <div
          className={`flex shrink-0 items-center gap-2 border-t border-sidebar-border p-2 ${
            narrow ? "flex-col" : ""
          }`}
        >
          {footer}
          {/* The collapse control belongs next to the thing it collapses. In the topbar it
            * read as a control over the page, and the page is not what moves. */}
          {onToggle && !mobile && (
            <button
              aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              onClick={onToggle}
              title={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              type="button"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-4.5" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="size-4.5" />
              )}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
