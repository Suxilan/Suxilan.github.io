import { setTimeout as delay } from 'node:timers/promises';

// The glob loader can miss a newly created file during cold startup.
// A 200 from a fallback page is not acknowledgement of this specific draft.
export async function waitForPreview(port: number, revision: string) {
  const url =
    'http://127.0.0.1:' + port + '/__studio/preview?slot=' + revision + '&expected=' + revision;
  const start = Date.now();
  const deadline = start + 15000;
  let reason = '预览服务未响应';
  let refreshed = false;
  let refresh = false;
  let attempts = 0;
  while (Date.now() < deadline) {
    attempts++;
    try {
      const headers: HeadersInit | undefined = refresh ? { 'x-studio-refresh': '1' } : undefined;
      refreshed ||= refresh;
      refresh = false;
      const response: Response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(Math.max(1, Math.min(5000, deadline - Date.now()))),
      });
      if (response.ok) {
        const html = await response.text();
        if (html.includes('data-preview-revision="' + revision + '"'))
          return { ready: true, diagnostic: '' };
        reason = '阅读器返回了其他版本';
      } else {
        await response.body?.cancel();
        reason =
          response.status === 404 ? 'Astro 尚未读取草稿' : '阅读器返回 HTTP ' + response.status;
        refresh = response.status === 404 && !refreshed && attempts >= 2;
      }
    } catch {
      reason = '预览服务连接中断或超时';
    }
    await delay(Math.min(80 * attempts, 450));
  }
  return {
    ready: false,
    diagnostic:
      reason +
      '（版本 ' +
      revision +
      '，已尝试 ' +
      attempts +
      ' 次）。请重新编译，若仍失败请检查 Studio 终端。',
  };
}
