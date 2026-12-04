import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve('dist');
const htmlFiles = [];

const walk = async (directory) => {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (extname(entry.name) === '.html') htmlFiles.push(path);
  }
};

await walk(root);
if (htmlFiles.length === 0) {
  throw new Error('Built-site audit requires at least one generated HTML file.');
}
const builtRoutes = new Set(
  htmlFiles.map((file) => {
    const path = relative(root, file).replaceAll('\\', '/');
    if (path === 'index.html') return '/';
    if (path.endsWith('/index.html')) return `/${path.slice(0, -'index.html'.length)}`;
    return `/${path}`;
  }),
);

const failures = [];
const localPreviewPath = '/images/photography-local-preview/';
if (existsSync(join(root, localPreviewPath))) {
  failures.push('Local photography previews were copied into the public build.');
}
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  if (html.includes(localPreviewPath)) {
    failures.push(`${relative(root, file)}: references a local photography preview`);
  }
  if (!/<link rel="canonical" href="https:\/\/suxilan\.github\.io\//.test(html)) {
    failures.push(`${relative(root, file)}: missing canonical URL`);
  }
  for (const match of html.matchAll(/\shref="(\/[^"#?]*)/g)) {
    const href = match[1];
    if (/\.[a-z0-9]+$/i.test(href)) continue;
    const route = href.endsWith('/') ? href : `${href}/`;
    if (!builtRoutes.has(decodeURI(route)))
      failures.push(`${relative(root, file)}: unresolved ${href}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(
  `Built-site audit passed: ${htmlFiles.length} HTML files, canonical URLs and internal routes verified.`,
);
