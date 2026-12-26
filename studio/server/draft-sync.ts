import path from 'node:path';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { splitContent } from './content.ts';
import { atomicWrite } from './atomic-write.ts';
import { assertRealPathInside } from './paths.ts';
import { hasLocalAssets } from '../shared-assets.ts';
import { draftRemote } from './draft-remote.ts';
import { portable, type Snapshot } from './draft-vault.ts';
import { createTrash } from './trash.ts';
import type { StudioDraft } from './types.ts';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const fingerprint = (d?: StudioDraft) =>
  d && hash(JSON.stringify([d.extension, d.baseHash, d.metadata, d.body]));
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const read = async (file: string) =>
  fs.readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
type State = {
  head: string;
  savedAt?: string;
  items: Record<string, { hash: string; archived: boolean }>;
};
type Options = {
  mode?: 'init' | 'connect' | 'sync';
  prompt?: () => Promise<string>;
  running?: boolean;
  remote?: string;
};

export async function syncDrafts(root: string, options: Options = {}) {
  const dir = path.join(root, '.studio', 'drafts');
  const cloud = path.join(root, '.studio', 'cloud');
  const state = path.join(cloud, 'state.json');
  const lock = path.join(cloud, 'sync.lock');
  const remote = draftRemote(root, options.remote);
  await assertRealPathInside(root, cloud);
  await assertRealPathInside(root, dir);
  await fs.mkdir(dir, { recursive: true });
  await fs.mkdir(cloud, { recursive: true });
  await fs.writeFile(lock, String(process.pid), { flag: 'wx' }).catch(() => {
    throw new Error('另一项同步正在运行。若进程已退出，请检查 .studio/cloud/sync.lock。');
  });
  try {
    const prior: State = JSON.parse((await read(state)) ?? '{"head":"","items":{}}');
    const mode = options.mode ?? 'sync';
    const server = await remote.load(mode, options.prompt);
    if (prior.head && prior.head !== server.head)
      await remote.checkHistory(prior.head, server.head);
    const published = await remote.articles();
    const local: Snapshot = new Map();
    const original = new Map<string, string>();
    const file = (id: string) => path.join(dir, id + '.json');
    const source = async (d: StudioDraft) => {
      const target = path.join(root, d.sourcePath);
      await assertRealPathInside(root, target);
      return read(target);
    };
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (!entry.name.endsWith('.json')) continue;
      if (!entry.isFile()) throw new Error('草稿目录包含非普通文件。');
      const raw = await fs.readFile(path.join(dir, entry.name), 'utf8');
      const draft = portable(JSON.parse(raw));
      if (entry.name !== draft.id + '.json') throw new Error('草稿文件名与标识不一致。');
      original.set(draft.id, raw);
      const base = await published(draft.id);
      if (base !== null) {
        const article = splitContent(base);
        if (
          article.body.replaceAll('\r\n', '\n').trim() ===
            draft.body.replaceAll('\r\n', '\n').trim() &&
          isDeepStrictEqual(article.metadata, draft.metadata)
        )
          continue;
      }
      // A local "write to project" can change the base to bytes that don't exist on another device.
      const current = await source(draft);
      if (current !== null && hash(current) === draft.baseHash)
        draft.baseHash = base === null ? null : hash(base);
      local.set(draft.id, draft);
    }
    const next: Snapshot = new Map(server.records);
    // A missing cache directory is not evidence that the author deleted a draft.
    const removed = new Set(
      (await createTrash(root).list())
        .filter((item) => prior.savedAt && item.createdAt >= prior.savedAt)
        .map((item) => item.id),
    );
    const archived = new Set<string>();
    const restore = new Map<string, StudioDraft | undefined>();
    const conflicts: string[] = [];
    const history = async (d: StudioDraft) => {
      const target = path.join(cloud, 'history', d.id + '.' + fingerprint(d) + '.json');
      await assertRealPathInside(cloud, target);
      await atomicWrite(target, json(d));
    };
    for (const id of new Set([
      ...server.records.keys(),
      ...local.keys(),
      ...Object.keys(prior.items),
    ])) {
      const here = local.get(id);
      const there = server.records.get(id);
      const previous = Object.hasOwn(prior.items, id) ? prior.items[id] : undefined;
      const old =
        !original.has(id) && !previous?.archived && !removed.has(id) ? undefined : previous;
      const left = fingerprint(here),
        right = fingerprint(there);
      if (left === right) continue;
      if (!here && old?.archived && old.hash === right) {
        archived.add(id);
        continue;
      }
      if (right === old?.hash) {
        if (here) next.set(id, here);
        else next.delete(id);
      } else if ((left !== old?.hash && !(!here && old?.archived)) || options.running) {
        if (there) await history(there);
        if (here) await history(here);
        conflicts.push(id);
      } else if (there) {
        const current = await source(there);
        const head = await published(id);
        const alreadyPublished =
          head !== null &&
          isDeepStrictEqual(splitContent(head).metadata, there.metadata) &&
          splitContent(head).body.trim() === there.body.trim();
        if (
          alreadyPublished ||
          (current === null ? null : hash(current)) !== there.baseHash ||
          (head === null ? null : hash(head)) !== there.baseHash
        ) {
          // Keep old editorial copies accessible without masking a newer published article.
          await history(there);
          archived.add(id);
          if (here) restore.set(id, undefined);
        } else restore.set(id, there);
      } else if (here) restore.set(id, undefined);
    }
    if (conflicts.length)
      throw new Error(
        options.running
          ? '云端有其他修改，请关闭 Studio 后运行 npm run studio:sync。'
          : '两台设备的草稿有冲突，请检查 .studio/cloud/history/ 内的副本。涉及 ' +
              conflicts.join('、'),
      );
    const changed =
      next.size !== server.records.size ||
      [...next].some(([id, d]) => fingerprint(d) !== fingerprint(server.records.get(id)));
    const head = changed || !server.head ? await server.push(next) : server.head;
    for (const [id, draft] of restore) {
      const target = file(id);
      await assertRealPathInside(dir, target);
      const before = await read(target);
      if (before !== (original.get(id) ?? null))
        throw new Error('同步期间本地草稿已变化，请关闭 Studio 后重试。');
      if (before !== null) await history(portable(JSON.parse(before)));
      if (draft) await atomicWrite(target, json(draft));
      else await fs.unlink(target);
    }
    const items = Object.fromEntries(
      [...next].map(([id, d]) => [id, { hash: fingerprint(d), archived: archived.has(id) }]),
    );
    await atomicWrite(state, json({ head, items, savedAt: new Date().toISOString() }));
    return {
      count: next.size,
      archived: archived.size,
      restored: restore.size,
      pendingImages: [...next.values()].some((d) => hasLocalAssets(d.body, d.metadata.cover)),
    };
  } finally {
    await fs.unlink(lock);
  }
}
