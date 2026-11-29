/** Self-check: pnpm test shrink-image. Phần vẽ canvas cần trình duyệt, ở đây chỉ kiểm kích thước. */
import assert from "node:assert/strict";
import { fitWithin, shrinkImage } from "./shrink-image";

assert.deepEqual(fitWithin(3200, 1800, 1600), { width: 1600, height: 900 });
assert.deepEqual(fitWithin(1080, 2160, 512), { width: 256, height: 512 });
assert.deepEqual(fitWithin(800, 450, 1600), { width: 800, height: 450 });

// Không giải mã được (Node không có createImageBitmap) thì giữ nguyên tệp gốc.
const file = new File(["x"], "a.png", { type: "image/png" });
void shrinkImage(file).then((result) => {
  assert.equal(result, file);
  console.log("ok");
});
