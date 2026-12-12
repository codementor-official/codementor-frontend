"use client";

import { useState } from "react";
import { ApiClientError } from "@codementor/api-client";
import { useToast } from "@codementor/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api";

/** Permanent delete, shared by Settings and the archived list: the owner types the group name. */
export function DeleteGroupDialog({
  group,
  onClose,
  onDeleted,
}: {
  group: { slug: string; name: string } | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const toast = useToast();
  const [typed, setTyped] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const matches = typed.trim() === group?.name.trim();

  const close = () => {
    setTyped("");
    setAttempted(false);
    onClose();
  };
  const confirm = async () => {
    if (!group || pending) return;
    if (!matches) {
      setAttempted(true);
      return;
    }
    setPending(true);
    try {
      await api.workspaces.remove(group.slug);
      toast.success(`Đã xoá vĩnh viễn nhóm “${group.name}”`);
      close();
      onDeleted();
    } catch (cause) {
      toast.error(cause instanceof ApiClientError ? cause.message : "Không thể xoá nhóm. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  };

  return (
    <ConfirmDialog
      open={group !== null}
      onClose={close}
      onConfirm={() => void confirm()}
      title="Xoá vĩnh viễn nhóm học tập?"
      confirmLabel={pending ? "Đang xoá…" : "Xoá vĩnh viễn"}
      message={
        <>
          Toàn bộ thành viên, tài liệu, bài tập nhóm, bài giao, tin nhắn và lịch sử hoạt động của{" "}
          <span className="font-semibold text-navy">{group?.name}</span> sẽ bị xoá và{" "}
          <strong>không thể khôi phục</strong>. Thành viên sẽ mất quyền truy cập ngay.
        </>
      }
    >
      <label htmlFor="delete-group-name" className="block text-xs font-semibold text-navy">
        Nhập tên nhóm để xác nhận
      </label>
      <input
        id="delete-group-name"
        autoFocus
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") void confirm();
        }}
        placeholder={group?.name}
        aria-invalid={attempted && !matches}
        aria-describedby={attempted && !matches ? "delete-group-name-error" : undefined}
        className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-navy"
      />
      {attempted && !matches && (
        <p id="delete-group-name-error" className="mt-1 text-xs text-primary">
          Tên nhóm chưa khớp.
        </p>
      )}
    </ConfirmDialog>
  );
}
