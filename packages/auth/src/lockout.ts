/**
 * Brute-force lockout, for the three apps' password BFFs.
 *
 * With `bruteForceProtected`, Keycloak 26 answers a locked account's password grant with the
 * same `invalid_grant` / "Invalid user credentials" as a wrong password, even when the password
 * is right (checked against 26.7.0). The only way to tell is the admin API's attack-detection
 * endpoint, which the BFF service account (`manage-users`) can read. Call this after Keycloak
 * said "Invalid user credentials", never before.
 */
export async function lockedUntil(
  adminRealmUrl: string,
  serviceToken: string,
  login: string,
): Promise<number | null> {
  try {
    const headers = { Authorization: `Bearer ${serviceToken}` };
    const users = await fetch(`${adminRealmUrl}/users?${new URLSearchParams({ email: login, exact: "true" })}`, { cache: "no-store", headers });
    const [user] = users.ok ? ((await users.json()) as Array<{ id: string }>) : [];
    if (!user) return null;
    const state = await fetch(`${adminRealmUrl}/attack-detection/brute-force/users/${encodeURIComponent(user.id)}`, { cache: "no-store", headers });
    if (!state.ok) return null;
    const body = (await state.json()) as { disabled?: boolean; failedLoginNotBefore?: number };
    // `failedLoginNotBefore` is in seconds; 0 means "locked until an admin unlocks it".
    return body.disabled ? (body.failedLoginNotBefore ?? 0) * 1000 : null;
  } catch {
    return null;
  }
}

/** What to tell a locked-out learner: when they can try again, or that an admin must unlock. */
export function lockoutMessage(until: number, now = Date.now()): string {
  if (until <= 0) return "Đăng nhập đang bị chặn vì nhập sai mật khẩu quá nhiều lần. Hãy đặt lại mật khẩu qua “Quên mật khẩu”.";
  const minutes = Math.max(1, Math.ceil((until - now) / 60_000));
  return `Bạn đã nhập sai mật khẩu quá nhiều lần. Thử lại sau ${minutes} phút, hoặc đặt lại mật khẩu qua “Quên mật khẩu”.`;
}
