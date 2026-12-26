import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const mode = process.argv[2];
const env = {
  ...process.env,
  ...(mode === 'local' ? { STUDIO_CLOUD_DISABLED: '1' } : {}),
  NODE_USE_ENV_PROXY: '1',
  NO_PROXY: [process.env.NO_PROXY, '127.0.0.1', 'localhost'].filter(Boolean).join(','),
};
function run(...args) {
  execFileSync(process.execPath, args, { stdio: 'inherit', env, windowsHide: true });
}
const npm = (...args) => run(process.env.npm_execpath, ...args);
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', env, windowsHide: true }).trim();
function update() {
  const branch = git('branch', '--show-current');
  if (branch !== 'main' && git('rev-parse', '--abbrev-ref', '@{upstream}') !== 'origin/main')
    throw new Error('当前分支未跟踪主站 main，请先检查分支。');
  if (
    !/^(?:git@github\.com:|https:\/\/github\.com\/)Suxilan\/Suxilan\.github\.io(?:\.git)?$/i.test(
      git('remote', 'get-url', 'origin'),
    )
  )
    throw new Error('origin 与主站地址不匹配。');
  git(
    'fetch',
    '--no-tags',
    'https://github.com/Suxilan/Suxilan.github.io.git',
    'refs/heads/main:refs/remotes/origin/main',
  );
  if (git('rev-parse', 'HEAD') === git('rev-parse', 'origin/main')) return;
  if (git('status', '--porcelain'))
    throw new Error('有尚未提交的项目改动，请先核对。自动保存的草稿可保留在 .studio 内。');
  git('merge-base', '--is-ancestor', 'HEAD', 'origin/main');
  git('merge', '--ff-only', 'origin/main');
  // Restart with the launcher and package scripts from the version just fetched.
  npm('run', 'studio:resume', '--', '--updated');
  process.exit(0);
}
try {
  if (mode === 'resume' && !process.argv.includes('--updated')) update();
  const stamp = '.cache/studio-setup';
  const version = createHash('sha256')
    .update(readFileSync('package-lock.json'))
    .update([process.platform, process.arch, process.versions.modules].join('-'))
    .digest('hex');
  if (
    mode === 'setup' ||
    !existsSync('node_modules/astro/bin/astro.mjs') ||
    !existsSync(stamp) ||
    readFileSync(stamp, 'utf8') !== version
  ) {
    npm('ci');
    run('node_modules/@playwright/test/cli.js', 'install', 'chromium');
    mkdirSync('.cache', { recursive: true });
    writeFileSync(stamp, version);
  }
  // A gallery network failure should not invalidate an already successful npm ci.
  if (mode === 'setup' || !existsSync('.cache/gallery-lqip.json'))
    run('scripts/assets/prepare-gallery-delivery.mjs', '--if-needed');
  if (mode === 'setup') run('scripts/assets/prepare-note-covers.mjs');
  if (
    mode === 'resume' &&
    !existsSync(path.join(git('rev-parse', '--absolute-git-dir'), 'studio-recovery'))
  )
    npm('run', 'studio:connect');
  if (mode !== 'setup') npm('run', 'studio');
} catch (error) {
  console.error(
    error.status === undefined
      ? error.message
      : '启动未完成，请检查上方提示和 studio/README.md。已有依赖时可用 npm run studio 继续本地写作。',
  );
  process.exitCode = 1;
}
