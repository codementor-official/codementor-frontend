"use client";

import { useHumanInTheLoop } from "@copilotkit/react-core/v2";
import { z } from "zod";
import { mergeExerciseContent, type ExerciseContent } from "@codementor/solve";
import { metaChangeLines, nextTagIds, onlyChangedMeta, realTagIds, sentChanges, VALUE_LABEL } from "./tag-changes";
import { api } from "@/lib/api";
import { Composing, ProposalCard, SettledProposal, readOutcome, savedWithErrors } from "./proposal-card";

/** Nội dung bài sau khi THÊM đề xuất của Lecter vào bản đang soạn — xem `mergeExerciseContent`. */
async function contentAfterProposal(id: string, proposal: ExerciseContent): Promise<ExerciseContent> {
  const current = await api.exercises.get(id);
  return mergeExerciseContent(current.content ?? null, proposal);
}

/**
 * Ba tool GHI, và chỉ ba. Chúng được khai báo ở TRÌNH DUYỆT, không ở ai-service: agent phát ra
 * lời gọi rồi dừng, hộp xác nhận hiện lên, và chính hộp đó gọi `api.exercises.*` bằng token của
 * người dùng.
 *
 * Không có `delete_exercise`, `submit`, `moderate`, `publish`, `fork` ở đây — không phải vì prompt
 * cấm, mà vì chúng không tồn tại trong danh sách tool. Một agent bị prompt injection cũng không
 * gọi được thứ không được đăng ký.
 *
 * Bài Lecter tạo ra mặc định là nháp: `exercises.status @default(draft)` ở tầng cơ sở dữ liệu,
 * nên "nội dung mới phải là nháp" không cần một dòng mã nào ở đây để đúng.
 */

const difficulty = z.enum(["easy", "medium", "hard"]);

const typeIr = z.record(z.string(), z.unknown());

const signature = z.object({
  functionName: z.string(),
  parameters: z.array(z.object({ name: z.string(), type: typeIr, description: z.string().optional() })),
  returnType: typeIr,
});

/**
 * Khớp 1-1 `ExerciseContent`. Collection `exercise_contents` bật `additionalProperties: false` ở
 * mọi tầng lồng, nên thừa một trường là Mongo từ chối cả lệnh ghi — và lỗi hiện ra ở Nest dưới
 * dạng 500, chỗ không ai nghĩ tới. Schema này vừa dạy model đúng hình dạng, vừa là hàng rào.
 */
const contentSchema = z.object({
  statement: z.string().optional(),
  // Chỉ còn chế độ hàm: đề xuất stdin/stdout bị từ chối ngay ở bước đọc tham số.
  ioMode: z.literal("function").optional(),
  signature: signature.optional(),
  constraints: z.array(z.string()).optional(),
  hints: z
    .array(z.object({ order: z.number().int(), text: z.string(), xpPenalty: z.number().int().optional() }))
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

export function LecterHumanInTheLoop() {
  useHumanInTheLoop(
    {
      name: "create_exercise",
      description:
        "Tạo một bài code MỚI ở trạng thái nháp. Chỉ tạo vỏ (tiêu đề, độ khó, tóm tắt, chủ đề); đề bài, " +
        "test case và lời giải mẫu lưu sau bằng save_exercise_content. Người dùng phải xác nhận.",
      parameters: z.object({
        title: z.string().max(200).describe("Tiêu đề bài, tối đa 200 ký tự."),
        difficulty,
        summary: z.string().max(500).optional().describe("Tóm tắt MỘT câu, tối đa 500 ký tự. Dài hơn là backend từ chối."),
        slug: z.string().max(80).optional().describe("Bỏ trống thì hệ thống tự sinh từ tiêu đề."),
        languages: z
          .array(z.string())
          .optional()
          .describe("Ngôn ngữ dự kiến của bài, id viết thường (python, cpp…), chỉ để hộp xác nhận hiển thị."),
        tagIds: z
          .array(z.string())
          .optional()
          .describe("Chủ đề của bài: id có thật lấy từ list_topics, tối đa 8. Được nhờ gắn chủ đề thì gửi ở đây."),
      }),
      render: ({ status, args, result, respond }) => {
        if (status === "inProgress") return <Composing label="Đang soạn đề xuất…" />;
        const title = `Tạo bài nháp: ${args.title}`;
        const tagIds = realTagIds(args.tagIds);
        const lines = [
          `Độ khó: ${VALUE_LABEL[args.difficulty] ?? args.difficulty}`,
          args.summary ? `Tóm tắt: ${args.summary}` : "Chưa có tóm tắt",
          ...(args.languages?.length ? [`Ngôn ngữ: ${args.languages.join(", ")}`] : []),
          ...(tagIds.length ? [`Chủ đề: ${tagIds.length} chủ đề`] : []),
        ];
        // Đã xử lý xong, nạp lại từ lịch sử: KHÔNG vẽ lại nút. Xem `SettledProposal`.
        if (status === "complete")
          return (
            <SettledProposal
              lines={lines}
              outcome={readOutcome(result)}
              target={{ kind: "exercise" }}
              title={title}
            />
          );
        return (
          <ProposalCard
            target={{ kind: "exercise" }}
            title={title}
            lines={[...lines, args.slug ? `Slug: ${args.slug}` : "Slug: hệ thống tự sinh"]}
            confirmLabel="Tạo bài nháp"
            onConfirm={async () => {
              const created = await api.exercises.create({
                title: args.title,
                kind: "code",
                difficulty: args.difficulty,
                summary: args.summary ?? null,
              });
              // API tạo bài không nhận chủ đề nên gắn bằng lệnh thứ hai. Hỏng ở đây KHÔNG được báo là
              // tạo thất bại: bài đã có, Lecter mà đề xuất lại thì thành hai bài.
              const tagged =
                tagIds.length > 0 &&
                (await api.exercises.update(created.id, { tagIds }).then(
                  () => true,
                  () => false,
                ));
              await respond?.(
                JSON.stringify({
                  outcome: "applied",
                  id: created.id,
                  slug: created.slug,
                  title: created.title,
                  status: "draft",
                  note:
                    "Đã tạo bài nháp. Dùng id này cho các bước sau. " +
                    (tagged
                      ? `Đã gắn ${tagIds.length} chủ đề.`
                      : "Bài CHƯA có chủ đề: người soạn có nhờ thì gọi update_exercise_meta với tagIds từ list_topics."),
                }),
              );
              return "Đã tạo bài nháp";
            }}
            onFailure={(reason) =>
              respond?.(
                JSON.stringify({
                  outcome: "failed",
                  reason,
                  note: "KHÔNG tạo được bài. Sửa rồi đề xuất lại.",
                }),
              )
            }
            onReject={() =>
              respond?.(
                JSON.stringify({
                  outcome: "rejected",
                  note: "Người dùng bỏ qua đề xuất tạo bài.",
                }),
              )
            }
          />
        );
      },
    },
    [],
  );

  useHumanInTheLoop(
    {
      name: "update_exercise_meta",
      description:
        "Sửa thông tin chung của một bài code đã có. CHỈ GỬI TRƯỜNG CẦN ĐỔI, tuyệt đối không echo cả bản ghi và không điền 0 cho trường không đổi (tiêu đề, tóm tắt, độ khó, XP thưởng, thời gian, " +
        "bộ nhớ, chủ đề). Trường nào không gửi thì giữ nguyên. Chủ đề là THÊM: tagIds gắn thêm, removeTagIds gỡ đúng id; id có thật lấy từ " +
        "list_topics. xpReward: số nguyên 0–10000, học viên chỉ nhận ở lần giải đúng đầu tiên.",
      parameters: z.object({
        id: z.string(),
        title: z.string().max(200).optional(),
        summary: z.string().max(500).optional(),
        difficulty: difficulty.optional(),
        xpReward: z.number().int().min(0).max(10000).optional(),
        estimatedMinutes: z.number().int().optional(),
        timeLimitMs: z.number().int().optional(),
        memoryLimitKb: z.number().int().optional(),
        tagIds: z
          .array(z.string())
          .optional()
          .describe("Chủ đề GẮN THÊM (chủ đề đang có được giữ). Id có thật lấy từ list_topics; tổng tối đa 8."),
        removeTagIds: z
          .array(z.string())
          .optional()
          .describe("Chủ đề cần GỠ, theo id. Chỉ gửi khi người soạn muốn bỏ chủ đề."),
      }),
      render: ({ status, args, result, respond }) => {
        if (status === "inProgress") return <Composing label="Đang soạn đề xuất…" />;
        if (status === "complete")
          return (
            <SettledProposal
              outcome={readOutcome(result)}
              target={{ kind: "exercise", id: args.id }}
              title="Sửa thông tin bài"
            />
          );
        const { id, ...raw } = args;
        // Chuỗi/mảng rỗng là "không gửi" — xem `sentChanges`.
        const changes = onlyChangedMeta(sentChanges(raw));
        return (
          <ProposalCard
            title="Sửa thông tin bài"
            target={{ kind: "exercise", id }}
            lines={metaChangeLines(changes)}
            confirmLabel="Lưu thay đổi"
            onConfirm={async () => {
              const { tagIds, removeTagIds, ...restAll } = changes;
              // Chỉ gửi trường THỰC SỰ đổi so với bản đang có (đọc ngay lúc lưu).
              const rest = onlyChangedMeta(restAll, (await api.exercises.get(id)) as unknown as Record<string, unknown>);
              // Chủ đề là THÊM/GỠ trên tập đang có, đọc ngay lúc lưu — xem `nextTagIds`.
              const merged =
                tagIds?.length || removeTagIds?.length
                  ? nextTagIds((await api.exercises.get(id)).tagIds ?? [], tagIds, removeTagIds)
                  : undefined;
              await api.exercises.update(id, {
                ...rest,
                ...(merged ? { tagIds: merged } : {}),
              } as Record<string, unknown>);
              await respond?.(
                JSON.stringify({ outcome: "applied", id, note: "Đã lưu thông tin chung." }),
              );
              return "Đã lưu";
            }}
            onFailure={(reason) =>
              respond?.(
                JSON.stringify({
                  outcome: "failed",
                  reason,
                  note: "Thông tin CHƯA đổi. Sửa rồi đề xuất lại.",
                }),
              )
            }
            onReject={() =>
              respond?.(
                JSON.stringify({
                  outcome: "rejected",
                  note: "Người dùng bỏ qua đề xuất sửa thông tin.",
                }),
              )
            }
          />
        );
      },
    },
    [],
  );

  useHumanInTheLoop(
    {
      name: "save_exercise_content",
      description:
        "Lưu đề bài, test case, lời giải mẫu và cấu hình chấm của một bài code. Chỉ gọi SAU KHI đã " +
        "chạy run_solution và validate_exercise_content trả về HỢP LỆ. Mọi language GỬI LÊN phải có " +
        "referenceSolution; cần ít nhất 3 test case và ít nhất một case visibility='public'. " +
        "Lưu là THÊM vào bài, không thay bài: trường không gửi giữ nguyên; languages gộp theo id " +
        "(chỉ gửi ngôn ngữ cần thêm hoặc sửa, ngôn ngữ đang có được giữ cùng lời giải mẫu); " +
        "testCases gộp theo order. Tool này KHÔNG xoá được ngôn ngữ hay test case — người soạn " +
        "tự bỏ trong studio.",
      parameters: z.object({ id: z.string(), content: contentSchema }),
      render: ({ status, args, result, respond }) => {
        if (status === "inProgress") return <Composing label="Đang soạn đề bài…" />;
        const content = args.content as ExerciseContent;
        const cases = content.testCases ?? [];
        // Chỉ liệt kê thứ Lecter GỬI: lưu là gộp, phần không gửi giữ nguyên trong bài.
        const lines = [
          ...(content.statement !== undefined ? ["Đề bài: viết lại"] : []),
          ...(content.ioMode ? [`Chế độ: ${content.ioMode}`] : []),
          content.testCases
            ? `Thêm/sửa ${cases.length} test case (${cases.filter((c) => c.visibility === "public").length} công khai)`
            : "Test case: giữ nguyên",
          content.languages?.length
            ? `Thêm/cập nhật ngôn ngữ: ${content.languages.map((l) => l.id).join(", ")} (ngôn ngữ đang có được giữ)`
            : "Ngôn ngữ: giữ nguyên",
        ];
        if (status === "complete")
          return (
            <SettledProposal
              target={{ kind: "exercise", id: args.id }}
              lines={lines}
              outcome={readOutcome(result)}
              title="Lưu đề bài và test case"
            />
          );
        return (
          <ProposalCard
            title="Lưu đề bài và test case"
            target={{ kind: "exercise", id: args.id }}
            /* Chạy chính lời giải trong `content` này qua bộ chấm. `run_solution` là một tool
               riêng với đoạn code agent tự chọn — đã có lần bộ chấm nhận `print('placeholder')`
               còn thứ lưu xuống là một chương trình khác hẳn. */
            check={async () => api.lecter.checkExerciseContent(await contentAfterProposal(args.id, content))}
            lines={[
              ...lines,
              ...(content.evaluation?.checker ? [`Chấm: ${content.evaluation.checker}`] : []),
            ]}
            confirmLabel="Lưu nội dung"
            onConfirm={async (check) => {
              // Đọc lại ngay lúc lưu, không dùng bản lúc kiểm: giữa hai lần người soạn có thể vừa sửa studio.
              const saved = await api.exercises.saveContent(
                args.id,
                await contentAfterProposal(args.id, content),
              );
              await respond?.(
                JSON.stringify({
                  outcome: "applied",
                  id: args.id,
                  slug: saved.slug,
                  title: saved.title,
                  note:
                    savedWithErrors(
                      check,
                      "Sửa rồi kiểm lại bằng `validate_exercise_content` và đề xuất lưu lại — " +
                        "bài đã nằm trong hệ thống, lần lưu sau chỉ ghi đè.",
                    ) ?? "Đã lưu nội dung bài. Người dùng tự gửi duyệt khi thấy ổn.",
                }),
              );
              return "Đã lưu nội dung";
            }}
            onFailure={(reason) =>
              respond?.(
                JSON.stringify({
                  outcome: "failed",
                  reason,
                  note:
                    "Nội dung CHƯA lưu. Sửa nội dung, kiểm lại bằng validate_exercise_content, " +
                    "rồi đề xuất lại.",
                }),
              )
            }
            onReject={() =>
              respond?.(
                JSON.stringify({
                  outcome: "rejected",
                  note: "Người dùng bỏ qua đề xuất lưu nội dung.",
                }),
              )
            }
          >
            {content.statement && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-medium">Xem đề bài</summary>
                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-2.5 text-xs">
                  {content.statement}
                </pre>
              </details>
            )}
          </ProposalCard>
        );
      },
    },
    [],
  );

  return null;
}
