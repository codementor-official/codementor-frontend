import type { CoursePromotionRequest } from "@codementor/types";
import { vnd } from "./api";

/**
 * Giá đề xuất còn chờ Admin, đặt ngay dưới giá đang công khai: thiếu dòng này thì giá cũ
 * trông như giá vừa lưu không ăn.
 */
export function PendingPrice({
  pendingPriceVnd,
  request,
}: {
  pendingPriceVnd: number | null | undefined;
  request: CoursePromotionRequest | null | undefined;
}) {
  if (pendingPriceVnd == null) return null;
  const sale =
    request?.status === "pending" && request.requiresPriceApproval && request.action === "upsert"
      ? request.salePriceVnd
      : null;
  return (
    <p className="mt-1 text-xs text-warning">
      Giá sau khi thay đổi: <strong>{vnd(pendingPriceVnd)}</strong>
      {sale != null && <>, ưu đãi <strong>{vnd(sale)}</strong></>} · chưa được Admin duyệt
    </p>
  );
}
