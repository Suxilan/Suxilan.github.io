import { createTrash } from './trash.ts';
import { hasLocalAssets } from '../shared-assets.ts';
import { createHash } from 'node:crypto';
import { atomicWrite } from './atomic-write.ts';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { parseDocument, YAMLMap } from 'yaml';
import { createArticleSchema } from '../../src/lib/content/schemas.ts';
import { registerTaxonomyItem, taxonomy, type TaxonomyKind } from '../../src/data/taxonomy.ts';
import {
  assertNoteId,
  assertRealPathInside,
  assetsRoot,
  contentRoot,
  draftPath,
  draftsRoot,
  inside,
  noteSourcePath,
  projectRoot,
  renderRoot,
} from './paths.ts';
import type { NoteSummary, StudioDraft, StudioMetadata } from './types.ts';

const metadataOrder = [
  'title',
  'description',
  'subtitle',
  'summary',
  'date',
  'updated',
  'kind',
  'category',
  'series',
  'tags',
  'cover',
  'coverAlt',
  'resources',
  'featured',
  'draft',
] as const;

const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

export const hasSourceConflict = (baseHash: string | null, current: string | null) =>
  current === null ? baseHash !== null : baseHash !== digest(current);

export const splitContent = (source: string) => {
  const normalized = source.replace(/^\uFEFF/, '');
  const match = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) throw new Error('Content file must start with YAML frontmatter.');
  const frontmatter = match[1];
  const document = parseDocument(frontmatter, { keepSourceTokens: true });
  if (document.errors.length)
    throw new Error(document.errors.map((error) => error.message).join('\n'));
  const metadata = (document.toJS() || {}) as StudioMetadata;
  metadata.tags ??= [];
  metadata.resources ??= [];
  metadata.featured ??= false;
  metadata.draft ??= false;
  return { document, metadata, body: normalized.slice(match[0].length) };
};

export const serializeContent = (
  base: string | undefined,
  metadata: StudioMetadata,
  body: string,
) => {
  const document = base ? splitContent(base).document : parseDocument('{}');
  if (!(document.contents instanceof YAMLMap)) {
    document.contents = document.createNode({}) as unknown as typeof document.contents;
  }
  const keys = new Set([...metadataOrder, ...Object.keys(metadata)]);
  for (const key of keys) {
    const value = metadata[key];
    const emptyArray = Array.isArray(value) && value.length === 0;
    if (value === undefined || value === null || value === '' || emptyArray) document.delete(key);
    else document.set(key, value);
  }
  return `---\n${document.toString({ lineWidth: 0 }).trimEnd()}\n---\n\n${body.replace(/\r\n/g, '\n').replace(/^\s*\n/, '')}`;
};

const findSource = async (id: string) => {
  for (const extension of ['.md', '.mdx'] as const) {
    const candidate = noteSourcePath(id, extension);
    try {
      await assertRealPathInside(contentRoot, candidate);
      await fs.access(candidate);
      return { file: candidate, extension };
    } catch {}
  }
  return null;
};

const walk = async (directory: string): Promise<string[]> => {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const target = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) return Promise.resolve([]);
      return entry.isDirectory() ? walk(target) : Promise.resolve([target]);
    }),
  );
  return nested.flat();
};

export const listNotes = async () => {
  const files = (await walk(contentRoot)).filter((file) => /\.(md|mdx)$/i.test(file));
  const notes: NoteSummary[] = await Promise.all(
    files.map(async (file) => {
      const source = await fs.readFile(file, 'utf8');
      const { metadata } = splitContent(source);
      const extension = path.extname(file) as '.md' | '.mdx';
      const id = path
        .relative(contentRoot, file)
        .replaceAll('\\', '/')
        .replace(/\.(md|mdx)$/i, '');
      const stat = await fs.stat(file);
      return {
        id,
        sourcePath: path.relative(projectRoot, file).replaceAll('\\', '/'),
        title: metadata.title,
        kind: metadata.kind || 'technical-note',
        description: metadata.summary || metadata.description || '',
        category: metadata.category || '',
        series: metadata.series || '',
        tags: metadata.tags || [],
        draft: Boolean(metadata.draft),
        featured: Boolean(metadata.featured),
        date: metadata.updated || metadata.date || stat.mtime.toISOString(),
        extension,
        studioOnly: false,
      };
    }),
  );

  const sourceIds = new Set(notes.map((note) => note.id));
  const draftFiles = (await walk(draftsRoot)).filter((file) => file.endsWith('.json'));
  for (const file of draftFiles) {
    try {
      const draft = JSON.parse(await fs.readFile(file, 'utf8')) as StudioDraft;
      if (sourceIds.has(draft.id)) continue;
      notes.push({
        id: draft.id,
        sourcePath: draft.sourcePath,
        title: draft.metadata.title || 'Untitled Studio draft',
        kind: draft.metadata.kind || 'technical-note',
        description: draft.metadata.summary || draft.metadata.description || '',
        category: draft.metadata.category || '',
        series: draft.metadata.series || '',
        tags: draft.metadata.tags || [],
        draft: true,
        featured: Boolean(draft.metadata.featured),
        date: draft.metadata.updated || draft.metadata.date || draft.updatedAt,
        extension: draft.extension,
        studioOnly: true,
      });
    } catch {
      // A malformed recovery record is ignored here and remains available for manual recovery.
    }
  }
  return notes.sort((a, b) => String(b.date).localeCompare(String(a.date)));
};

export const readNote = async (id: string): Promise<StudioDraft> => {
  assertNoteId(id);
  try {
    const saved = JSON.parse(await fs.readFile(draftPath(id), 'utf8')) as StudioDraft;
    return saved;
  } catch {}
  const source = await findSource(id);
  if (!source) throw new Error(`Note not found: ${id}`);
  const raw = await fs.readFile(source.file, 'utf8');
  const { metadata, body } = splitContent(raw);
  return {
    id,
    extension: source.extension,
    sourcePath: path.relative(projectRoot, source.file).replaceAll('\\', '/'),
    baseHash: digest(raw),
    metadata,
    body,
    updatedAt: new Date().toISOString(),
  };
};

export const createDraft = async (slug: string, kind: StudioMetadata['kind']) => {
  const id = assertNoteId(slug);
  if (await findSource(id)) throw new Error('A content file already uses this identifier.');
  try {
    await fs.access(draftPath(id));
    throw new Error('A Studio draft already uses this identifier.');
  } catch (error) {
    if (error instanceof Error && error.message.includes('already uses')) throw error;
  }
  const draft: StudioDraft = {
    id,
    extension: '.md',
    sourcePath: path.relative(projectRoot, noteSourcePath(id)).replaceAll('\\', '/'),
    baseHash: null,
    metadata: {
      title: '',
      kind,
      ...(kind === 'essay' ? { category: '随笔' } : {}),
      tags: [],
      resources: [],
      featured: false,
      draft: true,
    },
    body: '',
    updatedAt: new Date().toISOString(),
  };
  return saveDraft(draft);
};

export const validateDraft = (draft: StudioDraft) => {
  const result = createArticleSchema().safeParse(draft.metadata);
  if (result.success) return { valid: true, issues: [] as string[] };
  return {
    valid: false,
    issues: result.error.issues.map(
      (issue) => `${issue.path.join('.') || 'frontmatter'}: ${issue.message}`,
    ),
  };
};

export const saveDraft = async (input: StudioDraft) => {
  const id = assertNoteId(input.id);
  let baseHash = input.baseHash;
  try {
    const previous = JSON.parse(await fs.readFile(draftPath(id), 'utf8')) as StudioDraft;
    baseHash = previous.baseHash;
  } catch {}
  const draft: StudioDraft = {
    ...input,
    id,
    baseHash,
    updatedAt: new Date().toISOString(),
  };
  const savedDraftPath = draftPath(id);
  await fs.mkdir(draftsRoot, { recursive: true });
  await assertRealPathInside(draftsRoot, savedDraftPath);
  await atomicWrite(savedDraftPath, `${JSON.stringify(draft, null, 2)}\n`);

  return draft;
};

export const compileDraft = async (input: StudioDraft) => {
  const draft = await saveDraft(input);
  const validation = validateDraft(draft);
  if (!validation.valid) {
    throw new Error(`Preview compilation blocked:\n${validation.issues.join('\n')}`);
  }

  await fs.mkdir(path.join(renderRoot, 'compiled'), { recursive: true });
  const previewRevision = digest(
    JSON.stringify([draft.id, draft.extension, draft.metadata, draft.body]),
  ).slice(0, 16);
  await Promise.all(
    (['.md', '.mdx'] as const)
      .filter((extension) => extension !== draft.extension)
      .map((extension) =>
        fs.rm(path.join(renderRoot, `compiled`, `${previewRevision}${extension}`), { force: true }),
      ),
  );
  const source = await findSource(draft.id);
  const base = source ? await fs.readFile(source.file, 'utf8') : undefined;
  await atomicWrite(
    path.join(renderRoot, `compiled`, `${previewRevision}${draft.extension}`),
    serializeContent(
      base,
      { ...draft.metadata, draft: true, studioRevision: previewRevision },
      draft.body,
    ),
  );
  return { ...draft, validation, previewRevision };
};

export const writeDraftToProject = async (id: string, publicationCandidate: boolean) => {
  const draft = await readNote(id);
  const validation = validateDraft(draft);
  if (!validation.valid) throw new Error(validation.issues.join('\n'));
  if (hasLocalAssets(draft.body, draft.metadata.cover))
    throw new Error('Complete image publishing before writing this article to the project.');
  const current = await findSource(id);
  if (current) {
    const raw = await fs.readFile(current.file, 'utf8');
    if (hasSourceConflict(draft.baseHash, raw)) throw new Error('SOURCE_CONFLICT');
  } else if (hasSourceConflict(draft.baseHash, null)) {
    throw new Error('SOURCE_CONFLICT');
  }
  const target = current?.file || noteSourcePath(id, draft.extension);
  await assertRealPathInside(contentRoot, target);
  const base = current ? await fs.readFile(current.file, 'utf8') : undefined;
  const next = serializeContent(
    base,
    { ...draft.metadata, draft: publicationCandidate ? false : true },
    draft.body,
  );
  await atomicWrite(target, next);
  const nextHash = digest(next);
  const updated = {
    ...draft,
    baseHash: nextHash,
    metadata: { ...draft.metadata, draft: !publicationCandidate },
    updatedAt: new Date().toISOString(),
  };
  await atomicWrite(draftPath(id), `${JSON.stringify(updated, null, 2)}\n`);
  return updated;
};

export const taxonomySnapshot = () => taxonomy;

export const proposeTaxonomy = (kind: TaxonomyKind, label: string, slug: string) => {
  if (!['categories', 'series', 'tags'].includes(kind)) throw new Error('Invalid taxonomy kind.');
  if (
    typeof label !== 'string' ||
    !label.trim() ||
    label.length > 100 ||
    /[\r\n\x00-\x1f]/.test(label)
  )
    throw new Error('Taxonomy name must be 1–100 characters on one line.');
  if (typeof slug !== 'string') throw new Error('Taxonomy slug is required.');
  const normalizedLabel = label.trim().toLowerCase();
  const normalizedSlug = slug.trim().toLowerCase();
  const duplicate = Object.values(taxonomy)
    .flat()
    .find(
      (item) => item.label.trim().toLowerCase() === normalizedLabel || item.slug === normalizedSlug,
    );
  if (duplicate) throw new Error(`Taxonomy conflicts with ${duplicate.label} (${duplicate.slug}).`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
    throw new Error('Taxonomy slug must use lowercase letters, numbers and hyphens.');
  }
  return {
    kind,
    label: label.trim(),
    slug: normalizedSlug,
    affectedRoutes: [`/${kind}/${normalizedSlug}/`],
  };
};

let taxonomyWrites: Promise<unknown> = Promise.resolve();
export const applyTaxonomy = (kind: TaxonomyKind, label: string, slug: string) => {
  const operation = taxonomyWrites.then(() => writeTaxonomy(kind, label, slug));
  taxonomyWrites = operation.catch(() => undefined);
  return operation;
};

const writeTaxonomy = async (kind: TaxonomyKind, label: string, slug: string) => {
  const proposal = proposeTaxonomy(kind, label, slug);
  const file = path.join(projectRoot, 'src', 'data', 'taxonomy.ts');
  const source = await fs.readFile(file, 'utf8');
  const marker = `  ${kind}: [`;
  const start = source.indexOf(marker);
  if (start < 0) throw new Error(`Cannot locate ${kind} taxonomy registry.`);
  const close = source.indexOf('\n  ],', start);
  if (close < 0) throw new Error(`Cannot locate the end of ${kind} taxonomy registry.`);
  const line = `\n    { label: ${JSON.stringify(proposal.label)}, slug: ${JSON.stringify(proposal.slug)} },`;
  await atomicWrite(file, `${source.slice(0, close)}${line}${source.slice(close)}`);
  registerTaxonomyItem(proposal.kind, { label: proposal.label, slug: proposal.slug });
  return proposal;
};

export const auditDeletion = async (id: string) => {
  const source = await findSource(id);
  if (!source) throw new Error('Content file does not exist.');
  const sourceText = await fs.readFile(source.file, 'utf8');
  if (splitContent(sourceText).metadata.draft !== true)
    throw new Error('正式文章不能在草稿管理中移除。若需要线上下线，应单独确认撤稿发布。');
  const needle = `/notes/${assertNoteId(id)}/`;
  const files = await walk(path.join(projectRoot, 'src'));
  const references: string[] = [];
  for (const file of files.filter((item) => /\.(astro|ts|js|mjs|md|mdx|ya?ml|json)$/i.test(item))) {
    if (file === source.file) continue;
    const text = await fs.readFile(file, 'utf8');
    if (text.includes(needle))
      references.push(path.relative(projectRoot, file).replaceAll('\\', '/'));
  }
  return {
    id,
    revision: digest(sourceText + (await fs.readFile(draftPath(id), 'utf8').catch(() => ''))),
    path: path.relative(projectRoot, source.file).replaceAll('\\', '/'),
    references,
    confirmation: `DELETE ${id}`,
    deletionDiff: sourceText
      .split(/\r?\n/)
      .map((line) => `-${line}`)
      .join('\n'),
  };
};

export const conflictReport = async (id: string) => {
  const draft = await readNote(id);
  const source = await findSource(id);
  const current = source ? await fs.readFile(source.file, 'utf8') : '';
  const draftSource = serializeContent(current || undefined, draft.metadata, draft.body);
  const currentLines = current.split(/\r?\n/);
  const draftLines = draftSource.split(/\r?\n/);
  let prefix = 0;
  while (
    prefix < currentLines.length &&
    prefix < draftLines.length &&
    currentLines[prefix] === draftLines[prefix]
  )
    prefix += 1;
  let suffix = 0;
  while (
    suffix < currentLines.length - prefix &&
    suffix < draftLines.length - prefix &&
    currentLines[currentLines.length - 1 - suffix] === draftLines[draftLines.length - 1 - suffix]
  )
    suffix += 1;
  return {
    id,
    sourcePath: draft.sourcePath,
    baseHash: draft.baseHash,
    currentHash: current ? digest(current) : null,
    diff: [
      `@@ line ${prefix + 1} @@`,
      ...currentLines.slice(prefix, currentLines.length - suffix).map((line) => `-${line}`),
      ...draftLines.slice(prefix, draftLines.length - suffix).map((line) => `+${line}`),
    ].join('\n'),
  };
};

export const deleteContent = async (id: string, confirmation: string, revision: string) => {
  const audit = await auditDeletion(id);
  if (!revision || revision !== audit.revision)
    throw new Error('草稿在检查后发生变化，请重新检查移除范围。');
  if (confirmation !== audit.confirmation) throw new Error('Deletion confirmation does not match.');
  if (audit.references.length)
    throw new Error('Content still has references and cannot be deleted.');
  const trash = await createTrash(projectRoot).move(id, (await readNote(id)).metadata.title, [
    path.join(projectRoot, audit.path),
    draftPath(id),
  ]);
  return { ...audit, ...trash };
};

export type DraftDeletionAudit = {
  id: string;
  path: string;
  title: string;
  stagedAssets: string[];
  revision: string;
  confirmation: string;
};

export const draftDeletionConfirmation = (id: string) => `DELETE DRAFT ${assertNoteId(id)}`;

export const assertDraftDeletionEligible = (draft: StudioDraft, hasSource: boolean) => {
  if (hasSource)
    throw new Error(
      'This article exists in the project. Only isolated drafts can be deleted here.',
    );
  if (draft.metadata.draft !== true) throw new Error('Only drafts can be deleted.');
};

export const draftDeletionAudit = async (id: string): Promise<DraftDeletionAudit> => {
  const safeId = assertNoteId(id);
  let raw: string;
  try {
    raw = await fs.readFile(draftPath(safeId), 'utf8');
  } catch {
    throw new Error('Studio draft does not exist.');
  }
  const draft = JSON.parse(raw) as StudioDraft;
  assertDraftDeletionEligible(draft, Boolean(await findSource(safeId)));
  const stagingDir = inside(assetsRoot, path.join(assetsRoot, 'staging', safeId));
  const stagedAssets: string[] = [];
  try {
    for (const entry of await fs.readdir(stagingDir, { withFileTypes: true })) {
      if (entry.isFile())
        stagedAssets.push(
          path.relative(projectRoot, path.join(stagingDir, entry.name)).replaceAll('\\', '/'),
        );
    }
  } catch {
    /* No staged assets for this draft. */
  }
  return {
    id: safeId,
    path: path.relative(projectRoot, draftPath(safeId)).replaceAll('\\', '/'),
    title: draft.metadata.title || 'Untitled draft',
    stagedAssets,
    revision: digest(
      raw +
        (
          await Promise.all(
            stagedAssets.map((file) => fs.readFile(path.join(projectRoot, file)).then(digest)),
          )
        ).join(''),
    ),
    confirmation: draftDeletionConfirmation(safeId),
  };
};

export const deleteDraft = async (id: string, confirmation: string, revision: string) => {
  const audit = await draftDeletionAudit(id);
  if (!revision || revision !== audit.revision)
    throw new Error('草稿在检查后发生变化，请重新检查移除范围。');
  if (confirmation !== audit.confirmation) throw new Error('Deletion confirmation does not match.');
  const trash = await createTrash(projectRoot).move(id, audit.title, [
    draftPath(audit.id),
    ...audit.stagedAssets.map((file) => path.join(projectRoot, file)),
  ]);
  return { ...audit, ...trash };
};

export const ensureStudioDirectories = async () => {
  await Promise.all(
    [draftsRoot, renderRoot].map((directory) => fs.mkdir(directory, { recursive: true })),
  );
  await Promise.all(
    (['.md', '.mdx'] as const).map((extension) =>
      fs.rm(path.join(renderRoot, `active${extension}`), { force: true }),
    ),
  );
};
