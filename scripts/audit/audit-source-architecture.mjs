import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parse } from 'yaml';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const sourceRoot = path.join(root, 'src');
const failures = [];

// Article identity is a flat slug; neither a folder nor a redirect map determines its route.
for (const legacy of [
  'src/content/docs',
  'src/pages/papers',
  'src/pages/[...legacy].astro',
  'src/data/routeAliases.ts',
]) {
  if (existsSync(path.join(root, legacy)))
    failures.push(`${legacy}: obsolete article structure remains`);
}
const articleRoot = path.join(sourceRoot, 'content', 'articles');
const articleIds = new Set();
for (const entry of await readdir(articleRoot, { withFileTypes: true })) {
  if (entry.isDirectory() || !/^[a-z0-9][a-z0-9_-]*\.(md|mdx)$/.test(entry.name)) {
    failures.push(`articles/${entry.name}: article sources must be flat slug files`);
    continue;
  }
  const slug = entry.name.replace(/\.(md|mdx)$/, '');
  if (articleIds.has(slug)) failures.push(`articles/${slug}: duplicate slug`);
  articleIds.add(slug);
  const source = await readFile(path.join(articleRoot, entry.name), 'utf8');
  const matter = parse(
    source.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '',
  );
  if (matter?.route || matter?.permalink || matter?.aliases)
    failures.push(`articles/${slug}: custom routes are forbidden`);
}
for (const name of await readdir(path.join(sourceRoot, 'content', 'photography'))) {
  const source = await readFile(path.join(sourceRoot, 'content', 'photography', name), 'utf8');
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\s*([\s\S]*)$/);
  const matter = parse(match?.[1] || '');
  if (!match || match[2].trim()) failures.push(`photography/${name}: prose belongs in articles`);
  if (matter?.article && !articleIds.has(matter.article))
    failures.push(`photography/${name}: missing article ${matter.article}`);
  if (matter && ('format' in matter || 'category' in matter))
    failures.push(`photography/${name}: use chapter and optional article`);
}

const walk = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const target = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(target) : target;
    }),
  );
  return files.flat();
};

const sourceFiles = (await walk(sourceRoot)).filter((file) => /\.(astro|ts|js|mjs)$/.test(file));

for (const file of sourceFiles) {
  const relative = path.relative(root, file).replaceAll('\\', '/');
  const content = await readFile(file, 'utf8');

  if (content.includes('getCollection(') && !relative.startsWith('src/lib/')) {
    failures.push(`${relative}: content collections must be read through src/lib access modules`);
  }
}

const siteLayout = await readFile(path.join(sourceRoot, 'layouts', 'SiteLayout.astro'), 'utf8');
if (/themes\/[^/'"]+\/theme\.css/.test(siteLayout)) {
  failures.push(
    'src/layouts/SiteLayout.astro: concrete theme CSS must be owned by its theme package',
  );
}
if (/data-theme=["']dianchi-dusk["']/.test(siteLayout)) {
  failures.push('src/layouts/SiteLayout.astro: theme id must come from the ArchiveTheme contract');
}

const themeCss = await readFile(
  path.join(sourceRoot, 'themes', 'dianchi-dusk', 'theme.css'),
  'utf8',
);
const themeDirectory = path.join(sourceRoot, 'themes', 'dianchi-dusk');
const importedStyles = [...themeCss.matchAll(/@import ['"](\.\/[^'"]+\.css)['"]/g)];
const themeStyles = [
  themeCss,
  ...(await Promise.all(
    importedStyles.map(([, file]) => readFile(path.join(themeDirectory, file), 'utf8')),
  )),
].join('\n');
const requiredSelectors = [
  /html\[data-theme=['"]dianchi-dusk['"]\]\s*\{/,
  /html\[data-theme=['"]dianchi-dusk['"]\]\[data-mode=['"]dark['"]\]\s*\{/,
];
const requiredTokens = [
  '--theme-immersive-bg',
  '--theme-archive-bg',
  '--theme-reader-bg',
  '--theme-field-bg',
  '--font-theme-identity',
];

for (const selector of requiredSelectors) {
  if (!selector.test(themeCss)) failures.push(`Dianchi theme is missing selector ${selector}`);
}
for (const token of requiredTokens) {
  if (!themeStyles.includes(token))
    failures.push(`Dianchi theme is missing required token ${token}`);
}

if (failures.length > 0) {
  console.error('Source architecture audit failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`Source architecture audit passed (${sourceFiles.length} source modules checked).`);
}
