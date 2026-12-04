import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const projectRoot = process.cwd();
const sourceRoots = [
  path.join(projectRoot, 'src', 'content', 'docs'),
  path.join(projectRoot, 'src', 'content', 'photography'),
];
const renderedRoots = [
  path.join(projectRoot, 'dist', 'notes'),
  path.join(projectRoot, 'dist', 'papers'),
  path.join(projectRoot, 'dist', 'photography'),
];

const walk = async (root, extension) => {
  const files = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(target, extension)));
    else if (target.endsWith(extension)) files.push(target);
  }
  return files;
};

const relative = (file) => path.relative(projectRoot, file).replaceAll('\\', '/');
const failures = [];

for (const root of sourceRoots) {
  for (const file of await walk(root, '.md')) {
    const source = await readFile(file, 'utf8');
    if (/\\[([]/.test(source) || /\\[)\]]/.test(source)) {
      failures.push(`${relative(file)}: contains legacy \\(…\\) or \\[…\\] math delimiters`);
    }
    if ((source.match(/\$\$/g) ?? []).length % 2 !== 0) {
      failures.push(`${relative(file)}: contains an unmatched display-math delimiter`);
    }
  }
}

for (const root of renderedRoots) {
  await access(root);
  for (const file of await walk(root, '.html')) {
    const html = await readFile(file, 'utf8');
    if (html.includes('katex-error'))
      failures.push(`${relative(file)}: contains a KaTeX parse error`);
    if (/\{\{&?lt;|\{\{</.test(html))
      failures.push(`${relative(file)}: exposes an unprocessed Hugo shortcode`);
  }
}

if (failures.length > 0) {
  console.error(`Notes rendering audit failed (${failures.length}):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(
    'Notes rendering audit passed: math delimiters, KaTeX output, and legacy shortcodes are clean.',
  );
}
