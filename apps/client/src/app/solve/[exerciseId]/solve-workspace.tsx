"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import { Group, Panel } from "react-resizable-panels";
import {
  ArrowLeftIcon as ArrowLeft,
  BracketsCurlyIcon as Braces,
  CircleNotchIcon as Loader2,
  ConfettiIcon as PartyPopper,
  PlayIcon as Play,
  ArrowCounterClockwiseIcon as RotateCcw,
  CheckIcon as Check,
  XIcon as X
} from "@phosphor-icons/react/ssr";
import { Codey as Bot } from "@codementor/ui/icons";
import { ProblemPicker } from "@/components/workspace/problem-picker";
import { UserMenu } from "@/components/user-menu";
import {
  TAB_META,
  type PaneId,
  type PanesState,
  type TabKind,
} from "@/components/workspace/types";
import {
  LanguageDropdown,
  Pane,
  ResizeHandle,
  useWorkspace,
  WorkspaceProvider,
  useCompactLayout,
} from "@codementor/ui";
import { CodeEditor, FORMATTABLE_LANGUAGES } from "@codementor/editor";
import {
  fileExtension as fileExtensionOf,
  LANGUAGES,
  showValue,
} from "@codementor/solve";
import { type Problem } from "@/data/sample-problem";
import { useResolvedTheme } from "@/lib/store/use-resolved-theme";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { VERDICT_LABELS, type JudgeRunResult } from "@/types/judge";
import {
  judgeFailureFeedback,
  technicalJudgeOutput,
} from "@/lib/judge-feedback";
import { DiscussionPanel } from "@/components/workspace/discussion-panel";
import { CopilotKitProvider } from "@copilotkit/react-core/v2";
import { CodeyMascot } from "@/features/codey/codey-mascot";
import { CodeyPanel } from "@/features/codey/codey-panel";
import {
  CodeyHeaderSync,
  CodeyProblemContext,
  CodeyTools,
  useCodeyHeaders,
} from "@/features/codey/codey-wiring";
import { useCodeDraft } from "./use-code-draft";
import { CodeyProvider, useCodey } from "@/features/codey/session-store";
import type { CodeyRun, MascotState } from "@/features/codey/types";
import { ReportButton } from "@/features/reports/report-button";
import { SaveButton } from "@/features/saved/components/save-button";
import "highlight.js/styles/github-dark.css";

/**
 * Danh sách ngôn ngữ dùng chung với giảng viên/admin (`@codementor/solve`) — trước đây trang
 * này tự khai một danh sách rút gọn (C/C++/Python/Java/JavaScript), nên bài nào chỉ có Go,
 * TypeScript hay PHP thì học viên không giải được dù giảng viên đã đăng.
 */
const languages = LANGUAGES.map((entry) => entry.label);
const monacoLang: Record<string, string> = Object.fromEntries(
  LANGUAGES.map((entry) => [entry.label, entry.monaco ?? entry.id]),
);
const fileExtension: Record<string, string> = Object.fromEntries(
  LANGUAGES.map((entry) => [entry.label, fileExtensionOf(entry.id)]),
);
const languageIdOf: Record<string, string> = Object.fromEntries(
  LANGUAGES.map((entry) => [entry.label, entry.id]),
);
const xpByDifficulty = {
  "Cơ bản": 25,
  "Trung bình": 50,
  "Nâng cao": 80,
} as const;

function TechnicalJudgeDetails({ output }: { output?: string | null }) {
  const detail = technicalJudgeOutput(output);
  if (!detail) return null;
  return (
    <details className="mt-2 text-xs text-text-muted">
      <summary className="cursor-pointer font-sans font-semibold text-text hover:text-navy">
        Chi tiết kỹ thuật
      </summary>
      <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-border-soft p-2 font-mono text-xs whitespace-pre-wrap break-words text-text">
        {detail}
      </pre>
    </details>
  );
}

function JudgeFailureMessage({
  verdict,
  output,
  language,
  sourceCode,
  availableLanguages,
}: {
  verdict: JudgeRunResult["verdict"];
  output?: string | null;
  language: string;
  sourceCode: string;
  availableLanguages: string[];
}) {
  const feedback = judgeFailureFeedback({
    verdict,
    stderr: output,
    language,
    sourceCode,
    availableLanguages,
  });
  if (!feedback && !output) return null;
  return (
    <div className="mt-1 font-sans">
      {feedback && (
        <>
          <p className="font-semibold text-danger">{feedback.title}</p>
          <p className="mt-1 text-text-muted">{feedback.guidance}</p>
        </>
      )}
      <TechnicalJudgeDetails output={output} />
    </div>
  );
}

const initialPanes: PanesState = {
  left: { tabs: ["description", "discussion"], active: "description" },
  editor: { tabs: ["code"], active: "code" },
  console: { tabs: ["testcase", "result", "history"], active: "testcase" },
  ai: { tabs: [], active: null },
};

interface MonacoEditorHandle {
  getAction: (id: string) => { run: () => void } | null;
}

export interface LessonContext {
  courseId: string;
  lessonId: string;
  exerciseId: string;
}

export function SolveWorkspace({
  problem,
  exerciseId,
  backHref = "/practice",
  context,
  assignmentId,
  isWorkspaceExercise = false,
  showCommunity = false,
}: {
  problem: Problem;
  /** Id của bài đang mở — dùng để hỏi bài kế tiếp sau khi nộp đạt. */
  exerciseId?: string;
  backHref?: string;
  context?: LessonContext;
  assignmentId?: string;
  isWorkspaceExercise?: boolean;
  showCommunity?: boolean;
}) {
  const editorTheme = useResolvedTheme();
  const offered = problem.languages?.length
    ? problem.languages
        .map((entry) => entry.label)
        .filter((label) => label in monacoLang)
    : languages;
  const available = offered.length > 0 ? offered : languages;
  const xpReward = problem.xpReward ?? xpByDifficulty[problem.difficulty];
  // XP chỉ cộng ở lần giải đúng ĐẦU TIÊN (submission-service). Đã giải rồi thì không hứa "+X XP".
  const [solved, setSolved] = useState(Boolean(problem.solved));
  /** XP thật sự được cộng ở lượt nộp vừa rồi — backend trả kèm kết quả. */
  const [xpAwarded, setXpAwarded] = useState(0);
  const timeLimitMs = problem.timeLimitMs ?? 1000;
  const memoryLimitKb = problem.memoryLimitKb ?? 128 * 1024;
  const [language, setLanguage] = useState(available[0]);
  const [code, setCode] = useState<Record<string, string>>(problem.starter);
  const editorRef = useRef<MonacoEditorHandle | null>(null);
  const { status: authStatus, user } = useAuth();
  /** Bản đã nộp gần nhất theo ngôn ngữ: nộp rồi thì rời trang không cần cảnh báo. */
  const [submitted, setSubmitted] = useState<Record<string, string>>({});
  useCodeDraft({
    userId: user?.id ?? null,
    exerciseId: exerciseId ?? "practice",
    languages: available,
    language,
    starter: problem.starter,
    code,
    setCode,
    submitted,
  });
  const [running, setRunning] = useState(false);
  const [judgeResult, setJudgeResult] = useState<JudgeRunResult | null>(null);
  const [judgeError, setJudgeError] = useState<string | null>(null);
  const [judgedInput, setJudgedInput] = useState<{
    language: string;
    sourceCode: string;
  } | null>(null);
  const [mascotState, setMascotState] = useState<MascotState>("idle");
  const [celebrating, setCelebrating] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Lần chạy gần nhất, dạng Codey đọc được. `seq` đến từ một bộ đếm chứ không từ nội dung
   *  kết quả: hai lần chạy hỏng giống hệt nhau vẫn phải là hai sự kiện. */
  const [lastRun, setLastRun] = useState<CodeyRun | null>(null);
  const runSeq = useRef(0);
  /** Đếm số lần sửa code — Codey dùng nó để rút lại lời mời khi học viên đã tự sửa. */
  const [codeRevision, setCodeRevision] = useState(0);

  const resetCode = () =>
    setCode((c) => ({ ...c, [language]: problem.starter[language] ?? "" }));
  const formatCode = () =>
    editorRef.current?.getAction("editor.action.formatDocument")?.run();

  const handleCodeChange = (value: string) => {
    setCode((current) => ({ ...current, [language]: value }));
    setCodeRevision((revision) => revision + 1);
    setMascotState("typing");
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setMascotState("idle"), 900);
  };

  /**
   * Chạy thử và nộp bài đi cùng một đường chấm; khác nhau ở hai điểm.
   *
   * Nộp bài gửi kèm `context`, và đó là thứ quyết định bài học có được đánh dấu hoàn thành
   * hay không — chạy thử không được phép ghi tiến độ, nếu không thì bấm "Chạy" một lần là
   * xong bài. Nộp mà ĐẠT thì mở hộp chúc mừng; sai thì không, vì lúc đó thứ người học cần
   * là bảng test case sai, không phải một hộp thoại chắn đường.
   */
  const execute = async (mode: "run" | "submit") => {
    if (authStatus !== "authenticated") {
      setJudgeError("Cần đăng nhập để chấm bài.");
      return;
    }

    setRunning(true);
    setMascotState("loading");
    setJudgeError(null);
    setJudgeResult(null);
    setCelebrating(false);

    try {
      const languageId = languageIdOf[language] ?? language.toLowerCase();
      const sourceCode = code[language] ?? "";
      setJudgedInput({ language, sourceCode });
      if (mode === "submit") setSubmitted((current) => ({ ...current, [language]: sourceCode }));
      const result =
        mode === "run"
          ? await api.judge.run({
              language: languageId,
              sourceCode,
              timeLimitMs,
              memoryLimitKb,
              // Run is intentionally limited to public cases already present in the learner DTO.
              ...(problem.spec ? { spec: problem.spec } : {}),
              testCases: problem.testCases.map((testCase, index) => ({
                order: index + 1,
                ...(testCase.args !== undefined
                  ? { args: testCase.args }
                  : { input: testCase.input ?? "" }),
                expected: testCase.expected,
              })),
            })
          : exerciseId
            ? await api.submissions.create({
                exerciseId,
                ...(assignmentId ? { assignmentId } : {}),
                language: languageId,
                sourceCode,
                idempotencyKey: crypto.randomUUID(),
                ...(context
                  ? { courseId: context.courseId, lessonId: context.lessonId }
                  : {}),
              })
            : (() => {
                throw new Error("Không xác định được bài tập để nộp.");
              })();
      setJudgeResult(result);
      runSeq.current += 1;
      setLastRun({
        seq: runSeq.current,
        failed:
          result.verdict === "accepted"
            ? 0
            : result.totalTests - result.passedTests,
        codeRevision,
      });
      if (mode === "submit") setHistoryVersion((version) => version + 1);
      setMascotState(result.verdict === "accepted" ? "success" : "error");
      if (mode === "submit" && result.verdict === "accepted") {
        // Bản backend cũ chưa trả `xpAwarded`: suy từ việc đã giải trước đó hay chưa.
        setXpAwarded(
          "xpAwarded" in result && typeof result.xpAwarded === "number"
            ? result.xpAwarded
            : solved
              ? 0
              : xpReward,
        );
        setSolved(true);
        setCelebrating(true);
      }
    } catch (cause) {
      setJudgeError(cause instanceof Error ? cause.message : "Không chấm được");
      // Lượt nộp lỗi hệ thống vẫn được ghi (system_error) nên làm mới lịch sử để học viên thấy.
      if (mode === "submit") setHistoryVersion((version) => version + 1);
      // Hạ tầng chấm hỏng KHÔNG phải lỗi của học viên, nên Codey không mời xem giúp: nó không
      // có gì để đọc, và lời mời sẽ dẫn tới một câu trả lời vô nghĩa.
      setLastRun(null);
      setMascotState("error");
    } finally {
      setRunning(false);
    }
  };

  function renderTabContent(kind: TabKind) {
    switch (kind) {
      case "description":
        return (
          <div className="h-full overflow-y-auto p-4">
            <div className="mb-4 border-b border-border-soft pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="mb-1 text-2xs font-semibold tracking-wide text-text-faint uppercase">
                    {isWorkspaceExercise ? "Bài tập nhóm" : "Bài luyện tập"}
                  </div>
                  <h1 className="text-xl font-bold text-navy">
                    {problem.title}
                  </h1>
                </div>
                <div className="flex items-center gap-1">
                  {exerciseId && (
                    <SaveButton
                      compact
                      targetType="EXERCISE"
                      targetId={exerciseId}
                    />
                  )}
                  {exerciseId && (
                    <ReportButton
                      compact
                      targetType="EXERCISE"
                      targetId={exerciseId}
                    />
                  )}
                  <span className="rounded-full bg-border-soft px-2.5 py-1 text-xs font-bold text-navy">
                    {solved ? "Đã giải" : `+${xpReward} XP`}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-xs text-text-muted">
                Độ khó: <b className="text-navy">{problem.difficulty}</b> · Giới
                hạn {timeLimitMs / 1000} giây ·{" "}
                {Math.round(memoryLimitKb / 1024)} MB
              </p>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {problem.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-sm bg-border-soft px-2 py-0.5 text-2xs font-medium text-text"
                >
                  {tag}
                </span>
              ))}
            </div>
            <article className="rich-text">
              <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                {problem.description}
              </ReactMarkdown>
            </article>
            {/* Bài không đặt ràng buộc thì không có gì để đọc — tiêu đề trần đứng một mình
                khiến người học tưởng phần này chưa tải xong. */}
            {problem.constraints.length > 0 && (
              <>
                <div className="mt-4 text-xs font-bold tracking-wide text-text-faint uppercase">
                  Ràng buộc
                </div>
                <ul className="mt-2 list-disc pl-4 text-xs leading-relaxed text-text-muted">
                  {problem.constraints.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        );
      case "discussion":
        return showCommunity && exerciseId ? (
          <DiscussionPanel
            exerciseId={exerciseId}
            editorCode={code[language] ?? ""}
            editorLanguage={language}
          />
        ) : null;
      case "code":
        return (
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-between border-b border-border bg-bg px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate rounded-md border border-border bg-surface px-2.5 py-1.5 font-mono text-xs font-semibold text-navy">
                  solution.{fileExtension[language]}
                </span>
              </div>
              <div className="flex items-center gap-0.5">
                <LanguageDropdown
                  language={language}
                  onChange={setLanguage}
                  languages={available}
                />
                <button
                  onClick={resetCode}
                  title="Khôi phục code mẫu"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted hover:bg-bg hover:text-navy"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                {FORMATTABLE_LANGUAGES.has(monacoLang[language]) && (
                  <button
                    onClick={formatCode}
                    title="Định dạng code"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted hover:bg-bg hover:text-navy"
                  >
                    <Braces className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="min-h-0 flex-1">
              <CodeEditor
                height="100%"
                onMount={(editor) => {
                  editorRef.current = editor;
                }}
                language={monacoLang[language]}
                value={code[language] ?? ""}
                onChange={handleCodeChange}
                theme={editorTheme}
              />
            </div>
          </div>
        );
      case "testcase":
        return (
          <div className="flex h-full flex-col gap-2 overflow-y-auto p-3">
            {(problem.publicTestCases ?? problem.testCases).map((tc, i) => (
              <div
                key={i}
                className="rounded-md border border-border-soft bg-bg p-2.5 font-mono text-xs"
              >
                <div className="mb-1 font-sans text-2xs font-semibold text-text-faint uppercase">
                  {tc.args !== undefined ? "Tham số" : "Đầu vào"}
                </div>
                <pre className="whitespace-pre-wrap text-navy">
                  {(tc.args !== undefined
                    ? tc.args
                        .map(
                          (arg, position) =>
                            `${problem.spec?.parameters[position]?.name ?? `arg${position}`} = ${showValue(arg)}`,
                        )
                        .join("\n")
                    : showValue(tc.input)) || "(rỗng)"}
                </pre>
                <div className="mt-2 mb-1 font-sans text-2xs font-semibold text-text-faint uppercase">
                  {tc.args !== undefined ? "Trả về" : "Đầu ra"}
                </div>
                <pre className="whitespace-pre-wrap text-navy">
                  {showValue(tc.expected) || "(rỗng)"}
                </pre>
              </div>
            ))}
          </div>
        );
      case "result":
        return (
          <div className="h-full overflow-y-auto p-3">
            {running ? (
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang chạy trong
                sandbox...
              </div>
            ) : judgeError ? (
              <div className="flex flex-col items-start gap-2 rounded-md bg-danger-tint p-3 text-xs text-danger">
                <span>{judgeError}</span>
                {authStatus !== "authenticated" && (
                  // Về /login, không đẩy thẳng sang Keycloak: form email/mật khẩu giờ
                  // nằm ngay trên trang của CodeMentor.
                  <Link
                    href="/login"
                    className="font-semibold underline underline-offset-2"
                  >
                    Đăng nhập
                  </Link>
                )}
              </div>
            ) : judgeResult ? (
              <div className="flex flex-col gap-2">
                <div
                  className={`mb-1 flex items-center justify-between rounded-md px-3 py-2 text-xs font-semibold ${
                    judgeResult.verdict === "accepted"
                      ? "bg-success-tint text-success"
                      : "bg-danger-tint text-danger"
                  }`}
                >
                  <span>{VERDICT_LABELS[judgeResult.verdict]}</span>
                  <span>
                    {judgeResult.passedTests}/{judgeResult.totalTests} ·{" "}
                    {judgeResult.runtimeMs} ms
                  </span>
                </div>

                {judgeResult.compileOutput && (
                  <div className="rounded-md bg-danger-tint p-2.5 text-xs">
                    <JudgeFailureMessage
                      verdict={judgeResult.verdict}
                      output={judgeResult.compileOutput}
                      language={judgedInput?.language ?? language}
                      sourceCode={judgedInput?.sourceCode ?? ""}
                      availableLanguages={available}
                    />
                  </div>
                )}

                {judgeResult.cases.map((caseResult) => {
                  const passed = caseResult.verdict === "accepted";
                  return (
                    <div
                      key={caseResult.order}
                      className={`rounded-md p-2.5 font-mono text-xs ${passed ? "bg-success-tint" : "bg-danger-tint"}`}
                    >
                      <div
                        className={`mb-1 flex justify-between font-sans font-semibold ${passed ? "text-success" : "text-danger"}`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {passed ? <Check aria-hidden="true" className="size-3.5" /> : <X aria-hidden="true" className="size-3.5" />}
                          {passed ? "Đạt" : "Không đạt"} —{" "}
                          {caseResult.hidden ? "Test ẩn" : "Test"}{" "}
                          {caseResult.order}
                        </span>
                        <span className="font-normal text-text-faint">
                          {caseResult.runtimeMs} ms
                        </span>
                      </div>
                      {!passed &&
                        !caseResult.hidden &&
                        caseResult.verdict === "wrong_answer" && (
                        <>
                          <div className="text-text-faint">
                            Kết quả mong đợi: {caseResult.expected}
                          </div>
                          <div className="text-text-faint">
                            Kết quả của bạn: {caseResult.actual || "(rỗng)"}
                          </div>
                        </>
                      )}
                      {!passed && (
                        <JudgeFailureMessage
                          verdict={caseResult.verdict}
                          output={caseResult.stderr ?? ""}
                          language={judgedInput?.language ?? language}
                          sourceCode={judgedInput?.sourceCode ?? ""}
                          availableLanguages={available}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-text-faint">
                Nhấn &ldquo;Chạy&rdquo; để biên dịch và xem kết quả.
              </div>
            )}
          </div>
        );
      case "history":
        return exerciseId ? (
          <SubmissionHistory
            exerciseId={exerciseId}
            refreshKey={historyVersion}
          />
        ) : (
          <div className="p-4 text-xs text-text-faint">
            Bài tập này chưa hỗ trợ lịch sử nộp.
          </div>
        );
      case "ai":
        return <CodeyPanel />;
    }
  }

  const codeyHeaders = useCodeyHeaders(problem.title);

  return (
    <CopilotKitProvider
      headers={codeyHeaders}
      // Inspector bật mặc định ở dev và chèn cả banner quảng cáo của CopilotKit vào giữa trang.
      // `showDevConsole` KHÔNG còn điều khiển nó; `enableInspector` mới là cờ đúng.
      enableInspector={false}
      // Tầng Node cùng origin, KHÔNG phải Kong: `apps/client` có hai loại phiên, và phiên đăng
      // nhập bằng mật khẩu không có token nào trong trình duyệt để mà gắn `Authorization`.
      // Tầng đó đọc cookie, gia hạn nếu cần, rồi gắn hộ.
      //
      // Bài mở ngoài ngân hàng (không có `exerciseId`) vẫn dùng được Codey: `practice` chỉ là
      // nhãn gom nhóm trong danh sách lịch sử, không phải khoá phân quyền.
      runtimeUrl={`/api/copilotkit/codey/${encodeURIComponent(exerciseId ?? "practice")}`}
    >
      {/* Trước mọi thứ khác: effect của con chạy theo thứ tự khai báo, và header phải có sẵn
          trước lượt chạy đầu tiên. */}
      <CodeyHeaderSync exerciseTitle={problem.title} />
      <CodeyProblemContext problem={problem} language={language} />
      <CodeyTools
        code={code[language] ?? ""}
        language={languageIdOf[language] ?? language.toLowerCase()}
        judgeResult={judgeResult}
        judgeError={judgeError}
      />
      {/* Provider bọc NGOÀI `WorkspaceProvider`: tab Codey đóng được, và nếu trạng thái hội
          thoại sống trong tab thì đóng tab là mất sạch. Bong bóng mascot cũng đọc context này. */}
      <CodeyProvider
        editorState={mascotState}
        lastRun={lastRun}
        codeRevision={codeRevision}
        exerciseId={exerciseId ?? "practice"}
      >
        <WorkspaceProvider
          initialPanes={
            showCommunity
              ? initialPanes
              : {
                  ...initialPanes,
                  left: { tabs: ["description"], active: "description" },
                }
          }
          tabMeta={TAB_META}
        >
          <WorkspaceBody
            problem={problem}
            backHref={backHref}
            execute={execute}
            running={running}
            renderTabContent={renderTabContent}
            submitLabel={solved ? "Nộp bài" : `Nộp bài · +${xpReward} XP`}
          />
          {celebrating && judgeResult && (
            <SolvedDialog
              result={judgeResult}
              xp={xpAwarded}
              exerciseId={exerciseId}
              backHref={backHref}
              tracked={Boolean(context || assignmentId)}
              onClose={() => setCelebrating(false)}
            />
          )}
        </WorkspaceProvider>
      </CodeyProvider>
    </CopilotKitProvider>
  );
}

function SubmissionHistory({
  exerciseId,
  refreshKey,
}: {
  exerciseId: string;
  refreshKey: number;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Awaited<
    ReturnType<typeof api.submissions.mine>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setLoading(true);
      setError(null);
      void api.submissions
        .mine({ exerciseId, page, limit: 10 })
        .then((result) => {
          if (!cancelled) setData(result);
        })
        .catch((cause: unknown) => {
          if (!cancelled)
            setError(
              cause instanceof Error
                ? cause.message
                : "Không tải được lịch sử nộp",
            );
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [exerciseId, page, refreshKey]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-4 text-xs text-text-muted">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải lịch sử...
      </div>
    );
  }
  if (error) return <div className="p-4 text-xs text-danger">{error}</div>;
  if (!data || data.items.length === 0) {
    return (
      <div className="p-4 text-xs text-text-faint">Chưa có lần nộp nào.</div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 divide-y divide-border-soft overflow-y-auto">
        {data.items.map((submission) => (
          <div
            key={submission.id}
            className="flex items-center gap-3 px-4 py-3 text-xs"
          >
            <span className="w-14 shrink-0 font-semibold text-navy">
              Lần #{submission.attemptNumber}
            </span>
            <span
              className={
                submission.verdict === "accepted"
                  ? "text-success"
                  : "text-danger"
              }
            >
              {VERDICT_LABELS[
                submission.verdict as keyof typeof VERDICT_LABELS
              ] ?? submission.verdict}
            </span>
            <span className="ml-auto text-text-faint">
              {submission.score ?? 0}/100 ·{" "}
              {new Date(submission.submittedAt).toLocaleString("vi-VN")}
            </span>
          </div>
        ))}
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-border-soft px-4 py-2 text-xs">
        <span className="text-text-faint">
          Trang {data.page}/{data.totalPages} · {data.total} lần nộp
        </span>
        <div className="flex gap-2">
          <button
            className="rounded border border-border px-2 py-1 disabled:opacity-40"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Trước
          </button>
          <button
            className="rounded border border-border px-2 py-1 disabled:opacity-40"
            disabled={page >= data.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Sau
          </button>
        </div>
      </div>
    </div>
  );
}

function WorkspaceBody({
  problem,
  backHref,
  execute,
  running,
  renderTabContent,
  submitLabel,
}: {
  problem: Problem;
  backHref: string;
  execute: (mode: "run" | "submit") => void;
  running: boolean;
  renderTabContent: (kind: TabKind) => ReactNode;
  submitLabel: string;
}) {
  const { panes, setActive, openTab, closeTab, maximized } = useWorkspace();
  const { mascotVisible } = useCodey();
  const compact = useCompactLayout();
  const [mobilePane, setMobilePane] = useState<PaneId>("left");
  const aiVisible = panes.ai.tabs.length > 0;
  const visibleMobilePane = mobilePane === "ai" && !aiVisible ? "left" : mobilePane;
  const toggleAi = () => {
    if (aiVisible) {
      closeTab("ai", "ai");
      if (mobilePane === "ai") setMobilePane("left");
    } else {
      openTab("ai", "ai");
      setMobilePane("ai");
    }
  };

  /**
   * Chuyển sang tab Kết quả TRƯỚC khi chấm, không phải sau.
   *
   * Bấm Chạy mà màn hình không đổi gì ngoài cái spinner trong nút thì người dùng không biết
   * có chuyện gì đang xảy ra — kết quả nằm ở một tab họ không nhìn. Chuyển trước để họ thấy
   * ngay dòng "Đang chạy trong sandbox...".
   *
   * Tìm pane nào đang GIỮ tab đó thay vì mặc định `console`: tab kéo thả được, và
   * `openTab` sẽ lôi nó về chỗ cũ, giật mất bố cục người dùng tự sắp.
   */
  const focusResult = (mode: "run" | "submit") => {
    const holder = Object.keys(panes).find((pane) =>
      panes[pane].tabs.includes("result"),
    );
    if (holder) setActive(holder, "result");
    else openTab("console", "result");
    setMobilePane("console");
    execute(mode);
  };

  const leftPane = (
    <Pane<TabKind> id="left" className="min-h-0">
      {renderTabContent}
    </Pane>
  );
  const editorPane = (
    <Pane<TabKind> id="editor" className="min-h-0">
      {renderTabContent}
    </Pane>
  );
  const consolePane = (
    <Pane<TabKind> id="console" className="min-h-0">
      {renderTabContent}
    </Pane>
  );
  const aiPane = (
    <Pane<TabKind> id="ai" className="min-h-0">
      {renderTabContent}
    </Pane>
  );

  const panesById = {
    left: leftPane,
    editor: editorPane,
    console: consolePane,
    ai: aiPane,
  };

  return (
    <div className="flex h-full flex-col">
      <div className="grid min-h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-surface px-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-1">
          <Link
            href={backHref}
            title="Danh sách bài luyện tập"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-bg hover:text-navy"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </Link>
          <ProblemPicker current={problem} />
        </div>

        <div className="col-span-2 row-start-2 flex items-center justify-center gap-2 border-t border-border-soft py-2 md:col-auto md:row-auto md:justify-self-center md:border-0 md:py-0">
          <button
            onClick={() => focusResult("run")}
            disabled={running}
            className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-navy hover:bg-bg disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}{" "}
            Chạy
          </button>
          <button
            onClick={() => focusResult("submit")}
            disabled={running}
            className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-ink hover:bg-primary-hover disabled:opacity-50"
          >
            {submitLabel}
          </button>
          {/* MỘT nút cho Codey. Công tắc bong bóng mascot nằm trong header của chính sidebar —
              nó là tuỳ chọn con của Codey, không phải một chức năng ngang hàng với Chạy/Nộp. */}
          <button
            onClick={toggleAi}
            title={aiVisible ? "Đóng Codey" : "Mở Codey"}
            aria-label={aiVisible ? "Đóng Codey" : "Mở Codey"}
            aria-pressed={aiVisible}
            className={`flex h-8 w-8 items-center justify-center rounded-md ${
              aiVisible
                ? "bg-border-soft text-navy"
                : "text-text-muted hover:bg-bg hover:text-navy"
            }`}
          >
            <Bot className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="col-start-2 row-start-1 flex items-center justify-end gap-1 md:col-auto md:row-auto">
          <UserMenu collapsed placement="down" />
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {maximized ? (
          <div className="h-full">{panesById[maximized as PaneId]}</div>
        ) : compact ? (
          <div className="flex h-full min-h-0 flex-col">
            <div className="grid shrink-0 grid-cols-3 border-b border-border bg-surface text-xs font-semibold text-text-muted">
              {(["left", "editor", "console"] as const).map((pane) => (
                <button
                  key={pane}
                  type="button"
                  aria-current={visibleMobilePane === pane ? "page" : undefined}
                  onClick={() => setMobilePane(pane)}
                  className={`min-h-10 border-b-2 px-2 ${visibleMobilePane === pane ? "border-primary text-navy" : "border-transparent"}`}
                >
                  {pane === "left" ? "Nội dung" : pane === "editor" ? "Code" : "Kết quả"}
                </button>
              ))}
              {aiVisible && (
                <button
                  type="button"
                  aria-current={visibleMobilePane === "ai" ? "page" : undefined}
                  onClick={() => setMobilePane("ai")}
                  className={`col-span-3 min-h-9 border-t border-border-soft ${visibleMobilePane === "ai" ? "text-primary" : ""}`}
                >
                  Codey
                </button>
              )}
            </div>
            <div className="min-h-0 flex-1">{panesById[visibleMobilePane]}</div>
          </div>
        ) : (
          <Group
            key={aiVisible ? "3col" : "2col"}
            orientation="horizontal"
            className="h-full"
          >
            <Panel
              id="left"
              defaultSize={aiVisible ? "33%" : "50%"}
              minSize="18%"
              className="min-h-0"
            >
              {leftPane}
            </Panel>

            <ResizeHandle orientation="horizontal" />

            <Panel
              id="workbench"
              defaultSize={aiVisible ? "34%" : "50%"}
              minSize="25%"
              className="min-h-0"
            >
              <Group orientation="vertical" className="h-full">
                <Panel
                  id="editor"
                  defaultSize="60%"
                  minSize="20%"
                  className="min-h-0"
                >
                  {editorPane}
                </Panel>
                <ResizeHandle orientation="vertical" />
                <Panel
                  id="console"
                  defaultSize="40%"
                  minSize="15%"
                  className="min-h-0"
                >
                  {consolePane}
                </Panel>
              </Group>
            </Panel>

            {aiVisible && (
              <>
                <ResizeHandle orientation="horizontal" />
                <Panel
                  id="ai"
                  defaultSize="33%"
                  minSize="18%"
                  maxSize="45%"
                  className="min-h-0"
                >
                  {aiPane}
                </Panel>
              </>
            )}
          </Group>
        )}
      </div>
      {mascotVisible && <CodeyMascot />}
    </div>
  );
}

/**
 * Xác nhận khi nộp đạt.
 *
 * Trước đây nộp bài và chạy thử cho ra cùng một thứ: một bảng kết quả ở tab người dùng
 * không nhìn. Không có gì đánh dấu rằng lần bấm này khác — rằng bài đã xong.
 *
 * Là dialog thật (`role="dialog"`, `aria-modal`), đóng được bằng Esc, và tự lấy tiêu điểm
 * để bàn phím không rơi lại vào trình soạn code phía sau. Hiệu ứng phóng vào bị tắt khi hệ
 * điều hành báo `prefers-reduced-motion` — với một số người nó gây chóng mặt thật.
 */
function SolvedDialog({
  result,
  xp,
  exerciseId,
  backHref,
  tracked,
  onClose,
}: {
  result: JudgeRunResult;
  xp: number;
  exerciseId?: string;
  backHref: string;
  /** Bài mở từ trong khóa học: tiến độ sẽ được ghi. Luyện tập tự do thì không. */
  tracked: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [next, setNext] = useState<{ id: string; title: string } | null>(null);

  // Khoảnh khắc vừa xong một bài là lúc dễ làm tiếp bài nữa nhất. Hỏng thì im lặng: gợi ý
  // là phần thêm, không được che mất việc chính của hộp thoại là báo bài đã đạt.
  useEffect(() => {
    if (!exerciseId) return;
    let cancelled = false;
    api.recommendations
      .nextExercise(exerciseId)
      .then((result) => {
        if (!cancelled) setNext(result.items[0] ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [exerciseId]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="solved-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-fixed/50 p-4"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 text-center shadow-lg motion-safe:animate-[solved-pop_220ms_ease-out]"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-tint text-success motion-safe:animate-[solved-pop_320ms_ease-out]">
          <PartyPopper className="h-7 w-7" />
        </div>

        <h2 id="solved-title" className="mt-4 text-lg font-bold text-navy">
          Chính xác!
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          {result.passedTests}/{result.totalTests} test case đạt ·{" "}
          {result.runtimeMs} ms ·{" "}
          {xp > 0 ? `+${xp} XP` : "XP của bài đã được nhận ở lần giải đầu"}
        </p>

        <p className="mt-3 text-2xs leading-relaxed text-text-faint">
          {tracked
            ? "Bài học đã được ghi nhận hoàn thành. Quay lại khóa học và tải lại trang để thấy tiến độ cập nhật."
            : "Đây là bài luyện tập tự do nên không gắn với tiến độ khóa học nào."}
        </p>

        {next && (
          <p className="mt-3 text-2xs text-text-faint">
            Có thể bạn muốn thử tiếp:{" "}
            <Link
              href={`/solve/${next.id}`}
              className="font-semibold text-primary hover:underline"
            >
              {next.title}
            </Link>
          </p>
        )}

        <div className="mt-5 flex items-center justify-center gap-2">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-md border border-border px-3 py-2 text-xs font-semibold text-navy hover:bg-bg"
          >
            Ở lại xem code
          </button>
          <Link
            href={backHref}
            className="rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-on-ink hover:bg-primary-hover"
          >
            {tracked ? "Quay lại bài học" : "Quay lại danh sách"}
          </Link>
        </div>
      </div>
    </div>
  );
}
