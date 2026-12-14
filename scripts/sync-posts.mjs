import { readFile, readdir, writeFile, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { parse, stringify } from "yaml";

const base = fileURLToPath(new URL("../src/content/posts/", import.meta.url));
const defaultSource = fileURLToPath(new URL("../../../Obsidian/blog/", import.meta.url));
const sha = (text) => createHash("sha256").update(text).digest("hex");
const marker = /^---\n# syson-sync ([0-9a-f]{64})\n/;

async function markdownFiles(dir) {
  return (await readdir(dir, { withFileTypes: true }))
    .filter((f) => f.isFile() && f.name.endsWith(".md"))
    .map((f) => f.name);
}

function convert(text, filename) {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(text);
  if (!match || match.index !== 0 || !/^publish\s*:/m.test(match[1])) return;
  const meta = parse(match[1], { schema: "core", maxAliasCount: 0 });
  if (meta?.publish !== true || meta.draft === true) return;
  const { slug, date, description } = meta;
  const title = meta.title ?? filename.slice(0, -3).normalize();
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    throw Error(filename + " — slug에는 영문 소문자와 숫자, 하이픈을 써 주세요.");
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw Error(filename + " — date는 YYYY-MM-DD 형식이어야 합니다.");
  if (
    typeof title !== "string" ||
    !title.trim() ||
    (description !== undefined && typeof description !== "string")
  )
    throw Error(filename + " — title 또는 description을 확인해 주세요.");
  // Copy only the fields used by the site. The body remains standard Markdown.
  const content =
    stringify({ publish: true, title, date, description }) + "---\n" + text.slice(match[0].length);
  return { name: slug + ".md", output: "---\n# syson-sync " + sha(content) + "\n" + content };
}

export async function sync(source, destination = base) {
  const next = new Map();
  for (const filename of await markdownFiles(source)) {
    const post = convert(await readFile(join(source, filename), "utf8"), filename);
    if (!post) continue;
    if (next.has(post.name)) throw Error("slug 중복 — " + post.name);
    next.set(post.name, post.output);
  }
  const existing = new Map();
  const reserved = new Set(await readdir(destination));
  for (const filename of await markdownFiles(destination)) {
    const content = await readFile(join(destination, filename), "utf8");
    const match = marker.exec(content);
    if (!match) continue;
    if (sha(content.slice(match[0].length)) !== match[1])
      throw Error("직접 편집한 파일이 있습니다. 변경 사항을 먼저 확인해 주세요. " + filename);
    existing.set(filename, content);
  }
  // Check all collisions before making any changes, including on case-insensitive disks.
  const manual = new Set([...reserved].filter((f) => !existing.has(f)).map((f) => f.toLowerCase()));
  for (const filename of next.keys()) {
    if (manual.has(filename)) throw Error("기존 파일과 이름이 겹칩니다. " + filename);
  }
  const changed = [];
  for (const [filename, output] of next) {
    if (existing.get(filename) === output) continue;
    await writeFile(join(destination, filename), output, { flag: existing.has(filename) ? "w" : "wx" });
    changed.push(filename);
  }
  const removed = [...existing.keys()].filter((f) => !next.has(f));
  for (const filename of removed) await unlink(join(destination, filename));
  return { changed, removed, total: next.size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await sync(process.env.OBSIDIAN_BLOG_DIR || defaultSource);
  console.log(result);
}
