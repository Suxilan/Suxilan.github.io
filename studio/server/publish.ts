import { publicationTaxonomy } from './publication-taxonomy.ts';
import { atomicWrite } from './atomic-write.ts';
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export const publicationTarget = {
  remote: 'https://github.com/Suxilan/Suxilan.github.io.git',
  branch: 'main',
  site: 'https://suxilan.github.io',
};
export function createPublisher(
  root: string,
  target = publicationTarget,
  verify?: () => Promise<void>,
) {
  const run = (
    command: string,
    args: string[],
    options: { input?: string; env?: NodeJS.ProcessEnv } = {},
  ) =>
    new Promise<string>((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: root,
        windowsHide: true,
        env: { ...process.env, ...options.env },
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      let out = '',
        err = '';
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('操作超时，请检查网络后重试。'));
      }, 600_000);
      child.stdout.on('data', (c) => {
        out += String(c);
      });
      child.stderr.on('data', (c) => {
        err = (err + String(c)).slice(-6000);
      });
      child.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        code === 0
          ? resolve(out.trim())
          : reject(new Error(err || out.slice(-6000) || '命令执行失败'));
      });
      child.stdin.end(options.input);
    });
  const git = (args: string[], options?: Parameters<typeof run>[2]) =>
    run(
      'git',
      [
        ...(process.env.STUDIO_GIT_PROXY
          ? ['-c', `http.proxy=${process.env.STUDIO_GIT_PROXY}`]
          : []),
        ...args,
      ],
      options,
    );
  const plans = new Map<
    string,
    {
      id: string;
      file: string;
      content: string;
      digest: string;
      base: string;
      files: { path: string; before: string; after: string; digest: string }[];
    }
  >();
  const planJobs = new Map<string, string>();
  const guards = new Map<string, () => Promise<void>>();
  const jobs = new Map<
    string,
    {
      id: string;
      stage: string;
      commit?: string;
      error?: string;
      articleUrl: string;
      actionsUrl: string;
    }
  >();
  type Job = NonNullable<ReturnType<typeof jobs.get>>;
  const jobFile = (id: string) => {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('无效发布记录');
    return path.join(root, '.studio', 'publications', id + '.json');
  };
  const persist = async (job: Job) => {
    await fs.mkdir(path.dirname(jobFile(job.id)), { recursive: true });
    await atomicWrite(jobFile(job.id), JSON.stringify(job));
  };
  const checkDependencies = async (base: string) => {
    const changed = await git([
      'diff',
      '--name-only',
      base,
      '--',
      'src',
      ':!src/content/articles',
      ':!src/data/taxonomy.ts',
      'astro.config.mjs',
      'package.json',
      'package-lock.json',
      'scripts',
      '.github',
    ]);
    const untracked = await git([
      'ls-files',
      '--others',
      '--exclude-standard',
      '--',
      'src',
      ':!src/content/articles',
      ':!src/data/taxonomy.ts',
      'scripts',
      '.github',
    ]);
    const files = [changed, untracked].filter(Boolean).join('\n');
    if (files)
      throw new Error('站点代码或分类表尚未同步，请先完成项目同步，再单独发布文章：\n' + files);
  };
  let busy = false;
  const prepare = async (
    id: string,
    extension: '.md' | '.mdx',
    content: string,
    guard?: () => Promise<void>,
    terms: { category?: string; series?: string; tags?: string[] } = {},
  ) => {
    if (!['.md', '.mdx'].includes(extension)) throw new Error('无效文章格式');
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(id)) throw new Error('无效文章标识');
    await git(['fetch', target.remote, target.branch]);
    const base = await git(['rev-parse', 'FETCH_HEAD']);
    if ((await git(['rev-parse', 'HEAD'])) !== base)
      throw new Error('本地代码与线上主分支不同，请先同步项目后再发布。');
    await checkDependencies(base);
    const file = `src/content/articles/${id}${extension}`;
    let before = '';
    try {
      before = await git(['show', `${base}:${file}`]);
    } catch {}
    const files = [{ path: file, before, after: content, digest: hash(content) }];
    let taxonomyBefore = '';
    try {
      taxonomyBefore = await git(['show', `${base}:src/data/taxonomy.ts`]);
    } catch {}
    let taxonomyLocal = '';
    try {
      taxonomyLocal = await fs.readFile(path.join(root, 'src/data/taxonomy.ts'), 'utf8');
    } catch {}
    let additions: string[] = [];
    if (taxonomyLocal !== taxonomyBefore) {
      if (!taxonomyBefore || !taxonomyLocal) throw new Error('分类表尚未同步，请先同步词表结构。');
      const result = await publicationTaxonomy(taxonomyBefore, taxonomyLocal, terms);
      additions = result.additions;
      if (additions.length)
        files.push({
          path: 'src/data/taxonomy.ts',
          before: taxonomyBefore,
          after: result.content,
          digest: hash(taxonomyLocal),
        });
    }
    if (before.trim() === content.trim() && files.length === 1)
      throw new Error('这篇文章与线上版本一致，无需重复发布。');
    const planId = randomUUID();
    plans.set(planId, { id, file, content, digest: hash(content), base, files });
    if (guard) guards.set(planId, guard);
    return {
      planId,
      file,
      before,
      after: content,
      branch: target.branch,
      repository: target.remote,
      articleUrl: `${target.site}/notes/${id}/`,
      files: files.map(({ path, before, after }) => ({ path, before, after })),
      additions,
    };
  };
  const monitor = async (job: {
    id: string;
    stage: string;
    commit?: string;
    error?: string;
    articleUrl: string;
    actionsUrl: string;
  }) => {
    for (let attempt = 0; attempt < 180; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 10000));
      try {
        const response = await fetch(
          `https://api.github.com/repos/Suxilan/Suxilan.github.io/actions/workflows/deploy.yml/runs?head_sha=${job.commit}&per_page=5`,
          { signal: AbortSignal.timeout(8000), headers: { Accept: 'application/vnd.github+json' } },
        );
        if (!response.ok) continue;
        const data = (await response.json()) as {
          workflow_runs: { status: string; conclusion: string | null; html_url: string }[];
        };
        const latest = data.workflow_runs[0];
        if (!latest) continue;
        job.actionsUrl = latest.html_url;
        if (latest.status !== 'completed') {
          job.stage = 'GitHub 正在构建与部署';
          await persist(job);
          continue;
        }
        if (latest.conclusion !== 'success') {
          job.stage = '部署未成功';
          job.error = '请打开部署详情查看失败原因；文章提交已保留。';
          await persist(job);
          return;
        }
        const live = await fetch(job.articleUrl, {
          signal: AbortSignal.timeout(8000),
          cache: 'no-store',
        });
        job.stage = live.ok ? '已上线' : '部署成功，文章访问待确认';
        await persist(job);
        return;
      } catch {
        /* Keep the Actions link available when status polling is offline. */
      }
    }
    job.stage = '已推送，部署状态暂未确认';
    await persist(job);
  };
  const start = (planId: string) => {
    const existing = planJobs.get(planId);
    if (existing) return jobs.get(existing)!;
    if (busy) throw new Error('已有发布正在处理，请等待完成。');
    const plan = plans.get(planId);
    if (!plan) throw new Error('发布清单已失效，请重新检查。');
    plans.delete(planId);
    const guard = guards.get(planId);
    guards.delete(planId);
    busy = true;
    const jobId = randomUUID();
    const job: {
      id: string;
      stage: string;
      commit?: string;
      error?: string;
      articleUrl: string;
      actionsUrl: string;
    } = {
      id: jobId,
      stage: '正在检查并构建',
      articleUrl: `${target.site}/notes/${plan.id}/`,
      actionsUrl: 'https://github.com/Suxilan/Suxilan.github.io/actions',
    };
    jobs.set(jobId, job);
    planJobs.set(planId, jobId);
    void (async () => {
      const index = path.join(root, '.studio', `publish-index-${jobId}`);
      try {
        await persist(job);
        await checkDependencies(plan.base);
        await guard?.();
        if (
          (
            await Promise.all(
              plan.files.map(
                async (f) => hash(await fs.readFile(path.join(root, f.path), 'utf8')) === f.digest,
              ),
            )
          ).some((ok) => !ok)
        )
          throw new Error('文章在确认后发生变化，请重新检查发布。');
        if (verify) await verify();
        else if (process.platform === 'win32')
          await run('cmd.exe', ['/d', '/s', '/c', 'npm run verify'], { env: { STUDIO_MODE: '0' } });
        else await run('npm', ['run', 'verify'], { env: { STUDIO_MODE: '0' } });
        if (
          (
            await Promise.all(
              plan.files.map(
                async (f) => hash(await fs.readFile(path.join(root, f.path), 'utf8')) === f.digest,
              ),
            )
          ).some((ok) => !ok)
        )
          throw new Error('检查期间文章发生变化，请重新发布。');
        await guard?.();
        await checkDependencies(plan.base);
        job.stage = '正在提交并推送';
        await git(['fetch', target.remote, target.branch]);
        if ((await git(['rev-parse', 'FETCH_HEAD'])) !== plan.base)
          throw new Error('线上已有新提交，请同步后重新发布。');
        await fs.mkdir(path.dirname(index), { recursive: true });
        const env = { GIT_INDEX_FILE: index };
        await git(['read-tree', plan.base], { env });
        const blobs = [];
        for (const file of plan.files) {
          const blob = await git(['hash-object', '-w', '--stdin'], { input: file.after });
          blobs.push({ path: file.path, blob });
          await git(['update-index', '--add', '--cacheinfo', `100644,${blob},${file.path}`], {
            env,
          });
        }
        const tree = await git(['write-tree'], { env });
        job.commit = await git(['commit-tree', tree, '-p', plan.base], {
          input: `content(notes): publish ${plan.id}\n`,
        });
        await persist(job);
        await git(['push', target.remote, `${job.commit}:refs/heads/${target.branch}`]);
        if ((await git(['rev-parse', 'HEAD'])) === plan.base) {
          await git(['update-ref', 'HEAD', job.commit, plan.base]);
          for (const file of blobs)
            await git(['update-index', '--add', '--cacheinfo', `100644,${file.blob},${file.path}`]);
        }
        job.stage = '已推送，等待 GitHub 部署';
        await persist(job);
        if (target.remote === publicationTarget.remote) void monitor(job);
        else job.stage = '已推送';
      } catch (e) {
        job.error = e instanceof Error ? e.message : String(e);
        job.stage = job.commit ? '推送未确认，请检查远端' : '发布未完成';
      } finally {
        busy = false;
        await persist(job).catch(() => undefined);
        await fs.rm(index, { force: true });
      }
    })();
    return job;
  };
  const getStatus = async (id: string) => {
    const active = jobs.get(id);
    if (active) return active;
    let saved: Job;
    try {
      saved = JSON.parse(await fs.readFile(jobFile(id), 'utf8'));
    } catch {
      return undefined;
    }
    if (saved.id !== id) return undefined;
    if (
      !saved.error &&
      !['已上线', '已推送', '部署成功，文章访问待确认', '已推送，部署状态暂未确认'].includes(
        saved.stage,
      )
    ) {
      saved.stage = '服务重启，发布状态需核对';
      saved.error = '发布服务已重启。请先查看部署详情确认远端结果；不会自动重复推送。';
    }
    jobs.set(id, saved);
    return saved;
  };
  return { prepare, start, get: (id: string) => jobs.get(id), getStatus };
}
