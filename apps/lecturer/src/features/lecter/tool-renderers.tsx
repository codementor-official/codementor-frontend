"use client";

import {
  FileTextIcon as FileText,
  ListChecksIcon as ListChecks,
  PlayIcon as Play,
  MagnifyingGlassIcon as Search,
  TagIcon as Tags,
  FileCodeIcon as FileCode
} from "@phosphor-icons/react/ssr";
import { useDefaultRenderTool, useRenderTool } from "@copilotkit/react-core/v2";
import { ToolStep as ToolRow } from "@codementor/ui";
import { z } from "zod";

/**
 * Toolcall hiện thành một dòng có nhãn tiếng Việt, không phải JSON thô.
 *
 * Đây là nửa còn lại của yêu cầu "thấy agent đang làm gì thay vì xem indicator quay": trạng thái
 * tổng thể nằm ở `StatusBadge` trên đầu khung chat, còn từng bước cụ thể nằm ở đây.
 */

/** Dòng đầu của kết quả judge đã đủ để biết pass hay fail; phần còn lại là chi tiết cho model. */
function firstLine(result: string | undefined, max = 160): string | undefined {
  if (!result) return undefined;
  const line = result.split("\n")[0]?.trim();
  if (!line) return undefined;
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

/** Đăng ký renderer cho từng tool phía server. Gọi một lần trong cây con của CopilotKitProvider. */
export function ToolRenderers() {
  useRenderTool(
    {
      name: "search_exercises",
      parameters: z.object({ query: z.string() }),
      render: ({ status, parameters, result }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label={`Tìm bài đã có: “${parameters?.query ?? ""}”`}
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_exercise",
      parameters: z.object({ exercise_id: z.string() }),
      render: ({ status }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label="Đọc chi tiết một bài"
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "list_topics",
      parameters: z.object({}),
      render: ({ status }) => (
        <ToolRow
          icon={<Tags aria-hidden="true" className="size-3.5" />}
          label="Lấy danh sách chủ đề"
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "generate_starter",
      parameters: z.object({ languages: z.array(z.string()).optional() }),
      render: ({ status, parameters }) => (
        <ToolRow
          icon={<FileCode aria-hidden="true" className="size-3.5" />}
          label={`Sinh mã khởi tạo${parameters?.languages?.length ? ` (${parameters.languages.join(", ")})` : ""}`}
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "run_solution",
      parameters: z.object({ language: z.string().optional() }),
      render: ({ status, parameters, result }) => (
        <ToolRow
          icon={<Play aria-hidden="true" className="size-3.5" />}
          label={`Chạy thử lời giải${parameters?.language ? ` bằng ${parameters.language}` : ""}`}
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          // "Chạy được…" = chạy để lấy đáp án, chưa có gì để chấm: không phải lỗi.
          failed={Boolean(result && !/^(verdict=accepted|Chạy được)/.test(result))}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "validate_exercise_content",
      parameters: z.object({}),
      render: ({ status, result }) => (
        <ToolRow
          icon={<ListChecks aria-hidden="true" className="size-3.5" />}
          label="Kiểm nội dung trước khi lưu"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          failed={Boolean(result?.startsWith("CHƯA LƯU ĐƯỢC"))}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "search_courses",
      parameters: z.object({ query: z.string() }),
      render: ({ status, parameters, result }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label={`Tìm khóa học: “${parameters?.query ?? ""}”`}
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_course",
      parameters: z.object({ course_id: z.string() }),
      render: ({ status }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label="Đọc khóa học và cây chương trình"
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_lesson_content",
      parameters: z.object({ lesson_id: z.string() }),
      render: ({ status }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label="Đọc nội dung bài học"
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "validate_curriculum",
      parameters: z.object({}),
      render: ({ status, result }) => (
        <ToolRow
          icon={<ListChecks aria-hidden="true" className="size-3.5" />}
          label="Kiểm cây chương trình trước khi lưu"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          // Cùng chuỗi mở đầu với `validate_exercise_content`, và cả hai cùng dùng nó để báo
          // "sẽ xóa mất dữ liệu" — dấu hiệu quan trọng nhất, phải hiện đỏ chứ không lẫn vào.
          failed={Boolean(result?.startsWith("CHƯA LƯU ĐƯỢC") || result?.startsWith("CHƯA KIỂM ĐƯỢC"))}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "search_roadmaps",
      parameters: z.object({ query: z.string() }),
      render: ({ status, parameters, result }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label={`Tìm lộ trình: “${parameters?.query ?? ""}”`}
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_roadmap",
      parameters: z.object({ roadmap_id: z.string() }),
      render: ({ status }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label="Đọc lộ trình và danh sách khóa học"
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "validate_roadmap_courses",
      parameters: z.object({}),
      render: ({ status, result }) => (
        <ToolRow
          icon={<ListChecks aria-hidden="true" className="size-3.5" />}
          label="Kiểm danh sách khóa học trước khi lưu"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          // Cùng hai chuỗi mở đầu với hai tool kiểm kia — xem chú thích ở `validate_curriculum`.
          failed={Boolean(result?.startsWith("CHƯA LƯU ĐƯỢC") || result?.startsWith("CHƯA KIỂM ĐƯỢC"))}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "list_certificate_templates",
      parameters: z.object({}),
      render: ({ status, result }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label="Xem các mẫu chứng chỉ"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_certificate_template",
      parameters: z.object({ template_id: z.string() }),
      render: ({ status }) => (
        <ToolRow icon={<Search aria-hidden="true" className="size-3.5" />} label="Đọc mẫu chứng chỉ" status={status} />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "validate_certificate_design",
      parameters: z.object({}),
      render: ({ status, result }) => (
        <ToolRow
          icon={<ListChecks aria-hidden="true" className="size-3.5" />}
          label="Kiểm thiết kế chứng chỉ trước khi lưu"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          failed={Boolean(result?.startsWith("CHƯA LƯU ĐƯỢC"))}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_document",
      parameters: z.object({ document_id: z.string() }),
      render: ({ status, result }) => (
        <ToolRow
          icon={<FileText aria-hidden="true" className="size-3.5" />}
          label="Đọc tài liệu đính kèm"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          failed={Boolean(
            result?.startsWith("Không tìm thấy") || result?.includes("KHÔNG thành công"),
          )}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "search_document",
      parameters: z.object({ query: z.string() }),
      render: ({ status, parameters }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label={`Tìm trong tài liệu: \u201c${parameters?.query ?? ""}\u201d`}
          status={status}
        />
      ),
    },
    [],
  );

  // Tool nào chưa có renderer riêng vẫn hiện được, thay vì biến mất khỏi hội thoại.
  useDefaultRenderTool();
  return null;
}

export { ToolRow };
