import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { promises as fs } from 'node:fs';
import { codeFile, recall } from './server/draft-vault.ts';
import { draftRemote } from './server/draft-remote.ts';
import { syncDrafts } from './server/draft-sync.ts';
import { projectRoot } from './server/paths.ts';

function terminal() {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new Error('请直接在本机交互式终端中操作。');
}
async function prompt() {
  terminal();
  const reader = createInterface({
    input: process.stdin,
    terminal: true,
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
    }),
  });
  try {
    process.stdout.write('请粘贴 Studio 恢复口令并回车（输入隐藏） ');
    return (await reader.question('')).trim();
  } finally {
    reader.close();
    process.stdout.write('\n');
  }
}
async function main() {
  const action = process.argv[2];
  const dir = await draftRemote(projectRoot).gitDir();
  const connected = await fs.access(codeFile(dir)).then(
    () => true,
    () => false,
  );
  if (action === 'key') {
    terminal();
    console.log('仅供本人备份，请勿截屏、录屏或发送到聊天。关闭此窗口后请清除终端历史。');
    console.log(await recall(dir));
    return;
  }
  if (action !== 'init' && action !== 'connect' && action !== 'sync')
    throw new Error('未知同步命令。');
  if (!connected && action === 'sync') throw new Error('请先执行 npm run studio:connect。');
  if (connected && action === 'init') console.log('已有本机口令，正在使用原口令重试。');
  const mode = connected && action !== 'init' ? 'sync' : action;
  const result = await syncDrafts(projectRoot, { mode, prompt });
  console.log(
    '已加密同步 ' +
      result.count +
      ' 份记录，本机更新 ' +
      result.restored +
      ' 份，另存旧版 ' +
      result.archived +
      ' 份。',
  );
  if (result.pendingImages)
    console.log('草稿引用了本地图片，请在原设备完成图片管理。图片本身没有同步。');
  if (mode === 'init')
    console.log('请立即在本人终端运行 npm run studio:key，将恢复口令存入密码管理器。');
}
main().catch((error) => {
  console.error(
    error instanceof Error && !('code' in error) && !(error instanceof SyntaxError)
      ? error.message
      : '无法完成操作，请检查本机文件与口令。',
  );
  process.exitCode = 1;
});
