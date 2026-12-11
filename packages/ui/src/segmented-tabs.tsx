"use client";

import { useLayoutEffect, useRef } from "react";

export interface SegmentedTabOption {
  value: string;
  label: string;
  count?: number;
}

export function SegmentedTabs({
  options,
  value,
  onChange,
  className = "",
}: {
  options: SegmentedTabOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  // The selected background is one shared indicator that slides to the chosen tab, so a switch
  // reads as a move rather than two tabs blinking. Its box is written straight to the element;
  // until it is placed (server render, no script) the selected tab paints its own background.
  const place = (animate: boolean) => {
    const box = list.current;
    const mark = indicator.current;
    if (!box || !mark) return;
    const tab = box.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!tab) {
      mark.style.opacity = "0";
      return;
    }
    mark.style.transitionDuration = animate ? "" : "0s";
    mark.style.opacity = "1";
    mark.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
    mark.style.width = `${tab.offsetWidth}px`;
    mark.style.height = `${tab.offsetHeight}px`;
    box.dataset.indicator = "ready";
  };

  useLayoutEffect(() => {
    place(placed.current);
    placed.current = true;
  }, [value, options]);

  // Wrapping onto a second row, or a resize, re-places it without a slide.
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={list}
      role="tablist"
      // Hết chỗ thì cả NÚT xuống hàng, không cuộn ngang (AGENTS.md, luật 4): cuộn ngang
      // giấu mất tab cuối trên điện thoại ("Yêu cầu r…" ở trang Doanh thu). `shrink-0` +
      // `whitespace-nowrap` ở từng nút giữ nhãn không bị bẻ giữa từ ("Thông\ntin").
      className={`group/tabs relative inline-flex max-w-full flex-wrap items-center gap-1 rounded-md border border-border bg-card p-1 ${className}`}
    >
      <span
        ref={indicator}
        aria-hidden="true"
        data-tab-indicator=""
        className="pointer-events-none absolute top-0 left-0 rounded-md bg-foreground opacity-0 transition-[transform,width,height] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
      />
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            // `min-w-[6.5rem]` + căn giữa: nhãn ngắn ("Xin gỡ") và nhãn dài ("Đã từ chối")
            // chiếm cùng một ô, nên bấm qua lại không làm các tab bên cạnh xê dịch.
            className={`relative inline-flex h-9 min-w-[6.5rem] shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              active
                ? "bg-foreground text-background group-data-[indicator=ready]/tabs:bg-transparent"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {opt.label}
            {/* Badge chỉ hiện khi CÓ việc, nhưng chỗ của nó thì luôn được giữ bằng
              * `min-w` ở nút — số 3 xuất hiện rồi biến mất không được kéo tab đi theo. */}
            {typeof opt.count === "number" && opt.count > 0 && (
              <span
                className={`rounded-full px-1.5 text-[10px] ${
                  active ? "bg-background/20 text-background" : "bg-muted text-muted-foreground"
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
