import { createHash, randomUUID } from 'node:crypto';
import { promises as fs, constants } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { assetsRoot, assertNoteId, assertRealPathInside, inside } from './paths.ts';
import { atomicWrite } from './atomic-write.ts';
import { stageAsset, uploadPlan } from './piclist.ts';
import { readNote, saveDraft } from './content.ts';
import type { StudioDraft } from './types.ts';
import { imageReferences, replaceImageUrl } from '../shared-assets.ts';

type Plan = Awaited<ReturnType<typeof stageAsset>>;
type Record = {
  plan: Plan;
  staged: string;
  url: string;
  published?: string;
  publishedHash?: string;
  sourceHash: string;
};
const manifests = path.join(assetsRoot, 'manifests');
const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const fingerprint = (draft: StudioDraft) =>
  digest(JSON.stringify([draft.id, draft.body, draft.metadata]));
const recordPath = (key: string) => {
  if (!/^[a-f0-9-]{36}$/.test(key)) throw new Error('Invalid asset ID.');
  return path.join(manifests, key + '.json');
};
async function readRecord(key: string) {
  const file = recordPath(key);
  await assertRealPathInside(assetsRoot, file);
  return JSON.parse(await fs.readFile(file, 'utf8')) as Record;
}
export async function stageLocalAsset(input: {
  id: string;
  role: 'cover' | 'figures';
  filename: string;
  buffer: Buffer;
}) {
  assertNoteId(input.id);
  if (input.buffer.length > 30 * 1024 * 1024) throw new Error('Image exceeds 30 MB.');
  const meta = await sharp(input.buffer, { limitInputPixels: 40_000_000 }).metadata();
  const extensions: { [format: string]: string } = {
    jpeg: '.jpg',
    png: '.png',
    webp: '.webp',
    avif: '.avif',
    gif: '.gif',
  };
  if (!meta.format || !extensions[meta.format])
    throw new Error('Choose a PNG, JPEG, WebP, AVIF or GIF image.');
  const plan = await stageAsset({ ...input, filename: 'image' + extensions[meta.format] });
  const staged = inside(assetsRoot, path.join(assetsRoot, 'staging', input.id, plan.filename));
  await assertRealPathInside(assetsRoot, staged);
  await fs.mkdir(path.dirname(staged), { recursive: true });
  await fs.copyFile(plan.local, staged, constants.COPYFILE_EXCL);
  const url = '/__studio/asset/staging/' + input.id + '/' + plan.filename;
  const record: Record = { plan, staged, url, sourceHash: digest(input.buffer) };
  await atomicWrite(recordPath(plan.planId), JSON.stringify(record));
  return {
    key: plan.planId,
    url,
    role: input.role,
    remotePath: plan.remotePath,
    metadata: plan.metadata,
  };
}
export async function readLocalAsset(relative: string) {
  if (
    !/^staging\/[a-z0-9][a-z0-9_-]*\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp|avif|gif)$/.test(
      relative,
    ) ||
    relative.split('/').includes('..')
  )
    throw new Error('Invalid local asset path.');
  const file = inside(assetsRoot, path.join(assetsRoot, relative));
  await assertRealPathInside(assetsRoot, file);
  return {
    buffer: await fs.readFile(file),
    type: {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.avif': 'image/avif',
      '.gif': 'image/gif',
    }[path.extname(file)]!,
  };
}
export async function prepareAssetBatch(draft: StudioDraft, stripMetadata: boolean) {
  const references = new Set(imageReferences(draft.body).map((item) => item.url));
  if (draft.metadata.cover) references.add(draft.metadata.cover);
  const records: Record[] = [];
  await fs.mkdir(manifests, { recursive: true });
  for (const name of await fs.readdir(manifests)) {
    if (!/^[a-f0-9-]{36}\.json$/.test(name)) continue;
    const record = await readRecord(name.slice(0, -5));
    if (record.plan.id === draft.id && references.has(record.url)) records.push(record);
  }
  const unresolved = [...references].filter(
    (url) => url.startsWith('/__studio/asset/') && !records.some((record) => record.url === url),
  );
  if (unresolved.length)
    throw new Error('Some staged image records are missing or belong to another article.');
  const batchId = randomUUID();
  const items = [];
  for (const record of records) {
    await assertRealPathInside(assetsRoot, record.staged);
    const bytes = await fs.readFile(record.staged);
    if (digest(bytes) !== record.sourceHash)
      throw new Error('Staged image changed; import it again.');
    const output = stripMetadata
      ? await sharp(bytes, { animated: true }).rotate().toBuffer()
      : bytes;
    await assertRealPathInside(assetsRoot, record.plan.local);
    await fs.mkdir(path.dirname(record.plan.local), { recursive: true });
    await fs.writeFile(record.plan.local, output);
    const meta = await sharp(output, { animated: true }).metadata();
    items.push({
      key: record.plan.planId,
      url: record.url,
      role: record.plan.role,
      remotePath: record.plan.remotePath,
      metadata: {
        ...record.plan.metadata,
        width: meta.width,
        height: meta.height,
        bytes: output.length,
        exifPresent: Boolean(meta.exif || meta.xmp),
        sourceMetadataPresent: Boolean(record.plan.metadata.exifPresent),
      },
      hash: digest(output),
    });
  }
  const manifest = { batchId, id: draft.id, fingerprint: fingerprint(draft), items };
  await atomicWrite(path.join(manifests, 'batch-' + batchId + '.json'), JSON.stringify(manifest));
  return manifest;
}
export async function uploadAssetBatch(
  batchId: string,
  confirm: boolean,
  uploader: typeof uploadPlan = uploadPlan,
) {
  if (!confirm) throw new Error('Exact batch confirmation is required.');
  recordPath(batchId);
  const file = path.join(manifests, 'batch-' + batchId + '.json');
  await assertRealPathInside(assetsRoot, file);
  const batch = JSON.parse(await fs.readFile(file, 'utf8')) as Awaited<
    ReturnType<typeof prepareAssetBatch>
  >;
  let draft = await readNote(batch.id);
  if (fingerprint(draft) !== batch.fingerprint)
    throw new Error('The draft changed; prepare a fresh image list.');
  const results: { key: string; success: boolean; error?: string }[] = [];
  for (const item of batch.items) {
    try {
      const record = await readRecord(item.key);
      if (digest(await fs.readFile(record.plan.local)) !== item.hash)
        throw new Error('Prepared image changed; prepare a fresh image list.');
      if (record.published && record.publishedHash !== item.hash)
        throw new Error(
          'This image was already published with different metadata settings. Import a new copy to change them.',
        );
      if (!record.published) {
        const result = await uploader(record.plan);
        record.published = result.publicUrl;
        record.publishedHash = item.hash;
        await atomicWrite(recordPath(item.key), JSON.stringify(record));
      }
      if (fingerprint(await readNote(batch.id)) !== fingerprint(draft))
        throw new Error('Draft changed during upload; verified URL retained for recovery.');
      draft = await saveDraft({
        ...draft,
        body: replaceImageUrl(draft.body, record.url, record.published),
        metadata: {
          ...draft.metadata,
          ...(draft.metadata.cover === record.url ? { cover: record.published } : {}),
        },
      });
      results.push({ key: item.key, success: true });
    } catch (error) {
      results.push({
        key: item.key,
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed.',
      });
    }
  }
  return { draft, results };
}
