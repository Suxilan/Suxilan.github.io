import { createHash, randomUUID } from 'node:crypto';
import { promises as fs, constants } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { assetsRoot, assertNoteId, assertRealPathInside, inside } from './paths.ts';
import { atomicWrite } from './atomic-write.ts';
import { stageAsset, uploadPlan } from './piclist.ts';
import { readNote, saveDraft } from './content.ts';
import type { StudioDraft } from './types.ts';
import { fetchExternalImage } from './external-image.ts';
import { articleImages, replaceImageUrl } from '../shared-assets.ts';

type Plan = Awaited<ReturnType<typeof stageAsset>>;
type Record = {
  plan: Plan;
  staged: string;
  url: string;
  published?: string;
  publishedHash?: string;
  sourceHash: string;
  importedFrom?: string;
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
export async function readLocalAsset(relative: string, thumbnail = false) {
  if (
    !/^staging\/[a-z0-9][a-z0-9_-]*\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp|avif|gif)$/.test(
      relative,
    ) ||
    relative.split('/').includes('..')
  )
    throw new Error('Invalid local asset path.');
  const file = inside(assetsRoot, path.join(assetsRoot, relative));
  await assertRealPathInside(assetsRoot, file);
  if (thumbnail) {
    // Generate a private preview in memory. Neither the staged file nor the upload plan changes.
    const buffer = await sharp(file, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 240, height: 180, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    return { type: 'image/webp', buffer };
  }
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

export async function prepareAssetBatch(
  draft: StudioDraft,
  stripMetadata: boolean,
  selected: string[] = [],
  download = fetchExternalImage,
) {
  assertNoteId(draft.id);
  const records: Record[] = [];
  await fs.mkdir(manifests, { recursive: true });
  for (const name of await fs.readdir(manifests)) {
    if (/^[a-f0-9-]{36}\.json$/.test(name)) records.push(await readRecord(name.slice(0, -5)));
  }
  const images = articleImages(draft.body, draft.metadata.cover);
  const requested = images.filter(
    (i) => i.source === 'local' || (i.source === 'external' && selected.includes(i.url)),
  );
  const failures: { url: string; error: string }[] = [];
  const plans = new Map<string, { record: Record; urls: string[] }>();
  for (const image of requested) {
    const { url, role } = image;
    let record = records.find((r) => r.plan.id === draft.id && r.url === url);
    if (image.source === 'external') {
      try {
        const buffer = await download(url);
        record = records.find(
          (r) =>
            r.plan.id === draft.id &&
            r.plan.role === role &&
            r.importedFrom === url &&
            r.sourceHash === digest(buffer),
        );
        if (!record) {
          const asset = await stageLocalAsset({ id: draft.id, role, filename: 'external', buffer });
          record = await readRecord(asset.key);
          record.importedFrom = url;
          await atomicWrite(recordPath(asset.key), JSON.stringify(record));
          records.push(record);
        }
      } catch {
        failures.push({ url, error: '下载失败。请检查网络、替换图片或取消转存以保留原链接。' });
        continue;
      }
    }
    if (!record) throw new Error('找不到本篇文章的暂存图片，请重新插入。');
    const group = plans.get(record.plan.planId) ?? { record, urls: [] };
    group.urls.push(url);
    plans.set(record.plan.planId, group);
  }
  const batchId = randomUUID();
  const items = [];
  const grouped = new Map<string, string[]>();
  for (const { record, urls } of plans.values()) {
    await assertRealPathInside(assetsRoot, record.staged);
    const bytes = await fs.readFile(record.staged);
    if (digest(bytes) !== record.sourceHash)
      throw new Error('Staged image changed; import it again.');
    const input = await sharp(bytes).metadata();
    const sensitive = Boolean(input.exif || input.xmp || input.iptc || input.comments?.length);
    const output =
      stripMetadata && sensitive
        ? await sharp(bytes, { animated: true }).rotate().toBuffer()
        : bytes;
    await assertRealPathInside(assetsRoot, record.plan.local);
    await fs.mkdir(path.dirname(record.plan.local), { recursive: true });
    await fs.writeFile(record.plan.local, output);
    const meta = await sharp(output, { animated: true }).metadata();
    const hash = digest(output);
    const previous = grouped.get(hash);
    if (previous) {
      previous.push(...urls);
      continue;
    }
    grouped.set(hash, urls);
    const existing = records.find(
      (r) =>
        r.publishedHash === hash &&
        r.published === r.plan.publicUrl &&
        r.published?.startsWith(
          'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/imagebed/',
        ),
    );
    items.push({
      urls,
      reuse: existing?.published,
      publicUrl: existing?.published || record.plan.publicUrl,
      key: record.plan.planId,
      url: record.url,
      role: record.plan.role,
      remotePath: existing?.plan.remotePath || record.plan.remotePath,
      metadata: {
        ...record.plan.metadata,
        width: meta.width,
        height: meta.height,
        bytes: output.length,
        exifPresent: Boolean(meta.exif || meta.xmp || meta.iptc || meta.comments?.length),
        sourceMetadataPresent: sensitive,
        changed: !output.equals(bytes),
      },
      hash,
    });
  }
  const manifest = { batchId, id: draft.id, fingerprint: fingerprint(draft), items, failures };
  await atomicWrite(path.join(manifests, 'batch-' + batchId + '.json'), JSON.stringify(manifest));
  return manifest;
}
export async function uploadAssetBatch(
  batchId: string,
  confirm: boolean,
  uploader: typeof uploadPlan = uploadPlan,
  progress?: (index: number, completed: boolean, success?: boolean) => void,
) {
  if (!confirm) throw new Error('Exact batch confirmation is required.');
  recordPath(batchId);
  const file = path.join(manifests, 'batch-' + batchId + '.json');
  await assertRealPathInside(assetsRoot, file);
  const batch = JSON.parse(await fs.readFile(file, 'utf8')) as Awaited<
    ReturnType<typeof prepareAssetBatch>
  >;
  if (!batch.failures || batch.failures.length || !batch.items.length)
    throw new Error('请先完成图片检查，处理下载失败的外链。');
  let draft = await readNote(batch.id);
  if (fingerprint(draft) !== batch.fingerprint)
    throw new Error('The draft changed; prepare a fresh image list.');
  const results: { key: string; success: boolean; error?: string }[] = [];
  for (const [index, item] of batch.items.entries()) {
    progress?.(index, false);
    try {
      const record = await readRecord(item.key);
      if (record.plan.id !== batch.id || (!item.reuse && record.plan.publicUrl !== item.publicUrl))
        throw new Error('上传清单已变更，请重新检查。');
      await assertRealPathInside(assetsRoot, record.plan.local);
      await assertRealPathInside(assetsRoot, record.staged);
      if (
        digest(await fs.readFile(record.staged)) !== record.sourceHash ||
        digest(await fs.readFile(record.plan.local)) !== item.hash
      )
        throw new Error('Prepared image changed; prepare a fresh image list.');
      if (record.published && record.publishedHash !== item.hash)
        throw new Error(
          'This image was already published with different metadata settings. Import a new copy to change them.',
        );
      if (fingerprint(await readNote(batch.id)) !== fingerprint(draft))
        throw new Error('草稿已修改，请重新检查。');
      if (item.reuse) {
        if (
          !item.reuse.startsWith(
            'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/imagebed/',
          )
        )
          throw new Error('复用地址无效。');
        const res = await fetch(item.reuse, { signal: AbortSignal.timeout(12000) });
        if (!res.ok || digest(Buffer.from(await res.arrayBuffer())) !== item.hash)
          throw new Error('已有图片校验失败，已保留原链接，请重试。');
        record.published = item.reuse;
        record.publishedHash = item.hash;
        await atomicWrite(recordPath(item.key), JSON.stringify(record));
      } else if (!record.published) {
        const result = await uploader(record.plan);
        record.published = result.publicUrl;
        record.publishedHash = item.hash;
        await atomicWrite(recordPath(item.key), JSON.stringify(record));
      }
      if (fingerprint(await readNote(batch.id)) !== fingerprint(draft))
        throw new Error('Draft changed during upload; verified URL retained for recovery.');
      const published = record.published;
      if (published !== item.publicUrl) throw new Error('上传地址与清单不一致。');
      draft = await saveDraft({
        ...draft,
        body: item.urls.reduce((body, url) => replaceImageUrl(body, url, published), draft.body),
        metadata: {
          ...draft.metadata,
          ...(item.urls.includes(draft.metadata.cover || '') ? { cover: record.published } : {}),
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
    progress?.(index, true, results[index].success);
  }
  return { draft: await readNote(batch.id), results };
}
