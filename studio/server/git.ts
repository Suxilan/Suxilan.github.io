import { spawn } from 'node:child_process';
import path from 'node:path';
import { projectRoot } from './paths.ts';

const runGitAt = (root: string, args: string[]) =>
  new Promise<string>((resolve, reject) => {
    const child = spawn('git', args, {
      cwd: root,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    let error = '';
    child.stdout.on('data', (chunk) => (output += String(chunk)));
    child.stderr.on('data', (chunk) => (error += String(chunk)));
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolve(output.trim()) : reject(new Error(error.trim() || `git exited ${code}`)),
    );
  });

const allowedPath = (root: string, value: string) => {
  const normalized = value.replaceAll('\\', '/').replace(/^\/+/, '');
  if (!normalized.startsWith('src/content/articles/') && normalized !== 'src/data/taxonomy.ts') {
    throw new Error(`Studio cannot stage ${value}.`);
  }
  const relative = path.relative(root, path.resolve(root, normalized));
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Invalid Git path.');
  return normalized;
};

export const createGitService = (root: string) => {
  const runGit = (args: string[]) => runGitAt(root, args);
  const select = (paths: string[]) => paths.map((value) => allowedPath(root, value));

  const status = async () => {
    const [branch, changes] = await Promise.all([
      runGit(['branch', '--show-current']),
      runGit(['status', '--short']),
    ]);
    return { branch, dirty: Boolean(changes), changes: changes ? changes.split(/\r?\n/) : [] };
  };

  const diff = async (paths: string[]) => {
    const selected = select(paths);
    if (!selected.length) return '';
    const unstaged = await runGit(['diff', '--', ...selected]);
    const untracked = await runGit(['status', '--short', '--', ...selected]);
    return [unstaged, untracked && `\n# STATUS\n${untracked}`].filter(Boolean).join('\n');
  };

  const commit = async ({
    paths,
    message,
    batch,
    createBranch,
  }: {
    paths: string[];
    message: string;
    batch: string;
    createBranch: boolean;
  }) => {
    const selected = select(paths);
    if (!selected.length) throw new Error('Select at least one Studio-owned file.');
    if (!/^content\(notes\):\s+\S/.test(message)) {
      throw new Error('Commit message must use content(notes): <summary>.');
    }
    if (createBranch) {
      const safeBatch = batch
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
      if (!safeBatch) throw new Error('A branch batch name is required.');
      const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
      await runGit(['switch', '-c', `studio/notes-${date}-${safeBatch}`]);
    }
    await runGit(['add', '--', ...selected]);
    const staged = await runGit(['diff', '--cached', '--name-only', '--', ...selected]);
    if (!staged) throw new Error('No selected changes are staged.');
    await runGit(['commit', '-m', message, '--', ...selected]);
    return { ...(await status()), commit: await runGit(['rev-parse', '--short', 'HEAD']) };
  };

  return { status, diff, commit };
};

const projectGit = createGitService(projectRoot);
export const gitStatus = projectGit.status;
export const gitDiff = projectGit.diff;
export const commitBatch = projectGit.commit;
