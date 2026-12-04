import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const manifestPath = resolve(
  process.argv[2] ?? 'scripts/imagebed/imagebed-migration-manifest.json',
);
const format = process.argv.includes('--markdown') ? 'markdown' : 'json';
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');
const cdn = (path) =>
  `https://cdn.jsdelivr.net/gh/${manifest.repository}@${manifest.branch}/${encodePath(path)}`;
const retiredTargets = new Set(
  (manifest.quarantineCleanupCandidates ?? [])
    .filter((item) => item.ownerApproved)
    .map((item) => item.path),
);

const rows = manifest.moves.map((move) => ({
  source: move.source,
  target: move.target,
  sourceUrl: cdn(move.source),
  targetUrl: cdn(move.target),
  sha: move.sha,
  active: !retiredTargets.has(move.target),
}));

if (format === 'markdown') {
  console.log('| Historical source | Canonical target | State | Target CDN URL |');
  console.log('| --- | --- | --- | --- |');
  for (const row of rows)
    console.log(
      `| \`${row.source}\` | \`${row.target}\` | ${row.active ? 'active' : 'retired'} | ${row.targetUrl} |`,
    );
} else {
  console.log(
    JSON.stringify(
      { repository: manifest.repository, branch: manifest.branch, urls: rows },
      null,
      2,
    ),
  );
}
