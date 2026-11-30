"use client";

import { useState } from "react";
import { TrashIcon as Trash2, WarningIcon as TriangleAlert } from "@phosphor-icons/react/ssr";
import { Button, Modal } from "@codementor/ui";
import { describeApiError } from "@/features/lecter/proposal-card";
import type { ReferencedItem, UsageBlocker } from "@/lib/api";

export interface DeleteReferences {
  blockers: UsageBlocker[];
  /** Danh sách cụ thể (lộ trình/khoá học đang dùng) — chỉ để người dùng biết phải gỡ ở đâu. */
  items?: ReferencedItem[];
}

/**
 * Hỏi backend xem còn gì chặn xoá. Trả câu lỗi khi không xoá được, `null` khi xoá được.
 *
 * Gọi references thất bại thì coi là KHÔNG xoá được: trước đây lỗi mạng bị coi như "không có
 * tham chiếu" và hộp thoại vẫn mời xoá.
 */
export async function checkDeletable(load: () => Promise<DeleteReferences>): Promise<string | null> {
  try {
    const { blockers } = await load();
    return blockers.length > 0 ? blockerSentence(blockers) : null;
  } catch (cause) {
    return `Không kiểm tra được dữ liệu đang dùng mục này, nên chưa thể xoá. ${describeApiError(cause)}`;
  }
}

function blockerSentence(blockers: UsageBlocker[]): string {
  return `Không xoá được vì còn ${blockers.map((b) => `${b.count} ${b.label}`).join(", ")}.`;
}

/**
 * Nút "Xóa" có kiểm trước. Mở hộp thoại sau khi hỏi backend: còn gì chặn thì liệt kê và chỉ
 * cho "Đóng", không còn gì thì mới cho xác nhận.
 */
export function GuardedDeleteButton({
  noun,
  busy,
  confirmText,
  itemsHeading,
  loadReferences,
  onRemove,
}: {
  /** "khóa học", "bài code", "lộ trình" */
  noun: string;
  busy: boolean;
  confirmText: string;
  itemsHeading?: string;
  loadReferences: () => Promise<DeleteReferences>;
  onRemove: () => void;
}) {
  const [checking, setChecking] = useState(false);
  const [state, setState] = useState<
    { kind: "closed" } | { kind: "ok" } | { kind: "blocked"; reason: string; items: ReferencedItem[] }
  >({ kind: "closed" });

  const handleOpen = async () => {
    setChecking(true);
    let items: ReferencedItem[] = [];
    const reason = await checkDeletable(async () => {
      const refs = await loadReferences();
      items = refs.items ?? [];
      return refs;
    });
    setState(reason ? { kind: "blocked", reason, items } : { kind: "ok" });
    setChecking(false);
  };
  const close = () => setState({ kind: "closed" });

  return (
    <>
      <Button disabled={busy || checking} onClick={handleOpen} type="button" variant="danger">
        <Trash2 aria-hidden="true" className="size-4" /> {checking ? "Đang kiểm tra..." : "Xóa"}
      </Button>
      <Modal
        footer={
          <div className="flex justify-end gap-2">
            {state.kind === "blocked" ? (
              <Button onClick={close} type="button" variant="outline">
                Đóng
              </Button>
            ) : (
              <>
                <Button onClick={close} type="button" variant="outline">
                  Huỷ
                </Button>
                <Button
                  onClick={() => {
                    close();
                    onRemove();
                  }}
                  type="button"
                  variant="danger"
                >
                  Xoá {noun}
                </Button>
              </>
            )}
          </div>
        }
        onClose={close}
        open={state.kind !== "closed"}
        title={state.kind === "blocked" ? `Không thể xóa ${noun}` : `Xóa ${noun} này?`}
        width="sm"
      >
        {state.kind === "blocked" ? (
          <div className="space-y-4">
            <p className="flex items-start gap-2.5 text-sm text-destructive">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                {state.reason} Nếu không muốn hiển thị nữa, hãy gỡ nội dung (lưu trữ) thay vì xoá.
              </span>
            </p>
            {state.items.length > 0 && (
              <>
                {itemsHeading && <p className="text-sm text-muted-foreground">{itemsHeading}</p>}
                <ul className="grid gap-2">
                  {state.items.map((r) => (
                    <li className="flex flex-col gap-0.5 rounded-md border p-3" key={r.id}>
                      <span className="text-sm font-medium">{r.title}</span>
                      <span className="text-xs text-muted-foreground">/{r.slug}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : (
          <p className="flex items-start gap-2.5 text-sm text-muted-foreground">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
            <span>{confirmText}</span>
          </p>
        )}
      </Modal>
    </>
  );
}
