import { DIFFICULTY_LABELS, type Difficulty } from "./types";

/** Đủ trường để so hai bản của một bài code — chi tiết từ `GET /exercises/:id`. */
export interface ExerciseVersion {
  title: string;
  summary: string | null;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number | null;
  timeLimitMs: number;
  memoryLimitKb: number;
  content?: {
    statement?: string;
    ioMode?: string;
    languages?: { id: string }[];
    testCases?: unknown[];
  } | null;
}

export interface RevisionChange {
  label: string;
  before: string;
  after: string;
}

const text = (value: string | number | null | undefined, empty = "—") =>
  value === null || value === undefined || value === "" ? empty : String(value);

/**
 * Bản sửa chờ duyệt khác bản học viên đang làm ở chỗ nào.
 *
 * Admin từng duyệt XP từ 0 lên 10000 mà không thấy con số đổi, và giảng viên thấy 3 ngôn ngữ
 * trong studio trong khi học viên vẫn thấy 2 mà không hiểu vì sao. Cả hai cần đúng danh sách này.
 * Đề bài chỉ báo "đã sửa" — đặt hai bản markdown dài cạnh nhau không đọc được trong một dòng.
 */
export function exerciseRevisionChanges(live: ExerciseVersion, revision: ExerciseVersion): RevisionChange[] {
  const changes: RevisionChange[] = [];
  const push = (label: string, before: string, after: string) => {
    if (before !== after) changes.push({ label, before, after });
  };
  const difficulty = (value: string) => DIFFICULTY_LABELS[value as Difficulty] ?? value;

  push("Tiêu đề", live.title, revision.title);
  push("Tóm tắt", text(live.summary), text(revision.summary));
  push("Độ khó", difficulty(live.difficulty), difficulty(revision.difficulty));
  push("XP thưởng", String(live.xpReward), String(revision.xpReward));
  push("Thời lượng (phút)", text(live.estimatedMinutes), text(revision.estimatedMinutes));
  push("Giới hạn thời gian", `${live.timeLimitMs} ms`, `${revision.timeLimitMs} ms`);
  push(
    "Giới hạn bộ nhớ",
    `${Math.round(live.memoryLimitKb / 1024)} MB`,
    `${Math.round(revision.memoryLimitKb / 1024)} MB`,
  );

  const before = (live.content?.languages ?? []).map((language) => language.id);
  const after = (revision.content?.languages ?? []).map((language) => language.id);
  const added = after.filter((id) => !before.includes(id));
  const removed = before.filter((id) => !after.includes(id));
  if (added.length || removed.length) {
    changes.push({
      label: "Ngôn ngữ",
      before: text(before.join(", ")),
      after: [...added.map((id) => `+${id}`), ...removed.map((id) => `−${id}`)].join(", "),
    });
  }

  push("Chế độ chấm", text(live.content?.ioMode), text(revision.content?.ioMode));
  push(
    "Số test case",
    String(live.content?.testCases?.length ?? 0),
    String(revision.content?.testCases?.length ?? 0),
  );
  if ((live.content?.statement ?? "") !== (revision.content?.statement ?? "")) {
    changes.push({ label: "Đề bài", before: "bản cũ", after: "đã sửa" });
  }
  return changes;
}
