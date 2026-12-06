"use client";

import { useEffect, useState } from "react";
import { apiErrorMessage } from "@codementor/api-client";
import type { PriceReview, PriceReviewSide } from "@codementor/types";
import { formatVndPrice, StatusBadge } from "@codementor/ui";
import { useAdminApi } from "@/features/auth/admin-api";
import { moderationApi } from "@/lib/api";

/** Giảm từ mức này trở lên thì nói thẳng ra: đó là chỗ hay lọt khi đổi giá niêm yết. */
const DEEP_DISCOUNT = 50;

function describe(side: PriceReviewSide, now: number) {
  const promotion = side.promotion;
  const percent = promotion ? Math.round((1 - promotion.salePriceVnd / side.listPriceVnd) * 100) : null;
  const state = !promotion ? null
    : !promotion.isActive ? "Tạm dừng"
    : new Date(promotion.endsAt).getTime() <= now ? "Đã hết hạn"
    : new Date(promotion.startsAt).getTime() > now ? "Sắp diễn ra"
    : "Đang áp dụng";
  const day = (value: string) => new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
  return {
    list: formatVndPrice(side.listPriceVnd),
    sale: promotion ? formatVndPrice(promotion.salePriceVnd) : "Không có",
    percent: percent === null ? "—" : `${percent}%`,
    pays: formatVndPrice(promotion && state === "Đang áp dụng" ? promotion.salePriceVnd : side.listPriceVnd),
    label: promotion?.label ?? "—",
    period: promotion ? `${day(promotion.startsAt)} – ${day(promotion.endsAt)}` : "—",
    state: state ?? "—",
    percentValue: percent ?? 0,
  };
}

const ROWS = [
  ["list", "Giá niêm yết"],
  ["sale", "Giá ưu đãi"],
  ["percent", "Mức giảm"],
  ["pays", "Học viên trả lúc này"],
  ["label", "Chương trình"],
  ["period", "Lịch ưu đãi"],
  ["state", "Trạng thái ưu đãi"],
] as const;

/** So cấu hình đang công khai với cấu hình sau khi duyệt; chỉ dòng đổi mới được tô. */
export function PriceReviewPanel({ courseId, standalone = false }: { courseId: string; standalone?: boolean }) {
  const request = useAdminApi();
  const [review, setReview] = useState<PriceReview | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    setReview(undefined);
    setError("");
    moderationApi
      .detail<PriceReview | null>(request, "pricing", courseId)
      .then((result) => !cancelled && setReview(result ?? null))
      .catch((cause: unknown) => !cancelled && setError(apiErrorMessage(cause)));
    return () => {
      cancelled = true;
    };
  }, [request, courseId]);

  if (error) return <p className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">Không đọc được thay đổi giá: {error}</p>;
  if (review === undefined) return standalone ? <p className="py-6 text-sm text-muted-foreground">Đang tải thay đổi giá…</p> : null;
  if (review === null) return standalone ? <p className="py-6 text-sm text-muted-foreground">Đề xuất này đã được xử lý hoặc đã rút.</p> : null;

  const before = describe(review.current, now);
  const after = describe(review.proposed, now);
  const listDelta = review.current.listPriceVnd > 0
    ? Math.round((review.proposed.listPriceVnd / review.current.listPriceVnd - 1) * 100)
    : 0;
  return (
    <section aria-label="Thay đổi giá và ưu đãi" className="mb-4 overflow-hidden rounded-lg border-2 border-primary/60">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-primary/10 px-3 py-2">
        <h3 className="text-xs font-bold tracking-wide uppercase">Thay đổi giá &amp; ưu đãi</h3>
        {after.percentValue >= DEEP_DISCOUNT && <StatusBadge tone="danger">Giảm sâu {after.percent}</StatusBadge>}
      </div>
      <table className="w-full table-fixed text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th className="w-[30%] px-3 py-2 font-medium" scope="col"><span className="sr-only">Mục</span></th>
            <th className="px-3 py-2 font-medium" scope="col">Đang công khai</th>
            <th className="px-3 py-2 font-medium" scope="col">Sau khi duyệt</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {ROWS.map(([key, label]) => {
            const changed = before[key] !== after[key];
            return (
              <tr className={changed ? "bg-primary/5" : undefined} data-changed={changed || undefined} key={key}>
                <th className="px-3 py-2 font-medium text-muted-foreground" scope="row">{label}</th>
                <td className={`px-3 py-2 break-words ${changed ? "text-muted-foreground line-through" : ""}`}>{before[key]}</td>
                <td className="px-3 py-2 break-words">
                  {changed ? <strong className="rounded bg-primary/15 px-1.5 py-0.5 text-primary">{after[key]}</strong> : <span className="text-muted-foreground">không đổi</span>}
                  {key === "list" && changed && listDelta !== 0 && <span className="ml-2 text-xs font-semibold">{listDelta > 0 ? "+" : ""}{listDelta}%</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {review.courseStatus === "pending_review" && review.current.listPriceVnd !== review.proposed.listPriceVnd && (
        <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">Duyệt khoá học sẽ áp dụng luôn cấu hình giá này. Từ chối hoặc yêu cầu sửa khoá thì giá mới trở lại làm nháp của giảng viên, đi cùng lần gửi duyệt sau.</p>
      )}
    </section>
  );
}
