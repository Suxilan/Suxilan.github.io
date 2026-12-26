import { promises as fs } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { expect, test, vi } from 'vitest';
import { createDraft, saveDraft, readNote, writeDraftToProject } from '../server/content';
import {
  stageLocalAsset,
  prepareAssetBatch,
  uploadAssetBatch,
  readLocalAsset,
} from '../server/staged-assets';
import { assetsRoot, draftsRoot } from '../server/paths';
test('batch verifies each object, saves successes atomically and retains failed references', async () => {
  const slug = 'asset-test-' + crypto.randomUUID(),
    id = slug;
  const files: string[] = [];
  try {
    const source = await createDraft(slug, 'technical-note');
    files.push(path.join(draftsRoot, id + '.json'));
    const bytes = await sharp({
      create: { width: 32, height: 20, channels: 3, background: '#668899' },
    })
      .png()
      .toBuffer();
    const first = await stageLocalAsset({ id, role: 'cover', filename: 'a.png', buffer: bytes });
    const second = await stageLocalAsset({
      id,
      role: 'figures',
      filename: 'b.png',
      buffer: await sharp(bytes).negate().png().toBuffer(),
    });
    for (const asset of [first, second]) {
      const recordPath = path.join(assetsRoot, 'manifests', asset.key + '.json');
      files.push(recordPath);
      const record = JSON.parse(await fs.readFile(recordPath, 'utf8'));
      files.push(record.staged, record.plan.local);
    }
    let draft = await saveDraft({
      ...source,
      metadata: { ...source.metadata, title: 'Asset test', cover: first.url },
      body: `![cover](${first.url})\n\n![figure](${second.url})`,
    });
    expect(
      (await readLocalAsset(first.url.replace('/__studio/asset/', ''))).buffer.equals(bytes),
    ).toBe(true);
    await expect(readLocalAsset('../secrets.json')).rejects.toThrow();
    await expect(writeDraftToProject(id, true)).rejects.toThrow('image publishing');
    const batch = await prepareAssetBatch(draft, true);
    files.push(path.join(assetsRoot, 'manifests', 'batch-' + batch.batchId + '.json'));
    const uploader = vi.fn(async (plan: { publicUrl: string }) => {
      if (plan.publicUrl.includes('/figures/')) throw new Error('Simulated unavailable CDN');
      return { success: true, returned: plan.publicUrl, publicUrl: plan.publicUrl };
    });
    await expect(uploadAssetBatch(batch.batchId, false, uploader)).rejects.toThrow('confirmation');
    expect(uploader).not.toHaveBeenCalled();
    const result = await uploadAssetBatch(batch.batchId, true, uploader);
    expect(result.results.filter((r) => r.success)).toHaveLength(1);
    expect(result.draft.metadata.cover).toContain('https://cdn.jsdelivr.net/');
    expect(result.draft.body).toContain(second.url);
    expect(result.draft.body).not.toContain(first.url);
    expect((await readNote(id)).body).toBe(result.draft.body);
    const stale = await prepareAssetBatch(result.draft, true);
    files.push(path.join(assetsRoot, 'manifests', 'batch-' + stale.batchId + '.json'));
    await saveDraft({ ...result.draft, body: result.draft.body + '\nNew edit' });
    await expect(uploadAssetBatch(stale.batchId, true, uploader)).rejects.toThrow('draft changed');
  } finally {
    for (const file of files) await fs.unlink(file).catch(() => undefined);
    await fs.rmdir(path.join(assetsRoot, 'staging', id)).catch(() => undefined);
  }
});

test('selected external and local copies share one exact upload, preserve captions and reuse later', async () => {
  const id = 'image-review-' + crypto.randomUUID();
  const nextId = id + '-next';
  const url = 'https://example.org/image.jpg?size=10';
  const bytes = await sharp({
    create: { width: 34, height: 26, channels: 3, background: '#443366' },
  })
    .jpeg({ quality: 98 })
    .toBuffer();
  const download = vi.fn(async () => bytes);
  const uploader = vi.fn(async (plan: { publicUrl: string }) => ({
    success: true,
    returned: plan.publicUrl,
    publicUrl: plan.publicUrl,
  }));
  try {
    const first = await createDraft(id, 'essay');
    const cover = await stageLocalAsset({
      id,
      role: 'cover',
      filename: 'cover.jpg',
      buffer: bytes,
    });
    const body = '![配图](<' + url + '> "Studio 插图 || caption=图注")\n\n' + url;
    const draft = await saveDraft({
      ...first,
      metadata: { ...first.metadata, cover: cover.url },
      body,
    });
    const failed = await prepareAssetBatch(draft, true, [url], async () => {
      throw Error('offline');
    });
    await expect(uploadAssetBatch(failed.batchId, true, uploader)).rejects.toThrow('外链');
    const batch = await prepareAssetBatch(draft, true, [url], download);
    expect((await readNote(id)).body).toBe(body);
    expect(batch.items).toHaveLength(1);
    expect(batch.items[0].metadata.changed).toBe(false);
    expect(batch.items[0].metadata.bytes).toBe(bytes.length);
    const result = await uploadAssetBatch(batch.batchId, true, uploader);
    expect(result.draft.body).toBe(body.replace(url, result.draft.metadata.cover!));
    expect(uploader).toHaveBeenCalledTimes(1);
    const next = await saveDraft({ ...(await createDraft(nextId, 'essay')), body });
    const reuse = await prepareAssetBatch(next, true, [url], download);
    expect(reuse.items[0].reuse).toBe(result.draft.metadata.cover);
    vi.stubGlobal('fetch', async () => new Response(new Uint8Array(bytes)));
    const repeated = await uploadAssetBatch(reuse.batchId, true, uploader);
    expect(repeated.draft.body).toBe(result.draft.body);
    expect(uploader).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
    const folder = path.join(assetsRoot, 'manifests');
    for (const name of await fs.readdir(folder)) {
      if (!name.endsWith('.json')) continue;
      const file = path.join(folder, name);
      const record = JSON.parse(await fs.readFile(file, 'utf8'));
      if (![id, nextId].includes(record.plan?.id || record.id)) continue;
      if (record.plan) for (const f of [record.plan.local, record.staged]) await fs.unlink(f);
      await fs.unlink(file);
    }
    for (const slug of [id, nextId]) {
      await fs.unlink(path.join(draftsRoot, slug + '.json')).catch(() => undefined);
      await fs.rmdir(path.join(assetsRoot, 'staging', slug)).catch(() => undefined);
    }
  }
});
