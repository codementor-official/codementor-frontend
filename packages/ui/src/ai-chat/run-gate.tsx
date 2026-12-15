"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Indicator chỉ hiện cho lượt do CHÍNH người dùng gửi.
 *
 * CopilotKit bật `isRunning` cả khi `connect` nạp lịch sử (mở drawer, đổi hội thoại, tạo hội
 * thoại mới) — vẽ indicator theo cờ đó là "đang suy nghĩ" hiện lên dù chưa ai gửi gì. Composer
 * gọi `markSent()` lúc gửi; cờ tắt khi lượt đó chạy xong.
 */
const RunGateContext = createContext<{ pending: boolean; markSent: () => void }>({
  pending: true,
  markSent: () => undefined,
});

export function AiRunGate({ running, children }: { running: boolean; children: ReactNode }) {
  const [pending, setPending] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (!pending) return;
    if (running) started.current = true;
    else if (started.current) {
      started.current = false;
      setPending(false);
    }
  }, [pending, running]);
  const markSent = useCallback(() => {
    started.current = false;
    setPending(true);
  }, []);
  return <RunGateContext.Provider value={{ pending, markSent }}>{children}</RunGateContext.Provider>;
}

/** Ngoài `AiRunGate` thì `pending` luôn `true`: không chặn gì. */
export function useAiRunGate() {
  return useContext(RunGateContext);
}
