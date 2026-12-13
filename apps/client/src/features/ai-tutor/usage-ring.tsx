"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { api, type TutorUsage } from "@/lib/api";
import { usageTone } from "./usage-tone";

/** Phát khi một lượt hỏi kết thúc, để vòng tròn đọc lại số lượt (nó nằm ngoài TutorProvider). */
export const TUTOR_USAGE_CHANGED = "tutor:usage-changed";

const SIZE = 28;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Token riêng của đồng hồ lượt dùng (globals.css): ngoại lệ ba màu đèn giao thông của bảng màu.
const TONE = {
  ok: { stroke: "stroke-meter-ok", text: "text-meter-ok" },
  warn: { stroke: "stroke-meter-warn", text: "text-meter-warn" },
  danger: { stroke: "stroke-meter-danger", text: "text-meter-danger" },
} as const;

/** "07:00 ngày 14/12", luôn theo giờ Việt Nam dù máy người dùng đặt múi giờ nào. */
function resetLabel(iso: string): string {
  const at = new Date(iso);
  const timeZone = "Asia/Ho_Chi_Minh";
  const time = at.toLocaleTimeString("vi-VN", { timeZone, hour: "2-digit", minute: "2-digit" });
  // "vi-VN" in ngày/tháng bằng gạch ngang ("14-12"); en-GB cho đúng "14/12" người Việt quen đọc.
  const day = at.toLocaleDateString("en-GB", { timeZone, day: "2-digit", month: "2-digit" });
  return `${time} ngày ${day}`;
}

export function TutorUsageRing() {
  const [usage, setUsage] = useState<TutorUsage | null>(null);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const load = useCallback(() => {
    // Không đọc được (chưa đăng nhập, ai-service tạm lỗi) thì ẩn vòng tròn thay vì báo lỗi.
    api.tutor.usage().then(setUsage, () => setUsage(null));
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(TUTOR_USAGE_CHANGED, load);
    window.addEventListener("focus", load);
    return () => {
      window.removeEventListener(TUTOR_USAGE_CHANGED, load);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!usage) return null;
  const { used, limit, resetsAt } = usage;
  const left = Math.max(0, limit - used);
  const tone = TONE[usageTone(used, limit)];
  const progress = limit > 0 ? Math.min(1, used / limit) : 1;

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Lượt hỏi Trợ lý Tutor hôm nay: đã dùng ${used} trên ${limit}`}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface hover:bg-border-soft"
      >
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90" aria-hidden>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-border" />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            className={`${tone.stroke} transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none`}
          />
        </svg>
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Lượt hỏi Trợ lý Tutor"
          className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-border bg-surface p-4 shadow-lg"
        >
          <p className="text-sm font-semibold text-navy">Lượt hỏi hôm nay</p>
          <p className="mt-2 text-2xl font-bold text-navy">
            <span className={tone.text}>{used}</span>
            <span className="text-base font-medium text-text-muted"> / {limit} lượt</span>
          </p>
          <p className="mt-1 text-sm text-text-muted">
            {left > 0 ? `Còn ${left} lượt hỏi.` : "Bạn đã dùng hết lượt hỏi hôm nay."}
          </p>
          <p className="mt-3 border-t border-border-soft pt-3 text-xs text-text-muted">
            Làm mới lúc {resetLabel(resetsAt)} (giờ Việt Nam). Mỗi câu hỏi tính một lượt.
          </p>
        </div>
      )}
    </div>
  );
}
