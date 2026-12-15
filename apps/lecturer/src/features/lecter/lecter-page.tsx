"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useParams, useRouter } from "next/navigation";
import { BookOpenIcon as BookOpen, CodeIcon as Code2, FileTextIcon as FileText } from "@phosphor-icons/react/ssr";
import { Lecter } from "@codementor/ui/icons";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import { AiRunGate, useToast } from "@codementor/ui";
import {
  CopilotChat,
  CopilotKitProvider,
  useAgent,
} from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import { HistoryRail } from "./history-rail";
import { LecterHumanInTheLoop } from "./hitl";
import { LecterCourseHumanInTheLoop } from "./hitl-course";
import { LecterRoadmapHumanInTheLoop } from "./hitl-roadmap";
import { LecterCertificateHumanInTheLoop } from "./hitl-certificate";
import { LecterComposer } from "./lecter-composer";
import { LecterStatus, LecterUserMessage } from "./messages";
import { ToolRenderers } from "./tool-renderers";

/** Cùng tên với `LangGraphAgent(name="lecter")` ở ai-service và khoá agent trong route runtime. */
const LECTER_AGENT_ID = "lecter";

/** Markdown của repo, không phải của CopilotKit: cùng `.rich-text` mà AI Tutor và studio dùng. */
function Markdown({ content }: { content: string }) {
  return (
    <div className="rich-text break-words text-sm leading-7 [&_pre]:overflow-x-auto">
      <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{content}</ReactMarkdown>
    </div>
  );
}

// Fragment rỗng, không phải `null`: kiểu slot của CopilotKit đòi trả về Element.
function NoCursor() {
  return <></>;
}

/** Slot là component TYPE: khai ở cấp module để danh tính ổn định giữa các lần render. */
function Cursor() {
  return <LecterStatus agentId={LECTER_AGENT_ID} />;
}

function WelcomeContent() {
  return (
    <div className="w-full max-w-xl">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-muted text-foreground">
          <Lecter className="size-7" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Bắt đầu với một ý tưởng bài code
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
          Mô tả chủ đề, đối tượng học viên hoặc yêu cầu bài tập. Lecter sẽ giúp bạn tạo đề bài,
          testcases và lời giải mẫu để bạn xem xét trước khi lưu.
        </p>
        <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
          {[
            [BookOpen, "Soạn bài mới", "Tạo bài tập theo chủ đề và mức độ."],
            [Code2, "Tạo testcase", "Kiểm tra đề bài với input và output rõ ràng."],
            [FileText, "Cải thiện bài có sẵn", "Tìm bài tương tự rồi chỉnh sửa nhanh hơn."],
          ].map(([Icon, title, description]) => (
            <div className="rounded-xl border border-border bg-card p-3" key={title as string}>
              <Icon aria-hidden="true" className="mb-3 size-4 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">{title as string}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{description as string}</p>
            </div>
          ))}
        </div>
    </div>
  );
}

function EmptyStateOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 flex w-full items-center justify-center px-5 pb-28 text-center">
      <WelcomeContent />
    </div>
  );
}

function ChatPanel({ threadId, onRunEnd }: { threadId: string; onRunEnd: () => void }) {
  const toast = useToast();
  const { agent } = useAgent({ agentId: LECTER_AGENT_ID });
  const running = agent.isRunning;
  const empty = agent.messages.length === 0;
  const wasRunning = useRef(false);
  const runHadMessages = useRef(false);

  // Lượt vừa kết thúc = server vừa ghi xong hội thoại; nạp lại rail để tiêu đề mới xuất hiện.
  // Trừ lượt nạp lịch sử: `connectAgent` cũng bật `isRunning`, nên mỗi lần mở một hội thoại cũ
  // từng kéo theo một lần nạp lại danh sách vô ích. Lượt thật luôn bắt đầu khi đã có tin người
  // dùng; lượt nạp lịch sử bắt đầu từ khung trống.
  useEffect(() => {
    if (running && !wasRunning.current) runHadMessages.current = !empty;
    if (wasRunning.current && !running && runHadMessages.current) onRunEnd();
    wasRunning.current = running;
  }, [running, empty, onRunEnd]);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative min-h-0 w-full flex-1">
        <AiRunGate running={running}>
        <CopilotChat
          agentId={LECTER_AGENT_ID}
          /* Bỏ prop này là hội thoại bị tách: CopilotKit tự sinh một threadId ngẫu nhiên
             (`providedThreadId ?? randomUUID()`) rồi GHI ĐÈ `agent.threadId`, nên server lưu
             dưới một id khác với id mà rail đang hiển thị — mỗi lần mount là một phiên mới. */
          threadId={threadId}
          messageView={{
            assistantMessage: { markdownRenderer: Markdown },
            userMessage: LecterUserMessage,
            /* `connectAgent` (nạp lịch sử khi mở hội thoại) cũng bật `isRunning`, và CopilotKit vẽ
               chấm "đang chạy" theo đúng cờ đó — nên lúc chờ nạp, chấm đen nằm trơ ở góc trên khung
               chat trống. Lượt thật luôn có tin của người dùng trước, nên ẩn khi trống là đủ. */
            cursor: empty ? NoCursor : Cursor,
          }}
          /* Slot, không phải prop: `inputValue`/`onInputChange`/`onSubmitMessage` truyền
             thẳng cho <CopilotChat> đều bị chính nó ghi đè. Xem `lecter-composer.tsx`. */
          input={LecterComposer}
          /* Không có prop này thì lỗi của một lượt chỉ đi vào console: người soạn thấy chat im
             lặng và không biết là phải gõ lại. */
          onError={(event) => {
            // Kiểu của prop này gộp cả `onError` của <div>, nên phải thu hẹp trước khi đọc.
            if (!("error" in event)) return;
            toast.error(event.error.message || "Lượt này hỏng. Thử lại giúp mình.");
          }}
          welcomeScreen={false}
        />
        </AiRunGate>
        {empty && <EmptyStateOverlay />}
      </div>
    </div>
  );
}

/** Nạp lại danh sách hội thoại. Rail nằm ở layout, khung chat nằm ở page: đây là đường nối. */
const ReloadHistoryContext = createContext<() => void>(() => undefined);

/**
 * Khung bao `/lecter` và `/lecter/[id]`: giữ danh sách hội thoại.
 *
 * Nằm ở layout chứ không ở page vì page remount mỗi lần `[id]` đổi. Khi rail còn nằm trong page,
 * bấm một hội thoại là danh sách bị dựng lại từ đầu và tải lại — chớp trắng cả cột.
 */
export function LecterLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const routeId = useParams<{ id?: string }>().id;
  const [reloadKey, setReloadKey] = useState(0);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  // Đổi hội thoại là điều hướng thật: URL đổi thì `threadId` đổi, CopilotKit gọi lại
  // `/agent/lecter/connect`, và route runtime phát lại lịch sử từ `ai_agent_sessions`.
  const openThread = useCallback((id: string) => router.push(`/lecter/${id}`), [router]);
  const newThread = useCallback(
    () => router.push(`/lecter/${crypto.randomUUID()}`),
    [router],
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1">
        <HistoryRail
          activeId={routeId ?? ""}
          collapsed={railCollapsed}
          onNew={newThread}
          onPick={openThread}
          onToggle={() => setRailCollapsed((value) => !value)}
          reloadKey={reloadKey}
        />
        <ReloadHistoryContext.Provider value={reload}>{children}</ReloadHistoryContext.Provider>
      </div>
    </div>
  );
}

export function LecterPage() {
  const router = useRouter();
  const reloadHistory = useContext(ReloadHistoryContext);
  // Hội thoại đang mở nằm trong URL, không phải trong state. Trước đây nó là `useState`, nên bấm
  // "Mở Studio" rồi nhấn Back là quay về `/lecter` trắng trơn — hội thoại vừa nãy không có địa
  // chỉ nào để quay lại. `/lecter` và `/lecter/[id]` dùng chung đúng component này.
  const routeId = useParams<{ id?: string }>().id;
  // Id cho lần mở `/lecter` trần. Sinh một lần rồi đẩy vào URL ngay, chứ không đợi tin nhắn đầu:
  // người soạn có thể bấm "Mở Studio" từ thẻ kết quả trước khi kịp gõ gì thêm.
  const [freshId] = useState(() => crypto.randomUUID());
  const threadId = routeId ?? freshId;

  useEffect(() => {
    // `replace` chứ không `push`: `/lecter` trần không đáng chiếm một mục trong lịch sử trình
    // duyệt, Back từ đây phải về trang trước đó chứ không kẹt lại chính nó.
    if (!routeId) router.replace(`/lecter/${freshId}`);
  }, [routeId, freshId, router]);

  return (
    <CopilotKitProvider
      // Inspector bật mặc định ở dev và chèn cả banner quảng cáo sản phẩm của CopilotKit
      // vào giữa trang giảng viên. `showDevConsole` KHÔNG còn điều khiển nó (đã deprecated);
      // `enableInspector` mới là cờ đúng.
      enableInspector={false}
      // Tầng Node cùng origin, không phải Kong: xem `app/api/copilotkit/[[...path]]/route.ts`.
      runtimeUrl="/api/copilotkit"
    >
      <ToolRenderers />
      <LecterHumanInTheLoop />
      <LecterCourseHumanInTheLoop />
      <LecterRoadmapHumanInTheLoop />
      <LecterCertificateHumanInTheLoop />
      <ChatPanel onRunEnd={reloadHistory} threadId={threadId} />
    </CopilotKitProvider>
  );
}
