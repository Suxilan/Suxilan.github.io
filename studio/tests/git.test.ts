import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { createGitService } from '../server/git';

const roots: string[] = [];
const git = (root: string, ...args: string[]) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

describe('selected-path Git batches', () => {
  test('commits only approved Notes paths', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'suxilan-studio-git-'));
    roots.push(root);
    await fs.mkdir(path.join(root, 'src/content/docs/notes'), { recursive: true });
    await fs.writeFile(path.join(root, 'src/content/docs/notes/selected.md'), 'before\n');
    await fs.writeFile(path.join(root, 'unrelated.txt'), 'before\n');
    git(root, 'init');
    git(root, 'config', 'user.name', 'Studio Test');
    git(root, 'config', 'user.email', 'studio@example.invalid');
    git(root, 'add', '.');
    git(root, 'commit', '-m', 'fixture');
    await fs.writeFile(path.join(root, 'src/content/docs/notes/selected.md'), 'after\n');
    await fs.writeFile(path.join(root, 'unrelated.txt'), 'after\n');

    await createGitService(root).commit({
      paths: ['src/content/docs/notes/selected.md'],
      message: 'content(notes): selected fixture',
      batch: 'fixture',
      createBranch: false,
    });

    expect(git(root, 'show', '--pretty=', '--name-only', 'HEAD')).toBe(
      'src/content/docs/notes/selected.md',
    );
    expect(git(root, 'status', '--short')).toContain('unrelated.txt');
  }, 15_000);
});
