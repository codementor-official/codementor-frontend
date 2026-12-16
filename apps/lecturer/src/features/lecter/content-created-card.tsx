"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon as ArrowRight, EyeIcon as Eye } from "@phosphor-icons/react/ssr";
import { Button, StatusBadge, buttonClassName } from "@codementor/ui";
import {
  CONTENT_STATUS_LABELS,
  CONTENT_STATUS_TONES,
  type ContentStatus,
} from "@codementor/types";
import { ContentDetailDrawer, type DetailKind } from "@/features/content-detail/content-detail";

/**
 * Kết quả của một lệnh ghi đã áp dụng, dạng thẻ có đường đi tiếp.
 *
 * Trước đây chỗ này là một dòng xám "Đã áp dụng: …" rồi người soạn phải tự mở danh sách bài đi
 * tìm. Bài vừa tạo thì Lecter biết id, nên chat đưa thẳng nút sang studio được.
 *
 * Ba ràng buộc của thẻ này, mỗi cái có lý do:
 *
 * - **Ảnh chụp, không đồng bộ.** Số test case ghi ở đây là số lúc lưu. Sửa trong studio xong quay
 *   lại chat thì con số cũ vẫn đứng nguyên, và đó là đúng: đây là lịch sử hội thoại, không phải
 *   một bảng điều khiển. Đồng bộ ngược lại nghĩa là mỗi thẻ cũ là một request mỗi lần mở hội
 *   thoại — đúng thứ vừa bỏ đi ở `SettledProposal`.
 * - **Route do frontend dựng từ id.** Model không bao giờ sinh URL; nó chỉ trả danh tính tài
 *   nguyên, và caller dựng `href`. Trang khác trong app cũng viết thẳng như vậy
 *   (`exercises/page.tsx:500`).
 * - **Không tự điều hướng.** Agent có thể đang chạy tiếp, và người soạn có thể muốn xem hết rồi
 *   mới mở. Bấm nút là hành động của họ.
 * - **Xem tại chỗ trước, studio sau.** Có `detail` thì nút "Xem" mở drawer chi tiết ngay trên
 *   hội thoại; studio mở ở tab mới từ drawer. Mẫu chứng chỉ không có drawer nên giữ link.
 */
export function ContentCreatedCard({
  title,
  href,
  kindLabel,
  lines,
  status,
  detail,
}: {
  title: string;
  /** "Khóa học", "Bài code"…: tiêu đề tự nó không nói thẻ dẫn sang loại nội dung nào. */
  kindLabel: string;
  /** Đường sang studio, do caller dựng — bài code và khóa học nằm ở hai route khác nhau. */
  href: string;
  lines?: string[];
  /** Chỉ đặt khi BIẾT chắc, đừng đoán: nội dung đã công khai mà gắn nhãn "Nháp" là nói sai. */
  status?: ContentStatus;
  /** Loại + id để xem chi tiết trong drawer. Vắng thì thẻ dẫn thẳng sang `href`. */
  detail?: { kind: DetailKind; id: string };
}) {
  const [viewing, setViewing] = useState(false);
  return (
    <section className="my-2 rounded-lg border border-border bg-card p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{kindLabel}</p>
          <h3 className="break-words text-sm font-semibold">{title}</h3>
        </div>
        {status && (
          <span className="shrink-0">
            <StatusBadge tone={CONTENT_STATUS_TONES[status]}>{CONTENT_STATUS_LABELS[status]}</StatusBadge>
          </span>
        )}
      </div>

      {lines && lines.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {lines.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex justify-end">
        {detail ? (
          <Button onClick={() => setViewing(true)}>
            <Eye aria-hidden="true" className="size-4" />
            Xem
          </Button>
        ) : (
          <Link className={buttonClassName()} href={href}>
            Mở Studio
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        )}
      </div>
      {detail && (
        <ContentDetailDrawer
          onClose={() => setViewing(false)}
          target={viewing ? { ...detail, title } : null}
        />
      )}
    </section>
  );
}
