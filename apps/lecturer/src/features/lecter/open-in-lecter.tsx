import Link from "next/link";
import { buttonClassName } from "@codementor/ui";
import { Lecter } from "@codementor/ui/icons";

/**
 * Nút ở header studio: mở `/lecter` trong tab mới với mục đang sửa được đính kèm sẵn (Composer đọc
 * `attach`, `attachId`, `attachTitle` từ URL). Tab mới để không làm mất bản nháp đang gõ ở studio.
 */
export function OpenInLecter({ kind, id, title }: { kind: "exercise" | "course"; id: string; title: string }) {
  const query = new URLSearchParams({ attach: kind, attachId: id, attachTitle: title });
  return (
    <Link className={buttonClassName("outline")} href={`/lecter?${query}`} rel="noopener" target="_blank">
      <Lecter aria-hidden="true" className="size-4" />
      Lecter
    </Link>
  );
}
