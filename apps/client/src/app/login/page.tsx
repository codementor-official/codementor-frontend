import { AuthCard } from "@/components/auth-card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; handoff?: string; until?: string; why?: string; authError?: string }>;
}) {
  // `reason=suspended`: vừa bị đăng xuất vì tài khoản bị khoá giữa phiên.
  // `handoff=failed`: admin bấm "Mở nội dung" nhưng chuyển phiên hỏng — đăng nhập tay rồi về `next`.
  // `until`: ISO lúc mở khoá, "none" = không thời hạn; giá trị lạ coi như chưa biết.
  // `authError`: Keycloak hit an error outside the popup and sent the browser back here (see
  // the codementor-web login theme); the text is Keycloak's own message.
  const { reason, handoff, until, why, authError } = await searchParams;
  const suspendedUntil = until === "none" ? null : until && !Number.isNaN(Date.parse(until)) ? until : undefined;
  return (
    <AuthCard
      mode="login"
      suspended={reason === "suspended"}
      suspension={{ suspendedUntil, suspensionReason: why?.slice(0, 1000) }}
      handoffFailed={handoff === "failed"}
      authError={authError?.slice(0, 300)}
    />
  );
}
