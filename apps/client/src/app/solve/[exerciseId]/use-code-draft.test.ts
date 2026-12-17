import assert from "node:assert/strict";
import { writeDraft } from "@codementor/solve/studio-draft";
import { codeDraftKey, restoreCodeDrafts } from "./use-code-draft";

// Cùng quy ước self-check với src/lib/video-progress.test.ts.
const memory = new Map<string, string>();
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
};
Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage } });

const starter = { Python: "pass", "C++": "int main(){}" };
writeDraft(codeDraftKey("u1", "e1", "Python"), "print(1)");
writeDraft(codeDraftKey("u1", "e1", "C++"), "int main(){}"); // trùng code mẫu: không phải nháp
writeDraft(codeDraftKey("u2", "e1", "Python"), "của người khác");
assert.deepEqual(restoreCodeDrafts("u1", "e1", ["Python", "C++"], starter), { Python: "print(1)" });
assert.deepEqual(restoreCodeDrafts("u1", "e2", ["Python"], starter), {});
console.log("ok");
