"use client";

import { useEffect, useState } from "react";
import { clearDraft, draftStorageKey, readDraft, writeDraft } from "@codementor/solve/studio-draft";

/** Nháp theo (người dùng, bài, ngôn ngữ): hai tài khoản chung một trình duyệt không thấy code của nhau. */
export function codeDraftKey(userId: string, exerciseId: string, language: string): string {
  return draftStorageKey("solve-code", `${userId}:${exerciseId}:${language}`);
}

/** Chỉ trả những ngôn ngữ có nháp khác code mẫu — phần còn lại giữ nguyên code mẫu. */
export function restoreCodeDrafts(
  userId: string,
  exerciseId: string,
  languages: string[],
  starter: Record<string, string>,
): Record<string, string> {
  const restored: Record<string, string> = {};
  for (const language of languages) {
    const draft = readDraft<string>(codeDraftKey(userId, exerciseId, language));
    if (typeof draft?.value === "string" && draft.value !== (starter[language] ?? "")) {
      restored[language] = draft.value;
    }
  }
  return restored;
}

/**
 * Tự lưu code đang gõ vào localStorage, khôi phục khi mở lại, và hỏi trước khi rời trang nếu còn
 * code chưa nộp. `submitted` giữ bản đã nộp gần nhất của từng ngôn ngữ — nộp xong thì rời trang
 * không còn gì để mất. `ready` chờ biết người dùng: chưa biết khoá nháp thì chưa đọc, chưa ghi.
 */
export function useCodeDraft({
  userId,
  exerciseId,
  languages,
  language,
  starter,
  code,
  setCode,
  submitted,
}: {
  userId: string | null;
  exerciseId: string;
  languages: string[];
  language: string;
  starter: Record<string, string>;
  code: Record<string, string>;
  setCode: (update: (current: Record<string, string>) => Record<string, string>) => void;
  submitted: Record<string, string>;
}): void {
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!userId || restored) return;
    const drafts = restoreCodeDrafts(userId, exerciseId, languages, starter);
    if (Object.keys(drafts).length > 0) setCode((current) => ({ ...current, ...drafts }));
    setRestored(true);
    // ponytail: chỉ khôi phục một lần khi biết userId; starter/languages đổi theo bài thì cả trang dựng lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, restored]);

  const current = code[language] ?? "";
  useEffect(() => {
    if (!userId || !restored) return;
    const key = codeDraftKey(userId, exerciseId, language);
    if (current !== (starter[language] ?? "")) writeDraft(key, current);
    else clearDraft(key);
  }, [userId, restored, exerciseId, language, current, starter]);

  const unsaved = languages.some((entry) => {
    const text = code[entry] ?? "";
    return text !== (starter[entry] ?? "") && text !== submitted[entry];
  });
  useEffect(() => {
    if (!unsaved) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [unsaved]);
}
