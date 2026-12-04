import { promises as fs } from 'node:fs';
import path from 'node:path';

const dist = path.join(process.cwd(), 'dist');
const forbidden = [/__studio\/preview/i, /\.studio[\\/]/i, /Suxilan Authoring Studio/i];
const textExtensions = new Set(['.html', '.js', '.css', '.json', '.xml', '.txt', '.map']);

const walk = async (directory) => {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const target = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(target) : [target];
    }),
  );
  return files.flat();
};

const violations = [];
for (const file of await walk(dist)) {
  const relative = path.relative(dist, file).replaceAll('\\', '/');
  if (forbidden.some((pattern) => pattern.test(relative))) violations.push(relative);
  if (!textExtensions.has(path.extname(file))) continue;
  const source = await fs.readFile(file, 'utf8');
  if (forbidden.some((pattern) => pattern.test(source))) violations.push(`${relative} (content)`);
}

if (violations.length) {
  console.error(
    `Studio production-isolation audit failed:\n${[...new Set(violations)].join('\n')}`,
  );
  process.exit(1);
}

console.log('Studio production-isolation audit passed.');
