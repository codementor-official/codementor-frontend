import { createHash } from "node:crypto";
import type { User } from "@codementor/types";
import { platformRoleOf } from "@codementor/auth";
import { createRemoteJWKSet, EncryptJWT, jwtDecrypt, jwtVerify, type JWTPayload } from "jose";
import type { NextRequest, NextResponse } from "next/server";
import { getWebAuthConfig, keycloakRealmUrl } from "./auth-config";

/**
 * Phiên đăng nhập bằng mật khẩu của apps/client, giữ nguyên hình dạng đã chạy ổn ở
 * apps/admin: token nằm trong một JWE mã hoá đặt trong cookie HttpOnly, trình duyệt
 * không bao giờ đọc được access/refresh token.
 *
 * Đăng nhập Google/Facebook KHÔNG đi qua đây — luồng popup vẫn do oidc-client-ts giữ
 * token trong tab. Hai loại phiên tồn tại song song có chủ đích: gộp chúng lại đồng
 * nghĩa với việc viết lại luồng popup, thứ mà yêu cầu nói rõ là không được đụng tới.
 */
const SESSION_COOKIE = "codementor_web_session";
const SESSION_CHUNK_SIZE = 3500;
const MAX_SESSION_CHUNKS = 4;

export interface WebSession {
  accessToken: string;
  refreshToken: string;
  idToken?: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
  user: User;
  /**
   * Phiên mượn từ admin qua "super login": dùng chung phiên Keycloak với trang quản trị. Đăng
   * xuất phiên này chỉ xoá cookie client — kết thúc phiên Keycloak là đăng xuất luôn admin.
   */
  borrowed?: boolean;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  id_token?: string;
  expires_in: number;
  refresh_expires_in: number;
}

/** Keycloak từ chối thông tin đăng nhập, khác với "Keycloak hỏng". */
export class InvalidCredentialsError extends Error {
  constructor() {
    super("invalid_grant");
    this.name = "InvalidCredentialsError";
  }
}

/**
 * Tài khoản bị tắt ở Keycloak (admin tạm khoá). Keycloak báo "Account disabled" ngay sau khi
 * tìm thấy tài khoản — tách riêng để người dùng biết vì sao và cách kháng cáo, thay vì đoán
 * là gõ sai mật khẩu.
 */
export class AccountSuspendedError extends InvalidCredentialsError {
  constructor() {
    super();
    this.message = "account_disabled";
    this.name = "AccountSuspendedError";
  }
}

/**
 * Direct Access Grant, chạy TRỌN VẸN phía server bằng client bí mật
 * `codementor-web-bff`. Mật khẩu chỉ tồn tại trong tham số của hàm này và trong thân
 * request tới Keycloak — không ghi log, không lưu, không đi vào phiên trả về.
 *
 * Keycloak vẫn là nơi duy nhất kiểm mật khẩu, nên chính sách mật khẩu và brute-force
 * detection của realm vẫn có hiệu lực y như khi người dùng gõ trên trang của Keycloak.
 */
export async function signInWithPassword(username: string, password: string): Promise<WebSession> {
  const config = getWebAuthConfig();
  const tokens = await requestTokens({
    grant_type: "password",
    client_id: config.bffClientId,
    client_secret: config.bffClientSecret,
    scope: "openid profile email",
    username,
    password,
  });
  const accessPayload = await verifyToken(tokens.access_token, config.audience);
  return sessionFromTokens(tokens, accessPayload);
}

export async function refreshWebSession(session: WebSession): Promise<WebSession> {
  const config = getWebAuthConfig();
  const tokens = await requestTokens({
    grant_type: "refresh_token",
    client_id: config.bffClientId,
    client_secret: config.bffClientSecret,
    refresh_token: session.refreshToken,
  });
  const accessPayload = await verifyToken(tokens.access_token, config.audience);
  return {
    ...sessionFromTokens({ ...tokens, id_token: tokens.id_token ?? session.idToken }, accessPayload),
    borrowed: session.borrowed,
  };
}

/**
 * Một lời gọi `/me` trả lời cả hai câu: tài khoản có đang bị khoá không (core trả 403
 * `ACCOUNT_SUSPENDED` ngay khi admin khoá, trong khi access token còn hạn tới 5 phút), và hồ sơ
 * để trình duyệt khỏi phải hỏi `/me` thêm một vòng lúc mở trang. Lỗi mạng hay gateway: không
 * kết luận bị khoá (không chắc thì không đăng xuất người dùng) và không có hồ sơ.
 */
export async function checkAccount(session: WebSession): Promise<{ suspended: boolean; profile?: unknown }> {
  const base = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
  if (!base) return { suspended: false };
  try {
    const response = await fetch(`${base}/me`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${session.accessToken}` },
    });
    const body = (await response.json().catch(() => null)) as { data?: unknown } | null;
    if (response.ok) return { suspended: false, profile: body?.data };
    return { suspended: response.status === 403 && isSuspendedBody(body) };
  } catch {
    return { suspended: false };
  }
}

export async function isAccountSuspended(session: WebSession): Promise<boolean> {
  return (await checkAccount(session)).suspended;
}

/**
 * Hạn và lý do khoá do core trả, để trang đăng nhập đếm ngược và nói vì sao. `suspendedUntil`:
 * ISO, `null` = không thời hạn. Hỏi không được thì trả object rỗng — thông báo vẫn hiện hướng
 * dẫn kháng cáo, chỉ thiếu hai dòng này.
 */
export async function suspensionDetails(
  externalId: string,
): Promise<{ suspendedUntil?: string | null; suspensionReason?: string | null }> {
  const base = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
  if (!base) return {};
  try {
    const response = await fetch(`${base}/system/suspensions/${encodeURIComponent(externalId)}`, { cache: "no-store" });
    if (!response.ok) return {};
    const body = (await response.json()) as { data?: { until?: string | null; reason?: string | null } };
    return { suspendedUntil: body.data?.until, suspensionReason: body.data?.reason };
  } catch {
    return {};
  }
}

/** Thân lỗi của core: `{ code: "HTTP_ERROR", details: { code: "ACCOUNT_SUSPENDED" } }`. */
export function isSuspendedBody(body: unknown): boolean {
  return (body as { details?: { code?: unknown } } | null)?.details?.code === "ACCOUNT_SUSPENDED";
}

/** Phiên mới từ một refresh token có sẵn — dùng cho "super login" từ admin. */
export async function sessionFromRefreshToken(refreshToken: string): Promise<WebSession> {
  const config = getWebAuthConfig();
  const tokens = await requestTokens({
    grant_type: "refresh_token",
    client_id: config.bffClientId,
    client_secret: config.bffClientSecret,
    refresh_token: refreshToken,
  });
  return sessionFromTokens(tokens, await verifyToken(tokens.access_token, config.audience));
}

export function sessionNeedsRefresh(session: WebSession): boolean {
  return session.accessExpiresAt <= Math.floor(Date.now() / 1000) + 30;
}

/**
 * Kết thúc phiên SSO phía Keycloak qua back-channel.
 *
 * Đăng nhập bằng Direct Access Grant không tạo cookie SSO trên trình duyệt (không có
 * điều hướng nào tới Keycloak cả), nên ở đây không cần — và không thể — dùng
 * end_session front-channel. Refresh token bị thu hồi cùng lúc: nếu chỉ xoá cookie,
 * refresh token vẫn còn hiệu lực ở Keycloak cho tới khi hết hạn.
 */
export async function endKeycloakSession(session: WebSession): Promise<void> {
  const config = getWebAuthConfig();
  await fetch(`${keycloakRealmUrl(config)}/protocol/openid-connect/logout`, {
    body: new URLSearchParams({
      client_id: config.bffClientId,
      client_secret: config.bffClientSecret,
      refresh_token: session.refreshToken,
    }),
    cache: "no-store",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
  });
}

export async function setSessionCookies(response: NextResponse, session: WebSession): Promise<void> {
  const config = getWebAuthConfig();
  const encrypted = await encryptPayload(session, new Date(session.refreshExpiresAt * 1000));
  const chunks = encrypted.match(new RegExp(`.{1,${SESSION_CHUNK_SIZE}}`, "g")) ?? [];
  if (chunks.length > MAX_SESSION_CHUNKS) {
    throw new Error("Encrypted web session exceeds the supported cookie size");
  }

  clearSessionCookies(response);
  chunks.forEach((chunk, index) => {
    response.cookies.set(`${SESSION_COOKIE}.${index}`, chunk, {
      httpOnly: true,
      expires: new Date(session.refreshExpiresAt * 1000),
      path: "/",
      // Lax chứ không phải None: cookie phiên không có lý do gì phải đi kèm request
      // từ site khác, và đó là lớp chống CSRF thứ hai sau kiểm tra Origin ở route.
      sameSite: "lax",
      secure: config.secureCookies,
    });
  });
}

export async function readSession(request: NextRequest): Promise<WebSession | null> {
  let encrypted = "";
  for (let index = 0; index < MAX_SESSION_CHUNKS; index += 1) {
    const chunk = request.cookies.get(`${SESSION_COOKIE}.${index}`)?.value;
    if (!chunk) break;
    encrypted += chunk;
  }
  if (!encrypted) return null;
  const session = await decryptPayload<WebSession>(encrypted);
  // Có cookie mà giải mã hỏng là chuyện khác hẳn "chưa đăng nhập": khoá phiên đã đổi,
  // hoặc cookie bị cắt cụt. Cả hai đều im lặng biến thành 401 nếu không nói ra ở đây.
  if (!session) console.error("[auth] cookie phiên có nhưng giải mã hỏng, coi như chưa đăng nhập");
  return session;
}

export function clearSessionCookies(response: NextResponse): void {
  for (let index = 0; index < MAX_SESSION_CHUNKS; index += 1) {
    response.cookies.set(`${SESSION_COOKIE}.${index}`, "", { httpOnly: true, maxAge: 0, path: "/" });
  }
}

async function requestTokens(parameters: Record<string, string>): Promise<TokenResponse> {
  const config = getWebAuthConfig();
  const response = await fetch(`${keycloakRealmUrl(config)}/protocol/openid-connect/token`, {
    body: new URLSearchParams(parameters),
    cache: "no-store",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
  });
  // 401 dành cho sai mật khẩu, 400 `invalid_grant` dành cho cả sai mật khẩu lẫn tài
  // khoản bị khoá tạm bởi brute-force detection. Cả hai đều không được nói rõ lý do
  // cho trình duyệt — làm thế là chỉ điểm tài khoản nào có thật.
  if (response.status === 400 || response.status === 401) {
    const body = (await response.json().catch(() => null)) as { error_description?: string } | null;
    if (body?.error_description === "Account disabled") throw new AccountSuspendedError();
    throw new InvalidCredentialsError();
  }
  if (!response.ok) throw new Error(`Keycloak token request failed with status ${response.status}`);
  return (await response.json()) as TokenResponse;
}

/**
 * Một bộ khoá cho mỗi realm, giữ lại giữa các request.
 *
 * `createRemoteJWKSet` tự cache bên trong đối tượng nó trả về, nên tạo mới ở mỗi lần
 * gọi là vứt cache đi: mỗi lần gia hạn token phải đi thêm một vòng HTTPS tới Keycloak
 * chỉ để lấy lại đúng bộ khoá vừa lấy. Keycloak nằm ở máy khác, và vòng đó nằm trên
 * đường đi của mọi request sau khi access token hết hạn.
 */
const jwksByRealm = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function jwksFor(realmUrl: string): ReturnType<typeof createRemoteJWKSet> {
  let jwks = jwksByRealm.get(realmUrl);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${realmUrl}/protocol/openid-connect/certs`));
    jwksByRealm.set(realmUrl, jwks);
  }
  return jwks;
}

async function verifyToken(token: string, audience: string): Promise<JWTPayload> {
  const config = getWebAuthConfig();
  const realmUrl = keycloakRealmUrl(config);
  const result = await jwtVerify(token, jwksFor(realmUrl), { audience, issuer: realmUrl });
  return result.payload;
}

function sessionFromTokens(tokens: TokenResponse, payload: JWTPayload): WebSession {
  const now = Math.floor(Date.now() / 1000);
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    idToken: tokens.id_token,
    accessExpiresAt: now + tokens.expires_in,
    refreshExpiresAt: now + tokens.refresh_expires_in,
    user: userFromPayload(payload),
  };
}

/**
 * Claim của Keycloak → `User`, cùng bảng ánh xạ vai trò mà apps/admin và backend dùng.
 * `id` là `sub` của Keycloak chứ không phải `users.id`; hồ sơ đầy đủ vẫn lấy từ
 * `GET /api/v1/me` qua proxy.
 */
function userFromPayload(payload: JWTPayload): User {
  if (!payload.sub) throw new Error("Keycloak token is missing user identity claims");
  const username = typeof payload.preferred_username === "string" ? payload.preferred_username : "";
  const realmAccess = payload.realm_access as { roles?: unknown } | undefined;
  const realmRoles = Array.isArray(realmAccess?.roles)
    ? realmAccess.roles.filter((role): role is string => typeof role === "string")
    : [];

  return {
    id: payload.sub,
    email: typeof payload.email === "string" ? payload.email : "",
    displayName: typeof payload.name === "string" ? payload.name : username || payload.sub,
    role: platformRoleOf(realmRoles),
  };
}

async function encryptPayload(payload: object, expiration: string | Date): Promise<string> {
  return new EncryptJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(expiration)
    .encrypt(sessionEncryptionKey());
}

async function decryptPayload<T>(value: string): Promise<T | null> {
  try {
    const result = await jwtDecrypt(value, sessionEncryptionKey());
    return result.payload as T;
  } catch {
    return null;
  }
}

function sessionEncryptionKey(): Uint8Array {
  return createHash("sha256").update(getWebAuthConfig().sessionSecret).digest();
}
