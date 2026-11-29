import { NextRequest, NextResponse } from "next/server";
import { checkAccount, LoginError, revokeSession, setSession, signInWithPassword, suspensionDetails } from "@/features/auth/server/session";

const attempts = new Map<string, number[]>();

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production" &&
      (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "")) !== "https") {
    return NextResponse.json({ message: "Yêu cầu phải đi qua HTTPS." }, { status: 400 });
  }
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ message: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (attempts.get(ip) ?? []).filter((at) => now - at < 60_000);
  recent.push(now);
  attempts.set(ip, recent);
  if (attempts.size > 10_000) {
    for (const [key, values] of attempts) {
      if (values.every((at) => now - at >= 60_000)) attempts.delete(key);
    }
  }
  if (recent.length > 10) return NextResponse.json({ message: "Thử quá nhiều lần. Vui lòng đợi một phút." }, { status: 429 });
  const body = (await request.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password) return NextResponse.json({ message: "Vui lòng nhập email và mật khẩu." }, { status: 400 });
  try {
    const session = await signInWithPassword(username, password);
    // Khoá theo báo cáo không tắt tài khoản ở Keycloak; core mới là nơi chặn — hỏi trước khi đặt cookie.
    const account = await checkAccount(session);
    if (account.suspended) {
      await revokeSession(session).catch(() => undefined);
      return NextResponse.json({
        message: "Tài khoản của bạn đang bị tạm khoá.",
        code: "ACCOUNT_SUSPENDED",
        ...(await suspensionDetails({ externalId: session.user.id })),
      }, { status: 403 });
    }
    const response = NextResponse.json({ user: session.user, profile: account.profile });
    await setSession(response, session);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    const status = error instanceof LoginError ? error.status : 502;
    const code = error instanceof LoginError ? error.code : undefined;
    return NextResponse.json({
      message: error instanceof LoginError ? error.message : "Không thể xác minh đăng nhập.",
      code,
      ...(code === "ACCOUNT_SUSPENDED" ? await suspensionDetails({ login: username }) : {}),
    }, { status });
  }
}
