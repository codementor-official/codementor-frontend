import {
  CodeIcon as Code2,
  FileTextIcon as FileText,
  ClockCounterClockwiseIcon as History,
  ListChecksIcon as ListChecks,
  ChatCenteredTextIcon as MessageSquare,
  TerminalWindowIcon as SquareTerminal,
} from "@phosphor-icons/react/ssr";
import { Codey as Bot } from "@codementor/ui/icons";
import type { PaneState, PanesState, TabMetaMap } from "@codementor/ui";

/** Closed union so this screen's `switch` over tab content stays exhaustive. */
export type TabKind =
  | "description"
  | "discussion"
  | "code"
  | "testcase"
  | "result"
  | "history"
  | "ai";

export type PaneId = "left" | "editor" | "console" | "ai";

export const TAB_META: TabMetaMap = {
  description: {
    label: "Đề bài",
    icon: FileText,
    iconClassName: "text-foreground",
  },
  discussion: {
    label: "Lời giải",
    icon: MessageSquare,
    iconClassName: "text-foreground",
  },
  code: { label: "Code", icon: Code2, iconClassName: "text-foreground" },
  testcase: {
    label: "Testcase",
    icon: ListChecks,
    iconClassName: "text-foreground",
  },
  result: {
    label: "Kết quả",
    icon: SquareTerminal,
    iconClassName: "text-foreground",
  },
  history: {
    label: "Lịch sử nộp",
    icon: History,
    iconClassName: "text-foreground",
  },
  ai: {
    label: "Codey",
    icon: Bot,
    iconClassName: "text-foreground",
    closable: true,
  },
};

export type { PaneState, PanesState };
