import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sync } from "../scripts/sync-posts.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "syson-posts-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const src = join(root, "notes"),
    out = join(root, "posts");
  await mkdir(src);
  await mkdir(out);
  return { src, out, run: () => sync(src, out) };
}
const post = "---\npublish: true\ndate: 2026-01-23\nslug: example\nprivate: secret\n---\n## Markdown\n";
test("only opted-in notes sync, no private metadata, unpublishing cleans the generated copy", async (t) => {
  const { src, out, run } = await fixture(t);
  await writeFile(join(src, "a.md"), post);
  await writeFile(join(src, "b.md"), post.replace("true", '"true"'));
  await writeFile(join(src, "c.md"), post.replace("true", "true\ndraft: true"));
  await writeFile(join(src, "d.md"), "private\n" + post);
  await writeFile(join(out, "handwritten.md"), "local");
  assert.equal((await run()).total, 1);
  const text = await readFile(join(out, "example.md"), "utf8");
  assert.doesNotMatch(text, /secret/);
  assert.match(text, /## Markdown/);
  assert.deepEqual((await run()).changed, []);
  await writeFile(join(src, "a.md"), post.replace("true", "false"));
  assert.deepEqual((await run()).removed, ["example.md"]);
  assert.deepEqual(await readdir(out), ["handwritten.md"]);
});
test("duplicate, invalid, and conflicting notes leave existing files alone", async (t) => {
  const { src, out, run } = await fixture(t);
  await writeFile(join(src, "a.md"), post);
  await writeFile(join(src, "b.md"), post);
  await assert.rejects(run, /중복/);
  await writeFile(join(src, "b.md"), post.replace("example", "../escape"));
  await assert.rejects(run, /slug/);
  await writeFile(join(src, "b.md"), post.replace("2026-01-23", "2026-02-29"));
  await assert.rejects(run, /date/);
  assert.deepEqual(await readdir(out), []);
  await writeFile(join(src, "b.md"), "");
  await writeFile(join(out, "example.md"), "manual");
  await assert.rejects(run, /겹칩니다/);
  assert.equal(await readFile(join(out, "example.md"), "utf8"), "manual");
});
test("protect manually edited copies", async (t) => {
  const { src, out, run } = await fixture(t);
  await writeFile(join(src, "a.md"), post);
  await run();
  await writeFile(join(out, "example.md"), "changes", { flag: "a" });
  await assert.rejects(run, /직접 편집/);
});

test("legacy categories are ignored when syncing posts", async (t) => {
  const { src, out, run } = await fixture(t);
  await writeFile(join(src, "old.md"), post.replace("slug: example", "slug: old\ncategory: previous"));
  await run();
  const synced = await readFile(join(out, "old.md"), "utf8");
  assert.doesNotMatch(synced, /category|previous/);
  assert.match(synced, /## Markdown/);
});
