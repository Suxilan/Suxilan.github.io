import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { createPublisher } from '../server/publish';
const roots: string[] = [];
const git = (root: string, ...args: string[]) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
afterEach(async () => {
  for (const root of roots.splice(0)) await fs.rm(root, { recursive: true, force: true });
});
async function fixture(verify = async () => {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-publish-'));
  roots.push(root);
  const remote = path.join(root, 'remote.git');
  const work = path.join(root, 'work');
  await fs.mkdir(work);
  git(root, 'init', '--bare', remote);
  git(work, 'init', '-b', 'main');
  git(work, 'config', 'user.name', 'Studio Test');
  git(work, 'config', 'user.email', 'studio@example.invalid');
  await fs.mkdir(path.join(work, 'src/content/articles'), { recursive: true });
  await fs.writeFile(path.join(work, 'base.txt'), 'base');
  git(work, 'add', '.');
  git(work, 'commit', '-m', 'base');
  git(work, 'push', remote, 'main');
  const file = path.join(work, 'src/content/articles/adaln.md');
  await fs.writeFile(file, 'article');
  const service = createPublisher(
    work,
    { remote, branch: 'main', site: 'https://example.invalid' },
    verify,
  );
  return { root, remote, work, file, service };
}
async function done(service: ReturnType<typeof createPublisher>, id: string) {
  for (let i = 0; i < 150; i++) {
    const j = service.get(id)!;
    if (j.error || j.stage === '已推送') return j;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error('Job timed out');
}
test('confirmed publication pushes only the planned article and preserves unrelated staged work', async () => {
  const { work, remote, service } = await fixture();
  await fs.writeFile(path.join(work, 'private.txt'), 'private');
  git(work, 'add', 'private.txt');
  const plan = await service.prepare('adaln', '.md', 'article');
  const job = await done(service, service.start(plan.planId).id);
  expect(job.error).toBeUndefined();
  expect(job.stage).toBe('已推送');
  expect(git(work, 'show', `${job.commit}:src/content/articles/adaln.md`)).toBe('article');
  expect(git(work, 'diff-tree', '--no-commit-id', '--name-only', '-r', job.commit!)).toBe(
    'src/content/articles/adaln.md',
  );
  expect(git(work, 'status', '--short')).toContain('A  private.txt');
  expect(git(work, 'rev-parse', 'HEAD')).toBe(git(remote, 'rev-parse', 'main'));
  await expect(service.prepare('adaln', '.md', 'article')).rejects.toThrow('一致');
}, 20000);
test('verification failure never changes remote', async () => {
  const { work, remote, service } = await fixture(async () => {
    throw new Error('build failed');
  });
  const before = git(remote, 'rev-parse', 'main');
  const plan = await service.prepare('adaln', '.md', 'article');
  const job = await done(service, service.start(plan.planId).id);
  expect(job.error).toContain('build failed');
  expect(git(remote, 'rev-parse', 'main')).toBe(before);
  expect(git(work, 'rev-parse', 'HEAD')).toBe(before);
}, 20000);
test('stale article content and moved remote block confirmed publication', async () => {
  const { work, file, remote, service } = await fixture();
  const before = git(remote, 'rev-parse', 'main');
  const plan = await service.prepare('adaln', '.md', 'article');
  await fs.writeFile(file, 'edited');
  expect((await done(service, service.start(plan.planId).id)).error).toContain('变化');
  expect(git(remote, 'rev-parse', 'main')).toBe(before);
  const next = await service.prepare('adaln', '.md', 'edited');
  git(work, 'commit', '--allow-empty', '-m', 'remote advanced');
  git(work, 'push', remote, 'main');
  expect((await done(service, service.start(next.planId).id)).error).toContain('新提交');
}, 20000);

test('unpublished runtime changes block article-only publication', async () => {
  const { work, service } = await fixture();
  await fs.mkdir(path.join(work, 'src/data'), { recursive: true });
  await fs.writeFile(path.join(work, 'src/data/taxonomy.ts'), 'new taxonomy');
  await expect(service.prepare('adaln', '.md', 'article')).rejects.toThrow('分类表尚未同步');
}, 20000);

test('publication result survives service restart', async () => {
  const { work, remote, service } = await fixture();
  const plan = await service.prepare('adaln', '.md', 'article');
  const job = await done(service, service.start(plan.planId).id);
  await expect
    .poll(async () => {
      const restored = createPublisher(work, {
        remote,
        branch: 'main',
        site: 'https://example.invalid',
      });
      return (await restored.getStatus(job.id))?.stage;
    })
    .toBe('已推送');
  const restored = createPublisher(work, {
    remote,
    branch: 'main',
    site: 'https://example.invalid',
  });
  expect((await restored.getStatus(job.id))?.commit).toBe(job.commit);
}, 20000);

test('confirmed publication includes only used new taxonomy terms', async () => {
  const { work, remote, service } = await fixture();
  const taxonomy = path.join(work, 'src/data/taxonomy.ts');
  await fs.mkdir(path.dirname(taxonomy), { recursive: true });
  const base =
    'export const taxonomy = {categories:[],series:[],tags:[]} satisfies Record<string, unknown>;\n';
  await fs.writeFile(taxonomy, base);
  git(work, 'add', 'src/data/taxonomy.ts');
  git(work, 'commit', '-m', 'taxonomy baseline');
  git(work, 'push', remote, 'main');
  await fs.writeFile(
    taxonomy,
    base.replace('series:[]', "series:[{label:'Used',slug:'used'},{label:'Other',slug:'other'}]"),
  );
  const plan = await service.prepare('adaln', '.md', 'article', undefined, { series: 'Used' });
  expect(plan.files).toHaveLength(2);
  expect(plan.additions).toEqual(['series: Used']);
  const job = await done(service, service.start(plan.planId).id);
  expect(job.error).toBeUndefined();
  const published = git(work, 'show', `${job.commit}:src/data/taxonomy.ts`);
  expect(published).toContain('Used');
  expect(published).not.toContain('Other');
  expect(await fs.readFile(taxonomy, 'utf8')).toContain('Other');
}, 20000);

test('retrying the same confirmed plan does not create another push', async () => {
  const { service, remote } = await fixture();
  const before = git(remote, 'rev-parse', 'main');
  const plan = await service.prepare('adaln', '.md', 'article');
  const first = service.start(plan.planId);
  const second = service.start(plan.planId);
  expect(second.id).toBe(first.id);
  await done(service, first.id);
  expect(git(remote, 'rev-list', '--count', `${before}..main`)).toBe('1');
  expect(service.start(plan.planId).id).toBe(first.id);
}, 20000);
