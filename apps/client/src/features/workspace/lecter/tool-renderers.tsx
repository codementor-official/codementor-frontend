"use client";

import {
  FileTextIcon as FileText,
  ListChecksIcon as ListChecks,
  PlayIcon as Play,
  MagnifyingGlassIcon as Search,
  TagIcon as Tags,
  FileCodeIcon as FileCode
} from "@phosphor-icons/react/ssr";
import { useRenderTool } from "@copilotkit/react-core/v2";
import { ToolStep as ToolRow } from "@codementor/ui";
import { z } from "zod";

/**
 * Tool call hiện thành một dòng có nhãn tiếng Việt, không phải một khoảng trắng.
 *
 * Không đăng ký renderer thì CopilotKit vẽ tool call thành RỖNG: người soạn thấy Lecter im lặng
 * ba mươi giây rồi đột nhiên trả lời, và không có cách nào biết nó vừa chạy thử lời giải hay
 * vừa bỏ cuộc. Đây là nửa còn lại của "thấy agent đang làm gì".
 */

/** Dòng đầu của kết quả đủ để biết pass hay fail; phần còn lại là chi tiết cho model. */
function firstLine(result: string | undefined, max = 160): string | undefined {
  const line = result?.split("\n")[0]?.trim();
  if (!line) return undefined;
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

/** Đăng ký renderer cho tám tool server của bề mặt nhóm học. Gọi một lần trong CopilotKitProvider. */
export function LecterToolRenderers() {
  useRenderTool(
    {
      name: "search_workspace_exercises",
      parameters: z.object({ query: z.string().optional() }),
      render: ({ status, parameters, result }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label={`Tìm bài trong nhóm: “${parameters?.query ?? ""}”`}
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_workspace_exercise",
      parameters: z.object({ exercise_id: z.string().optional() }),
      render: ({ status }) => (
        <ToolRow
          icon={<Search aria-hidden="true" className="size-3.5" />}
          label="Đọc một bài của nhóm"
          status={status}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "read_workspace_document",
      parameters: z.object({ document_id: z.string().optional() }),
      render: ({ status, result }) => (
        <ToolRow
          icon={<FileText aria-hidden="true" className="size-3.5" />}
          label="Đọc tài liệu đính kèm"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
        />
      ),
    },
    [],
  );

  useRenderTool(
    {
      name: "search_workspace_document",
      parameters: z.object({ query: z.string().optional() }),
      render: ({ status, parameters }) => (
        <ToolRow
          icon={<FileText aria-hidden="true" className="size-3.5" />}
          label={`Tìm trong tài liệu: “${parameters?.query ?? ""}”`}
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
          label="Kiểm nội dung trước khi đưa vào form"
          status={status}
          detail={status === "complete" ? firstLine(result) : undefined}
          failed={Boolean(result?.startsWith("CHƯA LƯU ĐƯỢC"))}
        />
      ),
    },
    [],
  );

  return null;
}

export { ToolRow };
