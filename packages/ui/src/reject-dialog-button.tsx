"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "./button";
import { reason as reasonRule } from "@codementor/utils";
import { Modal } from "./modal";
import { ReasonField } from "./reason-field";
import { Select, type SelectOption } from "./select";

/**
 * Một nút xử lý từ chối duy nhất: một hộp thoại chọn loại quyết định (khi có từ hai loại
 * trở lên) rồi nhập lý do. Thay cho hai nút riêng cộng ô
 * lý do luôn hiện trên màn hình — cùng hình dạng với `ReasonButton`, chỉ thêm một `Select`
 * phía trên ô nhập.
 */
export function RejectDialogButton({
  onConfirm,
  title,
  description,
  decisions,
  placeholder,
  children,
  variant = "ghost",
  ...buttonProps
}: {
  onConfirm: (decision: string, reason: string) => void | Promise<unknown>;
  title: string;
  description?: ReactNode;
  /** Các loại quyết định để chọn. Chỉ một loại thì không hiện ô chọn. */
  decisions: SelectOption[];
  placeholder?: string;
  children: ReactNode;
} & Omit<ComponentProps<typeof Button>, "onClick" | "children">) {
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [decision, setDecision] = useState(decisions[0]?.value ?? "");
  const [reason, setReason] = useState("");
  const [attempted, setAttempted] = useState(false);
  const fieldId = useId();
  const trimmed = reason.trim();

  const close = () => {
    if (running) return;
    setOpen(false);
    setReason("");
    setAttempted(false);
    setDecision(decisions[0]?.value ?? "");
  };

  return (
    <>
      <Button {...buttonProps} onClick={() => setOpen(true)} variant={variant}>
        {children}
      </Button>

      <Modal
        footer={
          <div className="flex justify-end gap-2">
            <Button disabled={running} onClick={close} type="button" variant="outline">
              Huỷ
            </Button>
            <Button
              disabled={running}
              onClick={async () => {
                // Không khoá nút theo lỗi: bấm thì lỗi hiện ra dưới ô, rồi dừng ở đó.
                setAttempted(true);
                if (reasonRule(reason)) return;
                setRunning(true);
                try {
                  await onConfirm(decision, trimmed);
                  setOpen(false);
                  setReason("");
                  setAttempted(false);
                  setDecision(decisions[0]?.value ?? "");
                } finally {
                  setRunning(false);
                }
              }}
              type="button"
              variant="danger"
            >
              {running ? "Đang xử lý…" : "Xác nhận"}
            </Button>
          </div>
        }
        onClose={close}
        open={open}
        title={title}
        width="sm"
      >
        {description ? <p className="mb-3 text-sm text-muted-foreground">{description}</p> : null}
        {decisions.length > 1 ? (
          <Select
            className="mb-3 w-full"
            label="Loại xử lý"
            onChange={setDecision}
            options={decisions}
            value={decision}
          />
        ) : null}
        <ReasonField
          autoFocus
          id={fieldId}
          onChange={setReason}
          placeholder={placeholder}
          showError={attempted}
          value={reason}
        />
      </Modal>
    </>
  );
}
