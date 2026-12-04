import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'src');
const allowedExtensions = new Set([
  '.astro',
  '.css',
  '.html',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.ts',
  '.tsx',
]);
const urlPattern =
  /https:\/\/(?:cdn\.jsdelivr\.net\/gh\/Suxilan\/Cloud-Image-alpha(?:@[^/]+)?|raw\.githubusercontent\.com\/Suxilan\/Cloud-Image-alpha\/[^/]+)\/imagebed\/[^\s"')>]+/g;

const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (allowedExtensions.has(extname(entry.name))) files.push(path);
  }
}

await walk(root);
const references = new Map();

for (const file of files) {
  const source = await readFile(file, 'utf8');
  for (const match of source.matchAll(urlPattern)) {
    const url = match[0].replace(/[.,;:]$/, '');
    const marker = '/imagebed/';
    const encodedPath = `imagebed/${url.split(marker)[1]}`;
    let imagebedPath = encodedPath;
    try {
      imagebedPath = decodeURIComponent(encodedPath);
    } catch {
      // Preserve malformed historical URLs verbatim so the audit exposes them.
    }
    const line = source.slice(0, match.index).split(/\r?\n/).length;
    const item = { file: relative(process.cwd(), file).replaceAll('\\', '/'), line, url };
    const bucket = references.get(imagebedPath) ?? [];
    bucket.push(item);
    references.set(imagebedPath, bucket);
  }
}

const result = [...references.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, refs]) => ({ path, references: refs }));

const plan = JSON.parse(
  await readFile(new URL('../imagebed/library-migration-plan.json', import.meta.url), 'utf8'),
);
const refresh = JSON.parse(
  await readFile(new URL('../imagebed/photography-refresh.json', import.meta.url), 'utf8'),
);
const retired = new Set([...plan.moves.map((item) => item.source), ...refresh.removed]);
const oldPaths = result.filter((item) => retired.has(item.path)).map((item) => item.path);
console.log(
  JSON.stringify({ root, uniqueAssets: result.length, oldPaths, assets: result }, null, 2),
);
if (oldPaths.length) process.exitCode = 1;
