import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const backupRoot = path.join(root, 'backup');
const docsRoot = path.join(root, 'src', 'content', 'docs');

const nowStamp = new Date()
  .toISOString()
  .replace(/[-:T.Z]/g, '')
  .slice(0, 14);

const titleMap = new Map([
  ['cricavpr', 'CricaVPR 论文阅读'],
  ['netvlad', 'NetVLAD 论文阅读'],
  ['supervlad', 'SuperVLAD 论文阅读'],
  ['matrix_calculus', '矩阵微分笔记'],
  ['matrix-calculus', '矩阵微分笔记'],
  ['scaled_dot_product_attention', 'Scaled Dot-Product Attention 数学剖析'],
  ['scaled-dot-product-attention', 'Scaled Dot-Product Attention 数学剖析'],
  ['attention_is_all_you_need', '重温 Attention is All You Need'],
  ['attention-is-all-you-need', '重温 Attention is All You Need'],
  ['image-retrieval_tutorials', 'Image Retrieval Tutorials'],
  ['image-retrieval-tutorials', 'Image Retrieval Tutorials'],
  ['vlad', 'VLAD 笔记'],
  ['whitening', '白化（Whitening）及其可微分做法'],
]);

const metaRules = [
  {
    test: /cricavpr|netvlad|supervlad|image[-_]?retrieval/i,
    category: '论文阅读',
    series: 'VPR-Series',
    tags: ['VPR', 'Image Retrieval', 'Visual Place Recognition'],
  },
  {
    test: /vlad/i,
    category: '算法笔记',
    series: 'VLAD族系',
    tags: ['VLAD', 'NetVLAD', 'Feature Aggregation'],
  },
  {
    test: /attention|transformer|rope/i,
    category: '算法笔记',
    series: 'Transformer',
    tags: ['Attention', 'Transformer', 'Deep Learning'],
  },
  {
    test: /matrix|whitening/i,
    category: '数学笔记',
    series: 'DL&Math',
    tags: ['Math', 'Deep Learning'],
  },
];

const summaries = new Map([
  ['cricavpr', 'Lu Feng 博士的另一种作法，看看大佬是怎么写作的。'],
  ['netvlad', '理解端到端地点识别里最经典的特征聚合范式。'],
  ['supervlad', 'GhostVLAD + decentralization? 看看大佬是怎么把论文送进 NIPS 的。'],
  ['matrix_calculus', '给深度学习推导留下可复查、可引用的数学底座。'],
  ['scaled_dot_product_attention', '严格推导 SDPA 的设计哲学：缩放因子、点积相似度、Q-K-V 分离。'],
]);

async function walk(dir) {
  const items = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) items.push(...(await walk(full)));
    if (entry.isFile()) items.push(full);
  }
  return items;
}

async function findHugoNotesDir() {
  const files = await walk(backupRoot);
  const noteFiles = files.filter((file) => /[\\/]content[\\/]notes[\\/].+\.md$/i.test(file));
  if (!noteFiles.length) {
    throw new Error('No Hugo note files found under backup/**/content/notes.');
  }
  return path.dirname(noteFiles[0]);
}

function stripFrontmatter(input) {
  const text = input.replace(/^\uFEFF/, '');
  const yaml = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (yaml) return { oldMatter: yaml[1], body: text.slice(yaml[0].length) };
  const toml = text.match(/^\+\+\+\s*\n([\s\S]*?)\n\+\+\+\s*\n?/);
  if (toml) return { oldMatter: toml[1], body: text.slice(toml[0].length) };
  return { oldMatter: '', body: text };
}

function pickOldValue(matter, key) {
  const match = matter.match(new RegExp(`^${key}\\s*[:=]\\s*['"]?(.+?)['"]?\\s*$`, 'im'));
  return match?.[1]?.replace(/,$/, '').trim();
}

function normalizeSlug(name) {
  return name.replace(/\.md$/i, '').replace(/_/g, '-').replace(/\s+/g, '-').toLowerCase();
}

function classify(slug) {
  return (
    metaRules.find((rule) => rule.test.test(slug)) ?? {
      category: '技术笔记',
      series: 'World Log',
      tags: ['Notes'],
    }
  );
}

function targetDir(slug) {
  if (/cricavpr|netvlad|supervlad|image-retrieval/.test(slug)) return 'papers';
  return 'notes';
}

function quote(value) {
  return JSON.stringify(value ?? '');
}

function buildFrontmatter({ slug, oldMatter, sourceStat }) {
  const legacyName = slug.replace(/-/g, '_');
  const rule = classify(slug);
  const oldTitle = pickOldValue(oldMatter, 'title');
  const title = oldTitle || titleMap.get(legacyName) || titleMap.get(slug) || slug;
  const description =
    pickOldValue(oldMatter, 'description') ||
    summaries.get(legacyName) ||
    summaries.get(slug) ||
    '';
  const date = pickOldValue(oldMatter, 'date') || sourceStat.mtime.toISOString().slice(0, 10);
  const cover =
    pickOldValue(oldMatter, 'cover') ||
    pickOldValue(oldMatter, 'image') ||
    pickOldValue(oldMatter, 'featured_image');

  const lines = [
    '---',
    `title: ${quote(title)}`,
    description ? `description: ${quote(description)}` : undefined,
    description ? `summary: ${quote(description)}` : undefined,
    `date: ${date}`,
    `category: ${quote(rule.category)}`,
    `series: ${quote(rule.series)}`,
    'tags:',
    ...rule.tags.map((tag) => `  - ${quote(tag)}`),
    cover ? `cover: ${quote(cover)}` : undefined,
    cover ? `coverAlt: ${quote(title)}` : undefined,
    '---',
    '',
  ];

  return lines.filter(Boolean).join('\n');
}

async function main() {
  const sourceDir = await findHugoNotesDir();
  const oldDocsBackup = path.join(backupRoot, `astro-docs-before-hugo-migration-${nowStamp}`);

  if (existsSync(docsRoot)) {
    await mkdir(path.dirname(oldDocsBackup), { recursive: true });
    await rename(docsRoot, oldDocsBackup);
  }

  await mkdir(path.join(docsRoot, 'notes'), { recursive: true });
  await mkdir(path.join(docsRoot, 'papers'), { recursive: true });

  const sourceFiles = (await readdir(sourceDir)).filter(
    (name) => name.endsWith('.md') && !name.startsWith('_'),
  );

  for (const fileName of sourceFiles) {
    const sourcePath = path.join(sourceDir, fileName);
    const slug = normalizeSlug(fileName);
    const raw = await readFile(sourcePath, 'utf8');
    const sourceStat = await stat(sourcePath);
    const { oldMatter, body } = stripFrontmatter(raw);
    const frontmatter = buildFrontmatter({ slug, oldMatter, sourceStat });
    const destination = path.join(docsRoot, targetDir(slug), `${slug}.md`);

    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, `${frontmatter}${body.trim()}\n`, 'utf8');
  }

  console.log(`Migrated ${sourceFiles.length} notes from ${path.relative(root, sourceDir)}.`);
  console.log(`Previous Astro docs backed up at ${path.relative(root, oldDocsBackup)}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
