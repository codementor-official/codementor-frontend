"use client";

import { useAgent } from "@copilotkit/react-core/v2";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckIcon as Check, CircleNotchIcon as Loader2, WarningIcon as TriangleAlert, XIcon as X } from "@phosphor-icons/react/ssr";
import { Button, useToast } from "@codementor/ui";
import { ApiClientError } from "@codementor/api-client";
import { api, type WriteCheck } from "@/lib/api";
import { ContentCreatedCard } from "./content-created-card";

/**
 * Hộp xác nhận cho một đề xuất ghi của Lecter.
 *
 * Việc ghi do CHÍNH hộp này thi hành, bằng `api.exercises.*` — tức bằng token của người đang ngồi
 * trước màn hình, đi qua đúng guard `@Roles('lecturer')` của exercise-service. ai-service không
 * cầm credential ghi nào; nó chỉ đề xuất.
 */
/**
 * Kết cục của một đề xuất, dạng CHUỖI mà `respond()` đã trả về.
 *
 * Đây là thứ duy nhất còn lại sau khi tải lại trang: `ProposalCard` giữ kết cục trong `useState`,
 * còn lịch sử hội thoại chỉ mang theo `result` của lời gọi tool. Vì vậy `respond()` trả JSON —
 * xem `hitl.tsx`. Hội thoại lưu trước thay đổi đó có `result` là văn xuôi; parse hỏng thì rơi về
 * `null` chứ không được ném lỗi.
 */
/**
 * Nội dung mà một đề xuất đụng tới. Bài code, khóa học và lộ trình nằm ở hai service và ba route
 * studio, nên mọi chỗ đọc trạng thái hay dựng link đều phải rẽ theo `kind`.
 */
export interface ContentTarget {
  /** `certificate` = mẫu chứng chỉ (ADR 0005): không có studio, không qua duyệt nội dung. */
  kind: "exercise" | "course" | "roadmap" | "certificate";
  /** Vắng với `create_*`: id chỉ có sau khi tạo, nằm trong `outcome`. */
  id?: string;
}

const STUDIO_SEGMENT: Record<Exclude<ContentTarget["kind"], "certificate">, string> = {
  exercise: "exercises",
  course: "courses",
  roadmap: "roadmaps",
};

export const CONTENT_KIND_LABELS: Record<ContentTarget["kind"], string> = {
  exercise: "Bài code",
  course: "Khóa học",
  roadmap: "Lộ trình",
  certificate: "Mẫu chứng chỉ",
};

export function studioHref({ kind, id }: Required<ContentTarget>): string {
  if (kind === "certificate") return `/certificates/${id}`;
  return `/${STUDIO_SEGMENT[kind]}/${id}/studio`;
}

export interface ProposalOutcome {
  outcome: "applied" | "rejected" | "failed";
  id?: string;
  slug?: string;
  title?: string;
  reason?: string;
  /** Chỉ `create_exercise` đặt: bài mới LUÔN là nháp (`exercises.status @default(draft)`). */
  status?: "draft";
  /** Câu chỉ dẫn dành cho model, không hiện lên giao diện. */
  note?: string;
}

/**
 * Câu lỗi backend, dạng model đọc được.
 *
 * `ApiClientError.message` chỉ là "Request failed with status 400" — vô dụng. Thứ nói rõ sai ở
 * đâu nằm trong `.body.message`, và nó là MẢNG khi lỗi đến từ `ValidationPipe` của Nest
 * ("media.url must be an URL address"), là chuỗi khi đến từ tầng domain.
 *
 * Xuất ra ngoài vì có hơn một chỗ bắt lỗi: `save_lesson_contents` chạy vòng lặp PUT nên nó tự
 * bắt, và bản đầu tiên của nó chỉ đọc `cause.message` rồi ném lại một `Error` thường — chi tiết
 * mất sạch ở cả hai tầng, agent nhận đúng câu "Request failed with status 400" và không sửa nổi.
 */
export function describeApiError(cause: unknown): string {
  const body =
    cause instanceof ApiClientError ? (cause.body as { message?: string | string[] }) : undefined;
  const detail = Array.isArray(body?.message) ? body.message.join("; ") : body?.message;
  return detail ?? (cause instanceof Error ? cause.message : "Không áp dụng được");
}

export function readOutcome(result: string | undefined): ProposalOutcome | null {
  if (!result) return null;
  try {
    const parsed = JSON.parse(result) as ProposalOutcome;
    return parsed && typeof parsed.outcome === "string" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Câu báo cho agent khi người soạn bấm lưu DÙ nội dung còn lỗi.
 *
 * Từ khi lỗi thôi khoá nút, đây là đường duy nhất để agent biết: lệnh ghi thành công nên nó
 * không nhận `onFailure`, và nếu chỉ nhận "đã lưu" thì nó chuyển sang bước kế tiếp trong khi
 * người soạn vừa đọc một khối cảnh báo hứa rằng nó sẽ sửa tiếp.
 *
 * `undefined` khi không còn lỗi, để nơi gọi rơi về câu báo thành công bình thường.
 */
export function savedWithErrors(check: WriteCheck | null, fix: string): string | undefined {
  const errors = check?.errors ?? [];
  if (errors.length === 0) return undefined;
  return (
    "Người dùng đã lưu DÙ CÒN LỖI, để không mất công soạn. Phần còn phải sửa: " +
    errors.join("; ") +
    ". " +
    fix
  );
}

/**
 * Một đề xuất ĐÃ xử lý xong, nạp lại từ lịch sử.
 *
 * Không có nút, và đó là điểm chính. Trước đây nhánh `complete` của `useHumanInTheLoop` không
 * được xử lý, nên sau khi tải lại trang một đề xuất đã áp dụng hiện lại nguyên thẻ xác nhận: bấm
 * "Tạo bài nháp" lần nữa là tạo thêm một bài trùng, bấm "Lưu nội dung" là PUT lại. Ở trạng thái
 * này `respond` là `undefined` nên agent cũng không biết gì mà sửa.
 *
 * Cũng nhờ đổi component mà `ProposalCard` không mount nữa: nó gọi `GET /exercises/{id}` lúc
 * mount để cảnh báo bài công khai, và mỗi thẻ lịch sử là một request thừa mỗi lần mở hội thoại.
 */
export function SettledProposal({
  title,
  outcome,
  lines,
  target,
}: {
  title: string;
  outcome: ProposalOutcome | null;
  /** Tóm tắt để hiện lại trên thẻ kết quả; cùng mảng đã đưa cho `ProposalCard`. */
  lines?: string[];
  /**
   * Nội dung được sửa. Với `create_*` thì id chỉ có trong `outcome`, không có trong args.
   *
   * Bắt buộc, kể cả khi chỉ có `kind`: trước đây nó tùy chọn và rơi về `"exercise"`, nên
   * `create_course` vẽ thẻ dẫn sang `/exercises/<id khóa học>/studio`.
   */
  target: ContentTarget;
}) {
  if (outcome?.outcome === "failed") {
    return (
      <p className="my-2 flex items-start gap-2 text-sm text-destructive">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Không lưu được: {outcome.reason ?? "không rõ lý do"}
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Lecter đã nhận lỗi này và sẽ sửa lại đề xuất.
          </span>
        </span>
      </p>
    );
  }

  if (outcome?.outcome === "rejected") {
    return (
      <p className="my-2 flex items-center gap-2 text-sm text-muted-foreground">
        <X aria-hidden="true" className="size-4" />
        Đã bỏ qua: {title}
      </p>
    );
  }

  const id = target.id ?? outcome?.id;
  if (outcome?.outcome === "applied" && id) {
    return (
      <ContentCreatedCard
        detail={target.kind === "certificate" ? undefined : { kind: target.kind, id }}
        href={studioHref({ kind: target.kind, id })}
        kindLabel={CONTENT_KIND_LABELS[target.kind]}
        lines={lines}
        status={outcome.status}
        title={outcome.title ?? title}
      />
    );
  }

  // Hội thoại lưu trước khi `respond()` trả JSON: không có id để dựng đường sang studio, nên
  // giữ nguyên dòng cũ thay vì hiện một thẻ không bấm được.
  return (
    <p className="my-2 flex items-center gap-2 text-sm text-muted-foreground">
      <Check aria-hidden="true" className="size-4 text-success" />
      Đã áp dụng: {title}
    </p>
  );
}

/** Đủ để cảnh báo; `Exercise`, `Course` và `Roadmap` đều rót vừa hình dạng này. */
interface CourseLikeInfo {
  status?: string;
}

const REMOVAL_LABELS: Record<string, string> = {
  chapter: "Chương",
  lesson: "Bài",
  course: "Khóa học",
};

export interface ProposalCardProps {
  title: string;
  /** Tóm tắt thay đổi, mỗi dòng một ý. Đủ để duyệt mà không phải mở studio. */
  lines: string[];
  children?: ReactNode;
  /** Có `id` thì hộp sẽ tự đọc trạng thái từ backend để cảnh báo. `kind` để dựng link studio. */
  target: ContentTarget;
  /**
   * Hàm kiểm chạy trên ĐÚNG payload sắp ghi, gọi lúc thẻ hiện ra.
   *
   * Đây là điểm khác của thiết kế: trước đây việc kiểm là một tool agent tùy ý gọi, với một
   * payload nó tự chọn — nên nó có thể validate một mảng rồi gửi đi lưu một mảng khác, và đã
   * làm đúng như vậy. Ở đây kiểm nằm TRÊN đường ghi, chạy trên chính payload sắp gửi.
   *
   * `errors` KHÔNG khoá nút: chặn lưu là bắt người soạn vứt cả bài vừa dựng vì một lời giải mẫu
   * chạy sai, mà họ thì không sửa được payload của model. Chúng hiện thành cảnh báo và được báo
   * ngược cho agent qua `savedWithErrors`. Chỉ việc xoá ngoài ý muốn mới còn khoá nút.
   */
  check?: () => Promise<WriteCheck>;
  confirmLabel?: string;
  /**
   * Thi hành lệnh ghi. Nhận luôn kết quả kiểm để báo NGƯỢC cho agent những lỗi còn lại.
   *
   * Trước đây lỗi khoá nút nên agent chỉ nhận `rejected` kèm một câu chung chung. Giờ lưu được
   * kể cả khi còn lỗi, nên nếu không đưa danh sách này sang thì agent tưởng mọi thứ đã xong và
   * chuyển bước — còn người soạn thì vừa đọc một khối cảnh báo hứa rằng nó sẽ sửa tiếp.
   */
  onConfirm: (check: WriteCheck | null) => Promise<string>;
  onReject: () => void | Promise<void>;
  /**
   * Backend từ chối lệnh ghi. Bắt buộc phải báo NGƯỢC cho agent, không chỉ hiện toast: người
   * soạn không sửa được payload do model sinh ra, nên nếu agent không biết là mình vừa sai thì
   * hộp này thành ngõ cụt — chỉ còn nút "Bỏ qua".
   */
  onFailure: (reason: string) => void | Promise<void>;
}

export function ProposalCard({
  title,
  lines,
  children,
  target,
  check,
  confirmLabel = "Xác nhận",
  onConfirm,
  onReject,
  onFailure,
}: ProposalCardProps) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [settled, setSettled] = useState<"applied" | "rejected" | "failed" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // Nội dung đã công khai thì học viên đang học nó; sửa là thay đổi thứ người khác đang nhìn
  // thấy. Đọc từ backend NGAY TRONG hộp, không lấy từ tham số tool: model không đặt được nó.
  const [info, setInfo] = useState<CourseLikeInfo | null>(null);

  const { kind, id } = target;
  useEffect(() => {
    // Mẫu chứng chỉ không có trạng thái duyệt để đọc.
    if (!id || kind === "certificate") return;
    let cancelled = false;
    const read =
      kind === "course"
        ? api.courses.get(id)
        : kind === "roadmap"
          ? api.roadmaps.get(id)
          : api.exercises.get(id);
    read
      .then((found) => !cancelled && setInfo(found as CourseLikeInfo))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [kind, id]);

  // Backend từ chối MỌI lệnh ghi khi nội dung đang chờ duyệt (422). Chặn nút ở đây thay vì để
  // người soạn bấm rồi ăn lỗi — và agent thì không có gì để sửa cho đúng.
  const frozen = info?.status === "pending_review";

  const [checked, setChecked] = useState<WriteCheck | null>(null);
  const [checking, setChecking] = useState(Boolean(check));
  // Qua ref và chạy đúng MỘT lần: `check` là prop hàm, caller dựng inline nên nó đổi danh tính
  // mỗi render. Đưa thẳng vào deps là một vòng lặp vô hạn gọi bộ chấm. Thẻ này ứng với một đề
  // xuất cố định, payload không đổi trong đời nó, nên chạy lại là thừa.
  const checkRef = useRef(check);
  useEffect(() => {
    const run = checkRef.current;
    if (!run) return;
    let cancelled = false;
    run()
      .then((result) => !cancelled && setChecked(result))
      // Không kiểm được thì KHÔNG khoá nút: mất mạng tới ai-service không phải lý do để chặn
      // một lệnh ghi mà backend vẫn sẽ tự kiểm lại.
      .catch(() => undefined)
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const removals = useMemo(
    () =>
      (checked?.removals ?? []).map(
        (item) => `${REMOVAL_LABELS[item.kind] ?? "Mục"} "${item.title}"`,
      ),
    [checked],
  );
  const failing = checked?.errors ?? [];
  /**
   * Xoá NGOÀI Ý MUỐN — thứ duy nhất còn khoá được nút.
   *
   * Mọi lỗi khác giờ chỉ là cảnh báo: chặn lưu là bắt người soạn vứt cả bài vừa dựng vì một
   * lời giải mẫu chạy sai, và họ không sửa được payload của model — chỉ còn nút "Bỏ qua".
   * Lưu một nội dung còn lỗi thì tệ nhất là backend từ chối, và câu từ chối đi ngược về agent.
   *
   * Xoá thì khác hẳn: `save_curriculum` thay TOÀN BỘ cây, nên một payload quên echo id sẽ xoá
   * chương/bài cùng `lesson_progress` của mọi học viên đang học, không khôi phục được. Và nó
   * gần như luôn là model quên, không phải giảng viên muốn — muốn thật thì id đã nằm trong
   * `removeIds` và `declared` là true.
   */
  const undeclared = (checked?.removals ?? []).filter((item) => !item.declared).length;
  // Hậu quả của việc gỡ KHÁC nhau giữa hai domain, và nói sai là làm người soạn sợ nhầm chỗ:
  // `lesson_progress` treo ở bài học nên xóa một chương là mất tiến độ thật và không lấy lại được.
  // Gỡ một khóa khỏi lộ trình thì `course_enrollments` của khóa đó vẫn nguyên — chỉ phần trăm
  // hoàn thành lộ trình được tính lại trên số khóa còn lại.
  const removalNotice =
    target.kind === "roadmap"
      ? `Sẽ GỠ ${removals.length} khóa học khỏi lộ trình. Tiến độ trong từng khóa vẫn còn, nhưng phần trăm hoàn thành lộ trình của học viên đang theo sẽ đổi.`
      : `Sẽ XÓA ${removals.length} mục. Tiến độ của học viên ở phần này mất theo và không khôi phục được.`;

  // Cùng một hình dạng với lúc nạp lại từ lịch sử. Trạng thái cục bộ này chỉ phủ khoảng khắc
  // giữa lúc bấm nút và lúc lời gọi tool chuyển sang `complete`.
  if (settled) {
    return (
      <SettledProposal
        outcome={{ outcome: settled, reason: failure ?? undefined }}
        target={target}
        title={title}
      />
    );
  }

  const apply = async () => {
    setBusy(true);
    try {
      const message = await onConfirm(checked);
      setSettled("applied");
      toast.success(message);
    } catch (cause) {
      // Thông điệp của backend nói rõ thiếu gì; đừng thay bằng câu chung chung.
      const reason = describeApiError(cause);
      setFailure(reason);
      setSettled("failed");
      toast.error(reason);
      await onFailure(reason);
    }
  };

  return (
    <section className="my-2 rounded-lg border border-border bg-card p-3.5">
      <h3 className="text-sm font-semibold">{title}</h3>

      {failing.length > 0 && (
        <div className="mt-2 rounded-md border border-warning/50 bg-warning/10 px-2.5 py-2 text-xs">
          <p className="flex items-start gap-2 font-medium">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
            Nội dung này còn lỗi:
          </p>
          <ul className="mt-1.5 space-y-0.5 pl-5">
            {failing.map((line) => (
              <li key={line}>· {line}</li>
            ))}
          </ul>
          <p className="mt-1.5 text-muted-foreground">
            Bạn vẫn lưu được để khỏi mất công soạn — Lecter sẽ nhận danh sách này và sửa tiếp.
            Backend có thể từ chối một số lỗi về hình dạng dữ liệu.
          </p>
        </div>
      )}

      {(checked?.warnings?.length ?? 0) > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
          {checked?.warnings.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      )}

      {removals.length > 0 && (
        <div className="mt-2 rounded-md border border-destructive/50 bg-destructive/10 px-2.5 py-2 text-xs">
          <p className="flex items-start gap-2 font-medium text-destructive">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {removalNotice}
          </p>
          <ul className="mt-1.5 space-y-0.5 pl-5">
            {removals.map((name) => (
              <li key={name}>· {name}</li>
            ))}
          </ul>
          {undeclared > 0 && (
            <p className="mt-1.5 text-muted-foreground">
              Nút lưu bị khoá vì Lecter chưa khai là muốn xoá {undeclared} mục này — gần như luôn
              là nó quên gửi lại id. Bảo nó đọc lại rồi đề xuất lần nữa; muốn xoá thật thì nói rõ
              là xoá.
            </p>
          )}
        </div>
      )}

      {frozen && (
        <p className="mt-2 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-xs">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
          Nội dung này đang chờ duyệt nên không sửa được. Rút lại trong studio rồi thử lại.
        </p>
      )}

      {info?.status === "published" && (
        <p className="mt-2 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-xs">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
          {kind === "certificate"
            ? "Nội dung này đang công khai. Học viên sẽ thấy thay đổi ngay khi bạn xác nhận."
            : // Bài code, khoá học, lộ trình: sửa bản công khai là tạo bản sửa chờ duyệt (pending_revision).
              "Nội dung này đang công khai. Thay đổi vào bản sửa: học viên vẫn thấy bản đã duyệt cho tới khi bạn gửi duyệt lại và admin duyệt."}
        </p>
      )}

      {lines.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {lines.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      )}

      {children}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button
          disabled={busy}
          onClick={() => {
            setSettled("rejected");
            void onReject();
          }}
          type="button"
          variant="outline"
        >
          Bỏ qua
        </Button>
        <Button
          disabled={busy || frozen || checking || undeclared > 0}
          onClick={() => void apply()}
          type="button"
          variant={removals.length > 0 ? "danger" : "default"}
        >
          {busy || checking ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : null}
          {checking ? "Đang kiểm…" : busy ? "Đang áp dụng…" : confirmLabel}
        </Button>
      </div>
    </section>
  );
}

/**
 * Chỗ của một lời gọi tool chưa có tham số đầy đủ. Đang chạy thật thì là "Đang soạn…"; agent đã
 * dừng (F5 giữa lúc hộp xác nhận chờ, run chết) mà lời gọi vẫn không có kết quả thì là đề xuất
 * bị bỏ dở — không có nút ghi, vì bấm lại sẽ tạo trùng.
 */
export function Composing({ label }: { label: string }) {
  const { agent } = useAgent({ agentId: "lecter" });
  if (agent.isRunning) return <p className="my-2 text-sm text-muted-foreground">{label}</p>;
  return (
    <p className="my-2 text-sm text-muted-foreground">
      Đề xuất bị gián đoạn — gửi lại yêu cầu để Lecter đề xuất lại.
    </p>
  );
}
