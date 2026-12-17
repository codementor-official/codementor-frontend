"use client";

import { useEffect, useRef, useState } from "react";
import { WarningIcon as AlertTriangle, CheckIcon as Check, CaretRightIcon as ChevronRight, CircleNotchIcon as Loader2, XIcon as X } from "@phosphor-icons/react/ssr";
import { useHumanInTheLoop } from "@copilotkit/react-core/v2";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { messageOf } from "../exercise-authoring";
import { useLecterContext } from "./context";
import { appliedResult, applyPatch as mergePatch, patchEntries, patchLines, type PatchEntry } from "./patch";
import type { LecterContentCheck, LecterDraftPatch } from "./types";

/**
 * Tool GHI duy nhất của Lecter phía học viên — và nó không ghi vào hệ thống.
 *
 * Nó đổ nội dung vào BIỂU MẪU soạn bài đang mở, rồi dừng. Người soạn tự bấm "Lưu bài tập" ở
 * studio như mọi lần. Vì sao không cho Lecter gọi thẳng API nhóm: `POST /workspaces/:slug/exercises`
 * tạo bài rồi đặt luôn `status = published`, gắn vào nhóm và bắn thông báo cho thành viên được
 * giao — nhóm học không có trạng thái nháp. Một lời gọi tool sai ở đó không tạo ra bản nháp, nó
 * tạo ra một bài tập cả nhóm nhìn thấy. Trong khi biểu mẫu ngay sau lưng drawer đã LÀ vùng nháp.
 *
 * Không có `create`, `save`, `delete`, `publish`, `assign` ở đây — không phải vì prompt cấm, mà
 * vì chúng không tồn tại trong danh sách tool.
 */

const typeIr = z.record(z.string(), z.unknown());

const signature = z.object({
  functionName: z.string(),
  parameters: z.array(
    z.object({ name: z.string(), type: typeIr, description: z.string().optional() }),
  ),
  returnType: typeIr,
});

/**
 * Khớp `ExerciseContent`, mọi trường đều tuỳ chọn: đây là một PATCH. Trường vắng mặt nghĩa là
 * "giữ nguyên thứ người soạn đang có" — xem `patch.ts`.
 */
const contentSchema = z.object({
  statement: z.string().optional(),
  // Chỉ còn chế độ hàm: đề xuất stdin/stdout bị từ chối ngay ở bước đọc tham số.
  ioMode: z.literal("function").optional(),
  signature: signature.optional(),
  constraints: z.array(z.string()).optional(),
  hints: z
    .array(
      z.object({ order: z.number().int(), text: z.string(), xpPenalty: z.number().int().optional() }),
    )
    .optional(),
  examples: z
    .array(z.object({ input: z.string(), output: z.string(), explanation: z.string().optional() }))
    .optional(),
  testCases: z
    .array(
      z.object({
        order: z.number().int(),
        input: z.string().optional(),
        args: z.array(z.unknown()).optional(),
        expected: z.unknown().optional(),
        visibility: z.enum(["public", "hidden"]),
        generated: z.boolean().optional(),
        weight: z.number().int().optional(),
      }),
    )
    .optional(),
  languages: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        monaco: z.string().optional(),
        starterCode: z.string().optional(),
        referenceSolution: z.string().optional(),
      }),
    )
    .optional(),
  evaluation: z
    .object({
      checker: z.enum(["exact", "trimmed", "float", "custom", "unordered"]).optional(),
      floatTolerance: z.number().optional(),
      customCheckerCode: z.string().optional(),
      stopOnFirstFailure: z.boolean().optional(),
    })
    .optional(),
});

const APPLIED_NOTE =
  "Nội dung đã nằm trong biểu mẫu soạn bài. NGƯỜI SOẠN CHƯA LƯU — họ sẽ tự bấm 'Lưu bài tập' ở " +
  "studio. Đừng nói là đã tạo hay đã lưu bài.";

/**
 * Chạy lời giải của CẢ BÀI sau khi áp patch, không phải của riêng patch: patch "thêm Go" không mang
 * chữ ký hay test case, nên kiểm riêng nó thì không chạy được gì mà còn báo thiếu đề bài.
 */
function useContentCheck(content: Record<string, unknown>, enabled: boolean) {
  const [check, setCheck] = useState<LecterContentCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const asked = useRef(false);

  useEffect(() => {
    const languages = (content.languages ?? []) as { referenceSolution?: string }[];
    // Không có lời giải thì không có gì để chạy.
    if (!enabled || asked.current || !languages.some((item) => item.referenceSolution)) return;
    asked.current = true;
    setRunning(true);
    api.lecter
      .checkExerciseContent(content)
      .then(setCheck)
      .catch((cause) => setError(messageOf(cause, "Không chạy thử được lời giải.")))
      .finally(() => setRunning(false));
  }, [content, enabled]);

  return { check, error, running };
}

/**
 * Nội dung đề xuất, gập lại.
 *
 * Mở sẵn thì một bài đầy đủ (đề bài + 5 test case + hai lời giải mẫu) đẩy hai cái nút xuống
 * dưới màn hình, và người soạn phải cuộn qua thứ họ chưa muốn đọc để tìm chỗ bấm. Gập lại thì
 * mặc định là "tin và bấm", mở ra là "đọc rồi bấm" — cả hai đều nhanh.
 */
function EntryDisclosure({ entry }: { entry: PatchEntry }) {
  return (
    <details className="group border-t border-border-soft py-1.5 first:border-t-0">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs text-foreground marker:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 shrink-0 text-text-muted transition-transform group-open:rotate-90"
        />
        <span className="font-medium">{entry.label}</span>
        {entry.current !== undefined && (
          <span className="text-2xs text-danger">ghi đè</span>
        )}
      </summary>
      <pre className="mt-1.5 max-h-56 overflow-auto rounded-md bg-bg px-2.5 py-2 text-2xs leading-5 whitespace-pre-wrap break-words text-navy">
        {entry.preview}
      </pre>
      {entry.current !== undefined && (
        <details className="mt-1">
          <summary className="cursor-pointer text-2xs text-text-muted">
            Nội dung bạn đang có
          </summary>
          <pre className="mt-1 max-h-40 overflow-auto rounded-md bg-bg px-2.5 py-2 text-2xs leading-5 whitespace-pre-wrap break-words text-text-muted">
            {entry.current}
          </pre>
        </details>
      )}
    </details>
  );
}

/**
 * Kết quả chạy thử lời giải, cùng cách trình bày với thẻ đề xuất bên giảng viên: lỗi thành một
 * khối cảnh báo nhưng KHÔNG khoá nút — người soạn vẫn đưa vào form được rồi tự sửa, hoặc bảo
 * Lecter sửa tiếp.
 */
function CheckNotes({ check, error }: { check: LecterContentCheck | null; error: string | null }) {
  if (error) return <p className="mt-2 text-xs text-muted-foreground">{error}</p>;
  if (!check) return null;
  const runs = check.runs
    .map((run) =>
      run.verdict
        ? `${run.language}: ${run.verdict} ${run.passed ?? 0}/${run.total ?? 0}`
        : `${run.language}: ${run.unavailable ?? "không chạy được"}`,
    )
    .join(" · ");
  return (
    <>
      {check.errors.length > 0 && (
        <div className="mt-2 rounded-md border border-warning/50 bg-warning/10 px-2.5 py-2 text-xs">
          <p className="flex items-start gap-2 font-medium">
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
            Nội dung này còn lỗi:
          </p>
          <ul className="mt-1.5 space-y-0.5 pl-5">
            {check.errors.map((line) => (
              <li key={line}>· {line}</li>
            ))}
          </ul>
          <p className="mt-1.5 text-muted-foreground">
            Bạn vẫn đưa vào form được để khỏi mất công soạn — nhờ Lecter sửa tiếp, hoặc tự sửa trong form.
          </p>
        </div>
      )}
      {check.warnings.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
          {check.warnings.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      )}
      {runs && <p className="mt-2 text-xs text-muted-foreground">Chạy thử: {runs}</p>}
    </>
  );
}

export function LecterApplyTool() {
  useHumanInTheLoop(
    {
      name: "apply_exercise_draft",
      description:
        "Đưa nội dung bạn vừa soạn vào BIỂU MẪU soạn bài đang mở. KHÔNG lưu vào hệ thống — " +
        "người soạn tự bấm Lưu. Sửa TỪNG PHẦN: chỉ gửi những trường muốn đổi, trường không gửi " +
        "thì giữ nguyên. languages gộp theo id và testCases gộp theo order: chỉ gửi ngôn ngữ / case " +
        "cần thêm hoặc sửa, cái đang có được giữ. Không xoá được ngôn ngữ hay test case — người soạn " +
        "tự bỏ trong form. constraints thì thay cả mảng.",
      parameters: z.object({
        title: z.string().max(200).optional(),
        summary: z.string().max(500).optional(),
        difficulty: z.enum(["easy", "medium", "hard"]).optional(),
        xpReward: z.number().int().min(0).max(10_000).optional().describe("XP thưởng khi giải được, 0–10000."),
        estimatedMinutes: z.number().int().optional(),
        timeLimitMs: z.number().int().optional(),
        memoryLimitKb: z.number().int().optional(),
        tagIds: z.array(z.string()).optional().describe("Id chủ đề có thật, lấy từ list_topics. Tối đa 8."),
        content: contentSchema.optional(),
      }),
      render: ({ status, args, result, respond }) => {
        if (status === "inProgress")
          return <p className="my-2 text-sm text-muted-foreground">Đang soạn đề xuất…</p>;

        const patch = args as LecterDraftPatch;

        // Đã xử lý xong, nạp lại từ lịch sử: KHÔNG vẽ lại nút, nếu không thì mở lại hội thoại cũ
        // là một hàng nút "Đưa vào form" cho những đề xuất đã áp từ hôm trước.
        if (status === "complete") {
          const outcome = ((): string => {
            try {
              return (JSON.parse(String(result ?? "{}")) as { outcome?: string }).outcome ?? "";
            } catch {
              return "";
            }
          })();
          if (outcome !== "applied")
            return (
              <p className="my-2 flex items-center gap-2 text-sm text-muted-foreground">
                <X aria-hidden="true" className="size-4" />
                Đã bỏ qua đề xuất này
              </p>
            );
          return <AppliedCard patch={patch} />;
        }

        return (
          <ApplyCard
            patch={patch}
            onApplied={(applied) =>
              void respond?.(JSON.stringify({ ...applied, note: APPLIED_NOTE }))
            }
            onReject={() =>
              void respond?.(
                JSON.stringify({
                  outcome: "rejected",
                  note: "Người soạn bỏ qua đề xuất. Hỏi họ muốn đổi gì trước khi đề xuất lại.",
                }),
              )
            }
          />
        );
      },
    },
    // Deps RỖNG có chủ đích. `useFrontendTool` gỡ rồi đăng ký lại tool mỗi lần mảng này đổi, và
    // bản nháp studio đổi theo TỪNG PHÍM GÕ — đăng ký lại giữa lúc một lượt đang chờ người dùng
    // bấm nút sẽ huỷ chính lời hứa đang giữ lượt đó. Giá trị mới lấy qua context bên trong thẻ.
    [],
  );

  return null;
}

/** Cùng hình với `ContentCreatedCard` bên giảng viên, trừ nút "Mở Studio": form đang mở ngay sau drawer. */
function AppliedCard({ patch }: { patch: LecterDraftPatch }) {
  const lines = patchLines(patch);
  return (
    <section className="my-2 rounded-lg border border-border bg-card p-3.5">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Check aria-hidden="true" className="size-3.5 text-success" />
        Đã đưa vào biểu mẫu
      </p>
      <h3 className="break-words text-sm font-semibold text-foreground">{patch.title || "Bài tập đang soạn"}</h3>
      {lines.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {lines.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Chưa lưu — bấm “Lưu bài tập” ở studio khi bạn thấy ổn.</p>
    </section>
  );
}

function ApplyCard({
  patch,
  onApplied,
  onReject,
}: {
  patch: LecterDraftPatch;
  onApplied: (applied: ReturnType<typeof appliedResult> & { errors?: string[] }) => void;
  onReject: () => void;
}) {
  // Đọc context TRONG thẻ, không đóng gói vào closure lúc đăng ký tool: thẻ này có thể sống qua
  // nhiều lần người soạn sửa form, và một `draft` cũ sẽ báo sai chỗ nào sắp bị ghi đè.
  const { draft, applyPatch, editingSaved } = useLecterContext();
  const entries = patchEntries(draft, patch);
  const lines = patchLines(patch);
  const clashes = entries.filter((entry) => entry.current !== undefined).map((entry) => entry.label);
  const { check, error, running } = useContentCheck(
    mergePatch(draft, patch).content as Record<string, unknown>,
    // Chỉ sửa đề bài hay tiêu đề thì kết quả chấm không đổi.
    Boolean(patch.content?.languages || patch.content?.testCases || patch.content?.signature),
  );

  return (
    <section className="my-2 rounded-lg border border-border bg-card p-3.5">
      <p className="text-xs text-muted-foreground">Đề xuất cho biểu mẫu soạn bài</p>
      <h3 className="break-words text-sm font-semibold text-foreground">
        {patch.title || draft.title || "Bài tập đang soạn"}
      </h3>

      <CheckNotes check={check} error={error} />

      {clashes.length > 0 && (
        <p className="mt-2 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-xs">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
          Ghi đè nội dung bạn đang có ở: {clashes.join(", ")}
        </p>
      )}

      {editingSaved && (
        <p className="mt-2 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-xs">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
          Bài này đã đăng trong nhóm. Thay đổi chỉ có hiệu lực sau khi bạn bấm Lưu, và cả nhóm thấy ngay.
        </p>
      )}

      {lines.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {lines.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      )}

      {entries.length > 0 && (
        <details className="mt-2 rounded-md border border-border px-2.5 py-1">
          <summary className="cursor-pointer py-1 text-xs text-muted-foreground">
            Xem nội dung đề xuất ({entries.length} phần)
          </summary>
          {entries.map((entry) => (
            <EntryDisclosure entry={entry} key={entry.key} />
          ))}
        </details>
      )}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onReject}>
          Bỏ qua
        </Button>
        <Button
          size="sm"
          disabled={running}
          onClick={() => {
            applyPatch(patch);
            // Người soạn đưa vào form dù còn lỗi: Lecter phải biết để sửa tiếp, đừng báo là xong.
            onApplied({
              ...appliedResult(draft, patch),
              ...(check?.errors.length ? { errors: check.errors } : {}),
            });
          }}
        >
          {running && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          {running ? "Đang kiểm…" : "Đưa vào form"}
        </Button>
      </div>
    </section>
  );
}
