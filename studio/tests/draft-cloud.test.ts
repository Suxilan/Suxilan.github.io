import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { newCode, openSnapshot, recall, seal } from '../server/draft-vault';
import { syncDrafts } from '../server/draft-sync';
import { createTrash } from '../server/trash';
import type { StudioDraft } from '../server/types';

const draft = (id: string, body: string): StudioDraft => ({
  id,
  extension: '.md',
  baseHash: null,
  updatedAt: '2026-12-01',
  sourcePath: 'untrusted',
  metadata: { title: 'private title', tags: [], resources: [], featured: false, draft: true },
  body,
});
test('authenticated envelope hides names and text and rejects corruption and unsafe paths', () => {
  const code = newCode();
  const snapshot = new Map([['secret-slug', draft('secret-slug', 'secret text')]]);
  const bytes = seal(snapshot, code);
  expect(bytes.equals(seal(snapshot, code))).toBe(false);
  for (const text of ['secret-slug', 'secret text', 'private title', code])
    expect(bytes.includes(text)).toBe(false);
  expect(openSnapshot(bytes, code).get('secret-slug')?.sourcePath).toBe(
    'src/content/articles/secret-slug.md',
  );
  expect(() => openSnapshot(bytes, newCode())).toThrow();
  bytes[33] ^= 1;
  expect(() => openSnapshot(bytes, code)).toThrow();
  expect(() => seal(new Map([['id', draft('../escape', '')]]), code)).toThrow();
});

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
test('two clones round-trip edits, merge independent drafts and stop on conflicting edits', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-sync-'));
  try {
    const remote = path.join(root, 'remote.git'),
      a = path.join(root, 'a'),
      b = path.join(root, 'b');
    git(root, 'init', '--bare', '-b', 'main', remote);
    git(root, 'init', '-b', 'main', a);
    await fs.mkdir(path.join(a, 'src/content/articles'), { recursive: true });
    await fs.writeFile(
      path.join(a, 'src/content/articles/old.md'),
      '---\ntitle: New\n---\nNew text',
    );
    await fs.writeFile(path.join(a, '.gitignore'), '.studio/\n');
    git(a, 'add', '.');
    git(a, '-c', 'user.email=test@localhost', '-c', 'user.name=Tester', 'commit', '-m', 'base');
    git(a, 'push', remote, 'main');
    git(root, 'clone', remote, b);
    const file = (dir: string, id = 'first') => path.join(dir, '.studio', 'drafts', id + '.json');
    const write = async (dir: string, body: string, id = 'first') => {
      await fs.mkdir(path.dirname(file(dir, id)), { recursive: true });
      await fs.writeFile(file(dir, id), JSON.stringify(draft(id, body)));
    };
    await write(a, 'unpublished');
    await write(a, 'from a prior version', 'old');
    await fs.writeFile(path.join(a, 'staged'), 'keep me');
    git(a, 'add', 'staged');
    const tree = git(a, 'write-tree');
    await syncDrafts(a, { remote, mode: 'init' });
    expect(git(a, 'write-tree')).toEqual(tree);
    expect(git(remote, 'ls-tree', '--name-only', 'studio-drafts')).toBe('studio.bin');
    expect(git(remote, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'HEAD'));
    const code = await recall(path.join(a, '.git'));
    await expect(
      syncDrafts(b, { remote, mode: 'connect', prompt: async () => newCode() }),
    ).rejects.toThrow('口令');
    const result = await syncDrafts(b, { remote, mode: 'connect', prompt: async () => code });
    expect(result.archived).toBe(1);
    expect(JSON.parse(await fs.readFile(file(b), 'utf8')).body).toBe('unpublished');
    await expect(fs.access(file(b, 'old'))).rejects.toThrow();
    await write(b, 'second device');
    await syncDrafts(b, { remote });
    await write(a, 'other draft', 'other');
    await expect(syncDrafts(a, { remote, running: true })).rejects.toThrow('关闭 Studio');
    await syncDrafts(a, { remote });
    expect(JSON.parse(await fs.readFile(file(a), 'utf8')).body).toBe('second device');
    await syncDrafts(b, { remote });
    expect(JSON.parse(await fs.readFile(file(b, 'other'), 'utf8')).body).toBe('other draft');
    await fs.unlink(file(b, 'other'));
    await syncDrafts(b, { remote });
    expect(JSON.parse(await fs.readFile(file(b, 'other'), 'utf8')).body).toBe('other draft');
    await createTrash(b).move('other', 'test', [file(b, 'other')]);
    await syncDrafts(b, { remote });
    await syncDrafts(a, { remote });
    await expect(fs.access(file(a, 'other'))).rejects.toThrow();
    await write(a, 'a differs');
    await write(b, 'b differs');
    await syncDrafts(a, { remote });
    await expect(syncDrafts(b, { remote })).rejects.toThrow('冲突');
    expect(JSON.parse(await fs.readFile(file(b), 'utf8')).body).toBe('b differs');
    await expect(syncDrafts(b, { remote: path.join(root, 'offline.git') })).rejects.toThrow('网络');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}, 60000);
