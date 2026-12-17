import type { ExerciseDraft } from "@codementor/solve";
import { mergeExerciseContent } from "@codementor/solve/merge-content";
import type { LecterDraftPatch } from "./types";

/**
 * Áp một đề nghị của Lecter vào bản nháp đang mở trong studio.
 *
 * Hai luật, và chỉ hai:
 *   1. Trường KHÔNG có trong patch thì giữ nguyên. Đây là điều kiện để "sửa dần" hoạt động —
 *      người soạn nhờ viết lại đề bài thì bộ test case họ vừa gõ tay phải còn nguyên.
 *   2. `languages` gộp theo `id`, `testCases` gộp theo `order` — đề nghị là THÊM vào bài, không
 *      thay bài (`mergeExerciseContent`, cùng luật với Lecter của giảng viên). Nhờ "thêm Go" mà
 *      mất Python cùng lời giải mẫu là lỗi đã xảy ra. Mảng không có khoá (`constraints`,
 *      `tagIds`…) vẫn thay cả mảng. Bỏ ngôn ngữ hay test case thì người soạn tự bỏ trong form.
 *
 * `slug` không bao giờ đổi ở đây: studio tự sinh nó từ tiêu đề, và khoá hẳn khi bài đã đăng
 * trong nhóm — đổi slug của một bài đang có là đổi đường dẫn dưới chân người đang làm bài.
 */
/**
 * Bỏ chuỗi rỗng và mảng rỗng: model hay điền `""`/`[]` cho mọi tham số tuỳ chọn nó không dùng, và
 * áp nguyên văn là xoá trắng tiêu đề, đề bài đang có. Muốn xoá một ô thì người soạn tự xoá.
 */
function sent<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, item]) =>
        item !== undefined &&
        item !== null &&
        !(typeof item === "string" && item.trim() === "") &&
        !(Array.isArray(item) && item.length === 0),
    ),
  ) as Partial<T>;
}

/** Trần `tagIds` của workspace-service; quá là 400. */
const MAX_TAGS = 8;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Patch chỉ còn những gì Lecter thực sự muốn đổi — áp, xem trước và cảnh báo đều đọc bản này. */
export function cleanPatch(rawPatch: LecterDraftPatch): LecterDraftPatch {
  return {
    ...sent({
      ...rawPatch,
      // Lecter từng tự đặt `["queue"]`: form không hiện chủ đề lạ, còn backend trả 400 lúc lưu.
      tagIds: rawPatch.tagIds?.filter((id) => UUID.test(id)).slice(0, MAX_TAGS),
    }),
    ...(rawPatch.content ? { content: sent(rawPatch.content) } : {}),
  };
}

export function applyPatch(draft: ExerciseDraft, rawPatch: LecterDraftPatch): ExerciseDraft {
  const patch = cleanPatch(rawPatch);
  return {
    ...draft,
    title: patch.title ?? draft.title,
    summary: patch.summary ?? draft.summary,
    difficulty: patch.difficulty ?? draft.difficulty,
    tagIds: patch.tagIds ?? draft.tagIds,
    // Form giữ các số này dạng chuỗi (chúng là giá trị của <input>), còn Lecter gửi số.
    xpReward: patch.xpReward === undefined ? draft.xpReward : String(patch.xpReward),
    estimatedMinutes:
      patch.estimatedMinutes === undefined
        ? draft.estimatedMinutes
        : String(patch.estimatedMinutes),
    timeLimitMs:
      patch.timeLimitMs === undefined ? draft.timeLimitMs : String(patch.timeLimitMs),
    memoryLimitKb:
      patch.memoryLimitKb === undefined ? draft.memoryLimitKb : String(patch.memoryLimitKb),
    content: mergeExerciseContent(draft.content, patch.content ?? {}),
  };
}

const LABELS: Record<string, string> = {
  title: "Tiêu đề",
  summary: "Tóm tắt",
  difficulty: "Độ khó",
  xpReward: "XP thưởng",
  estimatedMinutes: "Thời lượng ước tính",
  timeLimitMs: "Giới hạn thời gian",
  memoryLimitKb: "Giới hạn bộ nhớ",
  tagIds: "Chủ đề",
  statement: "Đề bài",
  ioMode: "Chế độ nhập/xuất",
  signature: "Chữ ký hàm",
  constraints: "Ràng buộc",
  hints: "Gợi ý",
  examples: "Ví dụ",
  testCases: "Test case",
  languages: "Ngôn ngữ và lời giải mẫu",
  evaluation: "Cách chấm",
};

function label(key: string): string {
  return LABELS[key] ?? key;
}

/** Một phần bị đổi, kèm thứ để đọc: nhãn, nội dung đề xuất, và bản đang có nếu bị ghi đè. */
export interface PatchEntry {
  key: string;
  label: string;
  preview: string;
  /** Chỉ có khi ô này ĐANG có nội dung khác — tức là sắp bị ghi đè. */
  current?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Số case công khai phải đọc được ngay, không phải đếm bằng mắt. */
function previewTestCases(cases: unknown[]): string {
  const items = cases.filter(isRecord);
  const open = items.filter((item) => item.visibility === "public").length;
  const lines = items.map((item) => {
    const input = item.args !== undefined ? JSON.stringify(item.args) : String(item.input ?? "");
    const expected =
      item.expected === undefined
        ? "—"
        : typeof item.expected === "string"
          ? item.expected
          : JSON.stringify(item.expected);
    return `#${item.order ?? "?"} [${item.visibility ?? "?"}] ${input} → ${expected}`;
  });
  return [`${items.length} case (${open} công khai)`, ...lines].join("\n");
}

/** Lời giải mẫu là thứ đáng đọc nhất trong cả patch: bài chấm đúng hay sai nằm ở đây. */
function previewLanguages(languages: unknown[]): string {
  return languages
    .filter(isRecord)
    .map((item) => {
      const solution = String(item.referenceSolution ?? "").trim();
      const head = `${item.id ?? "?"} (${item.label ?? "?"})`;
      return `${head}\n${solution || "— chưa có lời giải mẫu —"}`;
    })
    .join("\n\n");
}

/**
 * Nội dung của một phần, ở dạng đọc được bằng mắt.
 *
 * Không `JSON.stringify` tất cả: người soạn cần đọc đề bài và lời giải, không cần đọc dấu
 * ngoặc. Chỉ những thứ không có hình dạng cố định mới rơi về JSON.
 */
export function previewOf(key: string, value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (key === "testCases" && Array.isArray(value)) return previewTestCases(value);
  if (key === "languages" && Array.isArray(value)) return previewLanguages(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "— trống —";
    return value
      .map((item) => (typeof item === "string" ? `• ${item}` : `• ${JSON.stringify(item)}`))
      .join("\n");
  }
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}

/** Mảng gộp theo khoá thay vì thay cả mảng — xem `mergeExerciseContent`. */
const KEYED: Partial<Record<string, (item: Record<string, unknown>) => unknown>> = {
  languages: (item) => item.id,
  testCases: (item) => item.order,
};

/**
 * Từng phần patch này đụng tới, kèm nội dung để người soạn đọc TRƯỚC khi bấm.
 *
 * Một danh sách tên trường ("Đề bài, Test case, Ngôn ngữ") nói cái gì sắp đổi mà không nói đổi
 * thành gì. Người soạn còn hai lựa chọn: bấm liều, hoặc bấm rồi mở form ra dò từng ô.
 */
export function patchEntries(draft: ExerciseDraft, rawPatch: LecterDraftPatch): PatchEntry[] {
  const patch = cleanPatch(rawPatch);
  const current: Record<string, unknown> = {
    title: draft.title,
    summary: draft.summary,
    difficulty: draft.difficulty,
    xpReward: draft.xpReward,
    estimatedMinutes: draft.estimatedMinutes,
    timeLimitMs: draft.timeLimitMs,
    memoryLimitKb: draft.memoryLimitKb,
    tagIds: draft.tagIds,
    ...(draft.content as Record<string, unknown>),
  };
  const proposed: Record<string, unknown> = {
    ...Object.fromEntries(Object.entries(patch).filter(([key]) => key !== "content")),
    ...(patch.content ?? {}),
  };
  return Object.entries(proposed)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      // Mảng có khoá được GỘP, nên chỉ phần tử trùng khoá mới có thể bị ghi đè.
      const keyOf = KEYED[key];
      const existing =
        keyOf && Array.isArray(current[key]) && Array.isArray(value)
          ? (current[key] as Record<string, unknown>[]).filter((item) =>
              (value as Record<string, unknown>[]).some((next) => keyOf(next) === keyOf(item)),
            )
          : current[key];
      const compared =
        keyOf && Array.isArray(existing) && Array.isArray(value)
          ? (existing as Record<string, unknown>[]).map((item) => ({
              ...item,
              ...(value as Record<string, unknown>[]).find((next) => keyOf(next) === keyOf(item)),
            }))
          : value;
      // "Ghi đè" chỉ tính khi ô ĐANG có nội dung và nội dung đó KHÁC. Điền vào ô trống thì không
      // có gì để mất, và cảnh báo ở đó chỉ tập cho người ta thói quen bấm qua cảnh báo.
      const filled = Array.isArray(existing)
        ? existing.length > 0
        : typeof existing === "string"
          ? existing.trim() !== ""
          : existing !== undefined && existing !== null;
      // So sánh giá trị thô, không so bản xem trước: hai giá trị khác nhau có thể rút gọn ra
      // cùng một dòng tóm tắt.
      const changed = JSON.stringify(existing) !== JSON.stringify(compared);
      return {
        key,
        label: label(key),
        preview: previewOf(key, value),
        ...(filled && changed ? { current: previewOf(key, existing) } : {}),
      };
    });
}

/** Nhãn của những phần patch đụng tới — dòng tóm tắt trên thẻ xác nhận. */
export function changedFields(rawPatch: LecterDraftPatch): string[] {
  const patch = cleanPatch(rawPatch);
  const top = Object.keys(patch).filter(
    (key) => key !== "content" && patch[key as keyof LecterDraftPatch] !== undefined,
  );
  const inner = Object.keys(patch.content ?? {}).filter(
    (key) => (patch.content as Record<string, unknown>)[key] !== undefined,
  );
  return [...top, ...inner].map(label);
}

/**
 * Kết quả trả về cho Lecter sau khi áp: nói ĐÚNG thứ form đang có, để nó không khoe một ngôn ngữ
 * chưa hề gửi và biết mà sửa chủ đề đã bị bỏ.
 */
export function appliedResult(draft: ExerciseDraft, patch: LecterDraftPatch) {
  const ignoredTagIds = patch.tagIds?.filter((id) => !UUID.test(id)) ?? [];
  return {
    outcome: "applied",
    fields: changedFields(patch),
    languagesInForm: (applyPatch(draft, patch).content.languages ?? []).map((item) => ({
      id: item.id,
      hasReferenceSolution: Boolean(item.referenceSolution?.trim()),
    })),
    ...(ignoredTagIds.length > 0
      ? { ignoredTagIds, tagNote: "Không phải id chủ đề có thật nên đã bỏ. Lấy id từ list_topics." }
      : {}),
  };
}

/**
 * Những phần người soạn ĐANG có nội dung khác và sẽ bị ghi đè.
 *
 * Studio có autosave và một hộp "khôi phục bản nháp", nên áp đè im lặng làm họ mất bài đang
 * viết mà không hiểu vì sao. Danh sách này biến thẻ xác nhận từ "bạn có chắc không" thành
 * "bạn sắp mất đúng những thứ này".
 */
export function overwrites(draft: ExerciseDraft, patch: LecterDraftPatch): string[] {
  return patchEntries(draft, patch)
    .filter((entry) => entry.current !== undefined)
    .map((entry) => entry.label);
}

/** Trần cho một lần đọc form. Một bài có 50 test case đủ sức nuốt cả cửa sổ ngữ cảnh. */
const SUMMARY_MAX = 8000;

/**
 * Biểu mẫu đang có gì, ở dạng Lecter đọc được.
 *
 * Bản nháp trong studio chưa hề tồn tại phía server khi người soạn đang tạo bài mới, nên không
 * tool đọc nào bên backend thấy được nó. Không có hàm này thì Lecter phải hỏi "bạn gửi giúp mình
 * đề bài hiện tại" — với một biểu mẫu đang mở ngay sau lưng drawer.
 *
 * Bỏ ô trống thay vì in `—`: danh sách mười dòng gạch ngang chỉ dạy model rằng form nào cũng rỗng.
 */
export function draftSummary(draft: ExerciseDraft): string {
  const fields: Record<string, unknown> = {
    title: draft.title,
    summary: draft.summary,
    difficulty: draft.difficulty,
    xpReward: draft.xpReward,
    estimatedMinutes: draft.estimatedMinutes,
    timeLimitMs: draft.timeLimitMs,
    memoryLimitKb: draft.memoryLimitKb,
    tagIds: draft.tagIds,
    ...(draft.content as Record<string, unknown>),
  };
  const lines = Object.entries(fields)
    .filter(([, value]) =>
      Array.isArray(value)
        ? value.length > 0
        : typeof value === "string"
          ? value.trim() !== ""
          : value !== undefined && value !== null,
    )
    .map(([key, value]) => `## ${label(key)} (${key})\n${previewOf(key, value)}`);
  if (lines.length === 0) return "Biểu mẫu đang TRỐNG — người soạn chưa nhập gì.";
  const text = lines.join("\n\n");
  return text.length > SUMMARY_MAX
    ? `${text.slice(0, SUMMARY_MAX)}\n\n… (cắt bớt vì quá dài)`
    : text;
}

const DIFFICULTY_LABELS: Record<string, string> = { easy: "Dễ", medium: "Trung bình", hard: "Khó" };

/**
 * Tóm tắt một đề xuất thành các dòng ngắn — cùng cách nói với thẻ đề xuất của Lecter bên giảng
 * viên ("Đề bài: viết lại", "Thêm/sửa 3 test case (1 công khai)"). Chỉ đọc patch, không cần
 * bản nháp, nên vẽ lại được cả khi mở hội thoại cũ.
 */
export function patchLines(rawPatch: LecterDraftPatch): string[] {
  const patch = cleanPatch(rawPatch);
  const content = (patch.content ?? {}) as Partial<ExerciseDraft["content"]>;
  const lines: string[] = [];
  if (patch.title !== undefined) lines.push(`Tiêu đề: ${patch.title}`);
  if (patch.summary !== undefined) lines.push("Tóm tắt: viết lại");
  if (patch.difficulty !== undefined)
    lines.push(`Độ khó: ${DIFFICULTY_LABELS[patch.difficulty] ?? patch.difficulty}`);
  if (patch.xpReward !== undefined) lines.push(`XP thưởng: ${patch.xpReward}`);
  if (patch.estimatedMinutes !== undefined) lines.push(`Thời lượng ước tính: ${patch.estimatedMinutes} phút`);
  if (patch.timeLimitMs !== undefined) lines.push(`Giới hạn thời gian: ${patch.timeLimitMs} ms`);
  if (patch.memoryLimitKb !== undefined)
    lines.push(`Giới hạn bộ nhớ: ${Math.round(patch.memoryLimitKb / 1024)} MB`);
  if (patch.tagIds !== undefined) lines.push(`Chủ đề: ${patch.tagIds.length} chủ đề`);
  if (content.statement !== undefined) lines.push("Đề bài: viết lại");
  if (content.ioMode !== undefined)
    lines.push(`Chế độ: ${content.ioMode === "function" ? "function" : "stdin/stdout"}`);
  if (content.signature !== undefined) lines.push("Chữ ký hàm: cập nhật");
  if (content.constraints !== undefined) lines.push(`Ràng buộc: ${content.constraints.length} dòng`);
  if (content.hints !== undefined) lines.push(`Gợi ý: ${content.hints.length}`);
  if (content.examples !== undefined) lines.push(`Ví dụ: ${content.examples.length}`);
  if (content.testCases !== undefined) {
    const cases = content.testCases;
    const open = cases.filter((item) => item.visibility === "public").length;
    lines.push(`Thêm/sửa ${cases.length} test case (${open} công khai)`);
  }
  if (content.languages !== undefined)
    lines.push(
      `Thêm/cập nhật ngôn ngữ: ${content.languages.map((item) => item.id).join(", ")} (ngôn ngữ đang có được giữ)`,
    );
  if (content.evaluation !== undefined) lines.push("Cách chấm: cập nhật");
  return lines;
}
