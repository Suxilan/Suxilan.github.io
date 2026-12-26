import { promises as fs } from 'node:fs';
import { draftRemote } from './draft-remote.ts';
import { codeFile } from './draft-vault.ts';
import { syncDrafts } from './draft-sync.ts';

export async function cloudService(root: string) {
  const enabled =
    !process.env.CI &&
    process.env.STUDIO_CLOUD_DISABLED !== '1' &&
    (await draftRemote(root)
      .gitDir()
      .then((dir) => fs.access(codeFile(dir)))
      .then(
        () => true,
        () => false,
      ));
  let status = {
    enabled,
    label: '仅本机',
    detail: '在终端运行 npm run studio:connect 连接加密草稿。',
  };
  let timer: NodeJS.Timeout | undefined;
  let active: Promise<void> | undefined;
  async function run(running: boolean) {
    status = { enabled, label: '同步中…', detail: '正在核对云端版本。' };
    try {
      const result = await syncDrafts(root, { running });
      status = {
        enabled,
        label: result.pendingImages ? '文字已同步 · 图片仅本机' : '草稿已同步',
        detail:
          '上次同步 ' +
          new Date().toLocaleTimeString() +
          '，共 ' +
          result.count +
          ' 份，历史副本 ' +
          result.archived +
          ' 份。',
      };
    } catch (error) {
      status = {
        enabled,
        label: '同步未完成',
        detail:
          error instanceof Error && !(error instanceof SyntaxError) && !('code' in error)
            ? error.message
            : '本地保存可用，请关闭 Studio 后运行 npm run studio:sync 检查。',
      };
    } finally {
      if (timer) status = { enabled, label: '等待同步', detail: '最近的编辑还在等待同步。' };
    }
  }
  if (enabled) await run(false);
  async function flush() {
    if (!enabled) return status;
    clearTimeout(timer);
    timer = undefined;
    if (active) await active;
    if (!active)
      active = run(true).finally(() => {
        active = undefined;
      });
    await active;
    return status;
  }
  function queue() {
    if (!enabled) return;
    clearTimeout(timer);
    status = { enabled, label: '等待同步', detail: '已保存到本机，将自动同步。点击立即同步。' };
    timer = setTimeout(() => void flush(), 30000);
  }
  return { queue, flush, status: () => status };
}
