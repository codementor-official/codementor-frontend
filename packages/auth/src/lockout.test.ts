import assert from "node:assert/strict";
import { lockoutMessage } from "./lockout";

const now = Date.parse("2026-12-12T10:00:00Z");
assert.match(lockoutMessage(now + 90_000, now), /sau 2 phút/);
assert.match(lockoutMessage(now + 1_000, now), /sau 1 phút/);
assert.match(lockoutMessage(0, now), /Quên mật khẩu/);
assert.doesNotMatch(lockoutMessage(0, now), /phút/);
console.log("ok");
