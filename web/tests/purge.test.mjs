// Checks how the purge-accounts Edge Function finds every file of a user (#102).
// Run: npm run test:purge
import assert from "node:assert/strict";
import { PAGE, chunks, collectPaths } from "../../supabase/functions/purge-accounts/storage.ts";

// A fake bucket: user u1 has two analyses (one with 3 views) and 250 photos in one folder.
const tree = {
  u1: [{ name: "a1", id: null }, { name: "a2", id: null }, { name: "many", id: null }],
  "u1/a1": [{ name: "side.jpg", id: "f1" }, { name: "top.jpg", id: "f2" }, { name: "back.jpg", id: "f3" }],
  "u1/a2": [{ name: "side.jpg", id: "f4" }],
  "u1/many": Array.from({ length: 250 }, (_, i) => ({ name: `${i}.jpg`, id: `m${i}` })),
  u2: [{ name: "x", id: null }],
};
const asked = [];
const list = async (folder, offset) => {
  asked.push(`${folder}@${offset}`);
  return (tree[folder] ?? []).slice(offset, offset + PAGE);
};

const paths = await collectPaths(list, "u1");
assert.equal(paths.length, 3 + 1 + 250, "every file in every sub-folder");
assert.ok(paths.includes("u1/a1/back.jpg") && paths.includes("u1/many/249.jpg"));
assert.ok(paths.every((p) => p.startsWith("u1/")), "only the user's own folder");
assert.ok(asked.includes("u1/many@200"), "long folders are read page by page");
assert.deepEqual(await collectPaths(list, "nobody"), [], "a user without photos");

assert.deepEqual(chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
assert.equal(chunks(paths).length, 3, "removed in batches of 100");
console.log("all purge checks passed");
