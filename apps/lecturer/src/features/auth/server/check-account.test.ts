/** Self-check: pnpm test check-account. `/me` một lần phải đủ cho cả "bị khoá?" lẫn hồ sơ. */
import assert from "node:assert/strict";
import { checkAccount, type LecturerSession } from "./session";

const session = { accessToken: "t" } as LecturerSession;
const reply = (status: number, body: unknown) => {
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status });
};

async function main() {
  process.env.API_INTERNAL_URL = "http://api.test/api/v1";

  reply(200, { data: { id: "u1" } });
  assert.deepEqual(await checkAccount(session), { suspended: false, profile: { id: "u1" } });

  reply(403, { details: { code: "ACCOUNT_SUSPENDED" } });
  assert.deepEqual(await checkAccount(session), { suspended: true });

  // Mọi lỗi khác: không kết luận bị khoá, không có hồ sơ, để trình duyệt tự hỏi lại.
  for (const status of [401, 403, 409, 502]) {
    reply(status, { message: "x" });
    assert.deepEqual(await checkAccount(session), { suspended: false }, String(status));
  }
  globalThis.fetch = async () => {
    throw new Error("network");
  };
  assert.deepEqual(await checkAccount(session), { suspended: false });
  console.log("ok");
}
void main();
