/** Self-check: pnpm test cover-image */
import assert from "node:assert/strict";
import { canOptimizeImage } from "./cover-image";

assert.equal(canOptimizeImage("https://b.s3.ap-southeast-1.amazonaws.com/a/cover.png"), true);
assert.equal(canOptimizeImage("/article-cover-fallback.svg"), true);
assert.equal(canOptimizeImage("https://b.s3.amazonaws.com/a.png?X-Amz-Signature=1"), false);
assert.equal(canOptimizeImage("https://example.com/a.png"), false);
assert.equal(canOptimizeImage("https://amazonaws.com.evil.test/a.png"), false);
assert.equal(canOptimizeImage("https://evil.test/x.amazonaws.com/a.png"), false);
assert.equal(canOptimizeImage("//example.com/a.png"), false);
assert.equal(canOptimizeImage("http://b.s3.amazonaws.com/a.png"), false);
console.log("ok");
