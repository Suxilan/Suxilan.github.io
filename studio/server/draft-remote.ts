import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import {
  codeFile,
  newCode,
  openSnapshot,
  recall,
  remember,
  seal,
  type Snapshot,
} from './draft-vault.ts';
import { publicationTarget } from './publish.ts';

const ref = 'refs/heads/studio-drafts';
const tip = 'refs/studio/draft-tip';
const file = 'studio.bin';
const sha = /^[0-9a-f]{40,64}$/;
export function draftRemote(root: string, remote = publicationTarget.remote) {
  const git = (args: string[], input?: Buffer | string, interactive = false) =>
    new Promise<Buffer>((resolve, reject) => {
      const child = execFile(
        'git',
        args,
        {
          cwd: root,
          windowsHide: true,
          timeout: 45000,
          encoding: 'buffer',
          maxBuffer: 26 * 1024 * 1024,
          env: {
            ...process.env,
            ...(!interactive ? { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } : {}),
            ...(process.env.STUDIO_GIT_PROXY ? { HTTPS_PROXY: process.env.STUDIO_GIT_PROXY } : {}),
            GIT_AUTHOR_NAME: 'Studio',
            GIT_AUTHOR_EMAIL: 'studio@localhost',
            GIT_COMMITTER_NAME: 'Studio',
            GIT_COMMITTER_EMAIL: 'studio@localhost',
          },
        },
        (error, out) => {
          if (error) reject(new Error('草稿同步没有完成，请检查网络、Git 登录和分支更新后重试。'));
          else resolve(out);
        },
      );
      child.stdin?.on('error', () => {});
      child.stdin?.end(input);
    });
  const text = async (...args: string[]) => (await git(args)).toString().trim();
  const gitDir = () => text('rev-parse', '--absolute-git-dir');
  async function load(mode: 'init' | 'connect' | 'sync', prompt?: () => Promise<string>) {
    const dir = await gitDir();
    const head = (await text('ls-remote', '--refs', remote, ref)).split('\t')[0];
    if (!head && mode !== 'init') throw new Error('未找到云端草稿分支，已停止同步。');
    if (head && !sha.test(head)) throw new Error('云端分支格式异常。');
    if (head && mode === 'init')
      throw new Error('已有加密草稿，请用 npm run studio:connect 恢复。');
    const known = await fs.access(codeFile(dir)).then(
      () => true,
      () => false,
    );
    const code =
      mode === 'init' && !known
        ? newCode()
        : mode === 'connect'
          ? await prompt!()
          : await recall(dir);
    let records: Snapshot = new Map();
    if (head) {
      if ((await text('for-each-ref', '--format=%(objectname)', tip)) !== head)
        await git([
          'fetch',
          '--quiet',
          '--no-tags',
          '--no-write-fetch-head',
          remote,
          ref + ':' + tip,
        ]);
      if (!/^100644 blob [a-f0-9]+\tstudio\.bin$/.test(await text('ls-tree', head)))
        throw new Error('云端草稿分支包含意外文件，已停止同步。');
      records = openSnapshot(await git(['cat-file', 'blob', head + ':' + file]), code);
      if (mode === 'connect')
        await git(['push', '--dry-run', '--quiet', remote, head + ':' + ref], undefined, true);
    }
    if (mode !== 'sync' && !known) await remember(dir, code);
    return {
      head,
      records,
      async push(next: Snapshot) {
        const blob = (await git(['hash-object', '-w', '--stdin'], seal(next, code)))
          .toString()
          .trim();
        const tree = (await git(['mktree'], '100644 blob ' + blob + '\t' + file + '\n'))
          .toString()
          .trim();
        const commit = await text(
          'commit-tree',
          tree,
          ...(head ? ['-p', head] : []),
          '-m',
          'Sync encrypted Studio drafts',
        );
        // No checkout, shared index, force push, or file name derived from a draft.
        await git(['push', '--quiet', remote, commit + ':' + ref], undefined, mode !== 'sync');
        await git(['update-ref', tip, commit]);
        return commit;
      },
    };
  }
  async function articles() {
    const files = new Map(
      (await text('ls-tree', '-r', '--name-only', 'HEAD', '--', 'src/content/articles'))
        .split('\n')
        .filter(Boolean)
        .map((file) => [file.replace(/^src\/content\/articles\/|\.mdx?$/g, ''), file]),
    );
    return async (id: string) => {
      const file = files.get(id);
      return file ? (await git(['show', 'HEAD:' + file])).toString('utf8') : null;
    };
  }
  return {
    gitDir,
    load,
    articles,
    async checkHistory(previous: string, current: string) {
      if (!sha.test(previous) || !sha.test(current)) throw new Error('草稿同步记录异常。');
      await git(['merge-base', '--is-ancestor', previous, current]);
    },
  };
}
