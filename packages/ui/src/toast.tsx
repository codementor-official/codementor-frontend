"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EXIT_MS } from "./use-presence";
import { CheckCircleIcon as CheckCircle2, InfoIcon as Info, WarningIcon as TriangleAlert, XIcon as X } from "@phosphor-icons/react/ssr";

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

/** Đủ để đọc một câu, đủ ngắn để không che nội dung. Lỗi ở lâu hơn vì nó cần đọc kỹ. */
const LIFETIME: Record<ToastTone, number> = { success: 3200, info: 4000, error: 6000 };

const TONES: Record<ToastTone, { className: string; icon: typeof Info }> = {
  success: { className: "border-success/40 bg-success/10 text-success", icon: CheckCircle2 },
  error: { className: "border-destructive/40 bg-destructive/10 text-destructive", icon: TriangleAlert },
  info: { className: "border-border bg-card text-foreground", icon: Info },
};

export interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/**
 * Kết quả của một thao tác, hiện rồi tự mất.
 *
 * Trước đây mỗi màn tự cắm một dải chữ dưới tiêu đề để báo "Đã lưu" hay "Thao tác thất
 * bại". Ba vấn đề, cái nào cũng thật: dải chữ đó đẩy nội dung xuống mỗi lần xuất hiện,
 * nó nằm ở đầu trang trong khi mắt người dùng đang ở chỗ vừa bấm, và nó không bao giờ tự
 * mất nên màn hình đọng lại thông báo của một việc đã xong từ lâu.
 *
 * Đây CHỈ dành cho thông báo trôi qua được. Trạng thái còn phải xử lý — danh sách tải
 * hỏng, một trường nhập sai, lý do nội dung bị trả về — vẫn ở lại tại chỗ của nó: người
 * dùng cần nó lúc họ nhìn tới, không phải trong bốn giây sau khi bấm.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((tone: ToastTone, message: string) => {
    const id = (nextId.current += 1);
    // Ba cái là hết chỗ trên màn hình; cái thứ tư đẩy cái cũ nhất đi thay vì xếp chồng
    // ra ngoài khung nhìn.
    setToasts((current) => [...current.slice(-2), { id, tone, message }]);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      info: (message) => push("info", message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* `aria-live` ở khung chứ không ở từng thẻ: trình đọc màn hình phải thấy vùng này
          tồn tại từ trước thì mới đọc nội dung mới thêm vào. */}
      <div
        aria-live="polite"
        // Góc dưới phải: ở giữa màn hình toast đè lên nội dung đang đọc. Bấm vào thẻ là tắt,
        // nên khi nó che ô soạn (drawer Lecter, khung chat) chỉ mất một cú bấm.
        className="pointer-events-none fixed right-0 bottom-0 z-[60] flex w-full max-w-sm flex-col items-end gap-2 p-4"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} onDismiss={() => dismiss(toast.id)} toast={toast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const { className, icon: Icon } = TONES[toast.tone];
  // Leaving slides the card out first, then removes it (EXIT_MS), whether it timed out or
  // was clicked away.
  const [leaving, setLeaving] = useState(false);
  const leave = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    const timer = setTimeout(leave, LIFETIME[toast.tone]);
    return () => clearTimeout(timer);
  }, [leave, toast.tone]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onDismiss, EXIT_MS);
    return () => clearTimeout(timer);
  }, [leaving, onDismiss]);

  return (
    <div
      className={`${leaving ? "animate-toast-out" : "animate-modal-in"} pointer-events-auto flex w-full cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm shadow-[0_12px_32px_rgba(0,0,0,0.24)] ${className}`}
      onClick={leave}
      role={toast.tone === "error" ? "alert" : "status"}
      title="Bấm để đóng"
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p className="min-w-0 flex-1 break-words">{toast.message}</p>
      <button
        aria-label="Đóng thông báo"
        className="-mr-1 flex size-5 shrink-0 items-center justify-center rounded hover:bg-foreground/10"
        onClick={(event) => { event.stopPropagation(); leave(); }}
        type="button"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  );
}

/**
 * Không ném khi thiếu provider: một thông báo không hiện ra là phiền, còn một trang trắng
 * vì thiếu provider thì tệ hơn hẳn thứ nó đang định báo.
 */
export function useToast(): ToastApi {
  return useContext(ToastContext) ?? NO_PROVIDER;
}

const NO_PROVIDER: ToastApi = {
  success: (message) => console.warn("[toast] thiếu <ToastProvider>:", message),
  error: (message) => console.warn("[toast] thiếu <ToastProvider>:", message),
  info: (message) => console.warn("[toast] thiếu <ToastProvider>:", message),
};
