import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join, relative, resolve, posix } from 'node:path';

// Planning only: all remote requests are public GETs; no credentials are read.
const root = resolve(import.meta.dirname, '../..');
const manifestPath = join(root, 'scripts/imagebed/library-migration-plan.json');
const reportPath = join(root, 'docs/plans/IMAGEBED-LIBRARY-MAPPING.md');
const repository = 'Suxilan/Cloud-Image-alpha';
const api = `https://api.github.com/repos/${repository}`;
const write = process.argv.includes('--write-plan');
const historical = JSON.parse(
  await readFile(join(root, 'scripts/imagebed/imagebed-migration-manifest.json'), 'utf8'),
);

async function get(endpoint) {
  const response = await fetch(`${api}${endpoint}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Suxilan-Library-Plan' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Public GitHub GET failed: HTTP ${response.status}`);
  return response.json();
}

const ref = await get('/git/ref/heads/main');
const baselineCommit = ref.object.sha;
const tree = await get(`/git/trees/${baselineCommit}?recursive=1`);
if (tree.truncated) throw new Error('Remote tree is truncated; no plan can be frozen.');
const inventory = tree.tree.filter((item) => item.type === 'blob');
const images = inventory
  .filter((item) => item.path.startsWith('imagebed/'))
  .sort((a, b) => a.path.localeCompare(b.path, 'en'));
if (!write) {
  const frozen = JSON.parse(await readFile(manifestPath, 'utf8'));
  const objects = new Map(images.map((item) => [item.path, item]));
  const refresh = JSON.parse(
    await readFile(join(root, 'scripts/imagebed/photography-refresh.json'), 'utf8'),
  );
  const expected = new Map(
    frozen.moves.flatMap((move) => [
      [move.source, move],
      [move.target, move],
    ]),
  );
  for (const path of refresh.removed) expected.delete(path);
  for (const item of refresh.added) expected.set(item.path, item);
  const known = new Set(expected.keys());
  const mismatches = [...expected]
    .filter(([path, item]) => {
      const actual = objects.get(path);
      return actual?.sha !== item.sha || actual.size !== item.size;
    })
    .map(([path]) => path);
  const additionalPaths = images.filter((item) => !known.has(item.path)).map((item) => item.path);
  console.log(
    JSON.stringify(
      {
        baselineCommit,
        frozenObjects: frozen.moves.length,
        expectedObjects: expected.size,
        additionalPaths,
        mismatches,
      },
      null,
      2,
    ),
  );
  process.exit(mismatches.length || additionalPaths.length ? 1 : 0);
}
const sources = [];
const extensions = new Set([
  '.md',
  '.mdx',
  '.astro',
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.css',
  '.json',
]);
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (extensions.has(extname(file))) {
      sources.push({
        file: relative(root, file).replaceAll('\\', '/'),
        text: await readFile(file, 'utf8'),
      });
    }
  }
}
await walk(join(root, 'src'));

const encode = (value) => value.split('/').map(encodeURIComponent).join('/');
const urls = (path) => ({
  cdn: `https://cdn.jsdelivr.net/gh/${repository}@main/${encode(path)}`,
  raw: `https://raw.githubusercontent.com/${repository}/main/${encode(path)}`,
});
function references(path) {
  const matches = [];
  const candidates = [path, encode(path)];
  for (const { file, text } of sources) {
    for (const [index, line] of text.split(/\r?\n/).entries()) {
      if (candidates.some((candidate) => line.includes(candidate))) {
        matches.push({ file, line: index + 1, kind: 'literal' });
      }
      // The theme owns four dynamically assembled URLs, not a fifth image.
      if (
        file === 'src/themes/dianchi-dusk/index.ts' &&
        path.startsWith('imagebed/themes/dianchi-dusk/v1/') &&
        line.includes('${coverBase}/' + posix.basename(path))
      ) {
        matches.push({ file, line: index + 1, kind: 'theme-template' });
      }
    }
  }
  return matches;
}

function shanghaiStamp(iso) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}${parts.month}${parts.day}-${parts.hour}${parts.minute}${parts.second}-000`;
}

const used = new Set();
const moves = [];
for (const item of images) {
  const source = item.path;
  const filename = posix.basename(source);
  const extension = posix.extname(source);
  let target;
  let naming;
  if (source.startsWith('imagebed/photography/') || source.startsWith('imagebed/themes/')) {
    if (
      source.startsWith('imagebed/themes/') &&
      !source.startsWith('imagebed/themes/dianchi-dusk/v1/')
    ) {
      throw new Error(`Unclassified theme: ${source}`);
    }
    target = source.replace(
      'imagebed/themes/dianchi-dusk/v1/',
      'imagebed/photography/dianchi-dusk/',
    );
    target = target.replace(/--(preview|display|hero|hero-mobile)--(\d+)\./, '--$1-$2.');
    naming = { basis: 'preserved-source-id-role-and-size', imageContentChanged: false };
  } else {
    const category =
      source.includes('/cover/') || source.startsWith('imagebed/covers/')
        ? 'covers'
        : source.includes('/figures/')
          ? 'figures'
          : null;
    if (!category) throw new Error(`Unclassified image: ${source}`);
    const embedded = filename.match(/(20\d{6})(\d{6})(\d{3})/);
    let stamp;
    if (embedded) {
      stamp = `${embedded[1]}-${embedded[2]}-${embedded[3]}`;
      naming = { basis: 'existing-filename-timestamp', originalFilename: filename };
    } else {
      const historicPath =
        historical.moves.find((move) => move.target === source)?.source ?? source;
      const commits = await get(
        `/commits?sha=${baselineCommit}&path=${encodeURIComponent(historicPath)}&per_page=100`,
      );
      if (!commits.length || commits.length === 100)
        throw new Error(`History requires review: ${historicPath}`);
      const earliest = commits.at(-1);
      stamp = shanghaiStamp(earliest.commit.committer.date);
      naming = {
        basis: 'earliest-known-path-commit-not-original-upload-time',
        historicalPath: historicPath,
        commit: earliest.sha,
        time: earliest.commit.committer.date,
        timezone: 'Asia/Shanghai',
        precision: 'second',
        originalFilename: filename,
      };
    }
    const base = `imagebed/${category}/${stamp.slice(0, 4)}/${stamp}`;
    target = `${base}${extension}`;
    let suffix = 2;
    while (used.has(target)) target = `${base}-${String(suffix++).padStart(2, '0')}${extension}`;
    if (suffix > 2) naming.collisionSuffix = suffix - 1;
  }
  if (used.has(target)) throw new Error(`Duplicate target: ${target}`);
  const existing = inventory.find((entry) => entry.path === target);
  if (existing && (existing.sha !== item.sha || existing.size !== item.size)) {
    throw new Error(`Target contains different bytes: ${target}`);
  }
  if (posix.extname(target) !== extension) throw new Error('Image format cannot change.');
  used.add(target);
  moves.push({
    source,
    target,
    sha: item.sha,
    size: item.size,
    naming,
    sourceUrls: urls(source),
    targetUrls: urls(target),
    references: references(source),
    state: 'planned-not-executed',
  });
}

const plan = {
  schemaVersion: 1,
  status: 'planned-ui-verification-pending',
  generatedAt: new Date().toISOString(),
  repository,
  branch: 'main',
  baselineCommit,
  baselineTree: tree.sha,
  imageCount: images.length,
  totalBytes: images.reduce((sum, image) => sum + image.size, 0),
  remoteMutationsPerformed: false,
  constraints: {
    preserveEveryImage: true,
    preserveBlobShaAndSize: true,
    changeExtensions: false,
    recompress: false,
    crop: false,
    addTestImages: false,
    preserveUnreferenced: true,
    deleteUnreferenced: false,
    uiVerificationBeforeMigration: true,
    humanUiUploadRequiredForAcceptance: true,
    oldPathCleanup:
      'separate step after copies and all references verified; exact batch approval required',
  },
  unaffectedRemoteFiles: inventory.filter((item) => !item.path.startsWith('imagebed/')),
  moves,
};
const countByCategory = Object.fromEntries(
  ['covers', 'figures', 'photography'].map((name) => [
    name,
    moves.filter((move) => move.target.startsWith(`imagebed/${name}/`)).length,
  ]),
);
const report = [
  '# Image Library Migration Mapping',
  '',
  '> Status: planned only. No remote images, PicList settings, or website references were changed.',
  '> UI verification must precede execution. Human UI upload remains an acceptance requirement.',
  '',
  `- Repository: \`${repository}\`, branch \`main\`.`,
  `- Recovery / inventory commit: \`${baselineCommit}\`.`,
  `- Frozen tree: \`${tree.sha}\`.`,
  `- Images: ${images.length}; bytes: ${plan.totalBytes}; covers: ${countByCategory.covers}; figures: ${countByCategory.figures}; photography: ${countByCategory.photography}.`,
  '- Each row retains its exact Git blob SHA and byte size. Formats and pixels must remain unchanged.',
  '- Timestamp source and exact source references are recorded in the machine-readable plan.',
  '- Existing timestamp filenames retain that timestamp. Other historical blog images use the earliest known path commit in Asia/Shanghai, not a claimed capture or original upload time. Collisions receive -02, -03, etc.',
  '- Reference counts cover current src files, including drafts and the four theme template URLs; historical documentation and backup trees are not runtime references.',
  '- The unreferenced CricaVPR figure is retained. No asset is dropped or merged.',
  '',
  'Rules: [Image library rules](./IMAGEBED-LIBRARY-RULES.md).',
  'Machine-readable inventory: [library-migration-plan.json](../../scripts/imagebed/library-migration-plan.json).',
  '',
  '| # | Current path | Planned path | Bytes | SHA | Source references |',
  '| --- | --- | --- | ---: | --- | --- |',
  ...moves.map(
    (move, index) =>
      `| ${index + 1} | \`${move.source}\` | \`${move.target}\` | ${move.size} | \`${move.sha}\` | ${move.references.map((ref) => `\`${ref.file}:${ref.line}\``).join('; ') || 'None; retain image'} |`,
  ),
  '',
  '## Execution Gates',
  '',
  '- [x] Freeze every current object and generate a collision-free one-to-one mapping.',
  '- [ ] Verify PicList UI naming, per-preset paths and cloud-manager browsing.',
  '- [ ] Verify no configuration applies image conversion, compression, watermarking or resizing.',
  '- [ ] Copy mapped objects without changing their bytes; verify SHA, size and public URLs.',
  '- [ ] Replace literal links and template URLs, preserving all article text and image metadata.',
  '- [ ] Update Studio upload planning and both upload entry points to the same rules.',
  '- [ ] Build and audit site references; review desktop/mobile images.',
  '- [ ] Verify the exact old-path cleanup batch and its recovery commit before separate cleanup.',
  '- [ ] Refresh cloud-manager folders; inspect all three categories and photo records in PicList.',
  '- [ ] Complete a human PicList UI upload and independently verify the resulting bytes and URL.',
  '- [ ] Write and validate the unified skill only after the workflow has passed.',
  '',
].join('\n');

if (write) {
  // A new snapshot must never silently replace an already reviewed plan.
  await writeFile(manifestPath, `${JSON.stringify(plan, null, 2)}\n`, { flag: 'wx' });
  await writeFile(reportPath, report, { flag: 'wx' });
}
console.log(
  JSON.stringify(
    {
      status: plan.status,
      baselineCommit,
      imageCount: plan.imageCount,
      totalBytes: plan.totalBytes,
      categories: countByCategory,
      unreferenced: moves.filter((move) => !move.references.length).map((move) => move.source),
      written: write ? [manifestPath, reportPath] : [],
      remoteMutationsPerformed: false,
    },
    null,
    2,
  ),
);
