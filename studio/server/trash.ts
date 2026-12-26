import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { atomicWrite } from './atomic-write.ts';
import { assertNoteId, assertRealPathInside, studioDirectory } from './paths.ts';
const digest = (s: Buffer) => createHash('sha256').update(s).digest('hex');
type Record = {
  receipt: string;
  id: string;
  title: string;
  createdAt: string;
  restored?: boolean;
  entries: { path: string; bytes: string; hash: string }[];
};
export function createTrash(root: string) {
  const directory = path.join(root, studioDirectory, 'trash');
  const recordPath = (receipt: string) => {
    if (!/^[a-f0-9-]{36}$/.test(receipt)) throw new Error('无效回收记录。');
    return path.join(directory, receipt + '.json');
  };
  const destination = (id: string, relative: string) => {
    const normalized = relative.replaceAll('\\', '/');
    if (path.posix.normalize(normalized) !== normalized || normalized.startsWith('/'))
      throw new Error('回收路径无效。');
    if (
      ![
        `${studioDirectory}/drafts/${id}.json`,
        `src/content/articles/${id}.md`,
        `src/content/articles/${id}.mdx`,
      ].includes(normalized) &&
      !normalized.startsWith(`${studioDirectory}/assets/staging/${id}/`)
    )
      throw new Error('回收路径无效。');
    return path.join(root, normalized);
  };
  const move = async (id: string, title: string, files: string[]) => {
    assertNoteId(id);
    const record: Record = {
      receipt: randomUUID(),
      id,
      title,
      createdAt: new Date().toISOString(),
      entries: [],
    };
    for (const file of [...new Set(files)]) {
      const relative = path.relative(root, file).replaceAll('\\', '/');
      const target = destination(id, relative);
      await assertRealPathInside(root, target);
      try {
        const bytes = await fs.readFile(target);
        record.entries.push({
          path: relative,
          bytes: bytes.toString('base64'),
          hash: digest(bytes),
        });
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    if (!record.entries.length) throw new Error('没有可移除的草稿。');
    await fs.mkdir(directory, { recursive: true });
    await atomicWrite(recordPath(record.receipt), JSON.stringify(record));
    for (const entry of record.entries) {
      const target = destination(id, entry.path);
      if (digest(await fs.readFile(target)) !== entry.hash)
        throw new Error('草稿在操作期间发生变化，已停止移除；备份保留在回收站。');
      await fs.unlink(target);
    }
    return { receipt: record.receipt, title, id, createdAt: record.createdAt };
  };
  const list = async () => {
    const result = [];
    for (const name of await fs.readdir(directory).catch(() => [])) {
      if (!/^[a-f0-9-]{36}\.json$/.test(name)) continue;
      try {
        const r: Record = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
        if (!r.restored)
          result.push({ receipt: r.receipt, id: r.id, title: r.title, createdAt: r.createdAt });
      } catch {}
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };
  const restore = async (receipt: string) => {
    const record: Record = JSON.parse(await fs.readFile(recordPath(receipt), 'utf8'));
    assertNoteId(record.id);
    if (record.restored) throw new Error('此草稿已经恢复。');
    for (const entry of record.entries) {
      const target = destination(record.id, entry.path);
      await assertRealPathInside(root, target);
      try {
        const existing = await fs.readFile(target);
        if (digest(existing) !== entry.hash)
          throw new Error('已有同名内容，恢复不会覆盖现有文章。');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    for (const entry of record.entries) {
      const target = destination(record.id, entry.path);
      await fs.mkdir(path.dirname(target), { recursive: true });
      try {
        await fs.writeFile(target, Buffer.from(entry.bytes, 'base64'), { flag: 'wx' });
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
        if (digest(await fs.readFile(target)) !== entry.hash)
          throw new Error('恢复期间出现同名内容，已停止，回收记录仍保留。');
      }
    }
    record.restored = true;
    await atomicWrite(recordPath(receipt), JSON.stringify(record));
    return { id: record.id, title: record.title };
  };
  return { move, list, restore };
}
