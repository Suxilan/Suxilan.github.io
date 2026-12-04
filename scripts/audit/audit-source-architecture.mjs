import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const sourceRoot = path.join(root, 'src');
const failures = [];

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
