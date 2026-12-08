import { expect, test } from '@playwright/test';
import { promises as fs } from 'node:fs';
import path from 'node:path';
test('paste at cursor, local image previews, publication gate and persistent preview scroll', async ({
  page,
}) => {
  const slug = 'studio-assets-e2e-' + Date.now(),
    id = slug;
  await page.goto('/');
  const { token } = await (await page.request.get('/api/bootstrap')).json();
  const headers = { 'x-studio-token': token };
  const draft = await (
    await page.request.post('/api/notes', {
      headers,
      data: { slug, kind: 'technical-note' },
    })
  ).json();
  const body =
    'BEFORE\n\nAFTER\n\n' +
    Array.from(
      { length: 60 },
      (_, i) => `## Section ${i}\n\nParagraph ${i} with enough text to scroll.`,
    ).join('\n\n');
  const read = async () => await (await page.request.get(`/api/notes/${id}`, { headers })).json();
  try {
    await page.request.put(`/api/drafts/${id}`, {
      headers,
      data: { ...draft, metadata: { ...draft.metadata, title: slug }, body },
    });
    await page.reload();
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    const editor = page.locator('.cm-content');
    await editor.click();
    await page.keyboard.press('Control+Home');
    await page.keyboard.press('ArrowDown');
    await editor.evaluate((element) => {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 16;
      canvas.getContext('2d')!.fillRect(0, 0, 24, 16);
      const binary = atob(canvas.toDataURL('image/png').split(',')[1]);
      const file = new File([Uint8Array.from(binary, (c) => c.charCodeAt(0))], 'clipboard.png', {
        type: 'image/png',
      });
      const data = new DataTransfer();
      data.items.add(file);
      element.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
      );
    });
    await expect.poll(async () => (await read()).body).toContain('/__studio/asset/staging/');
    const saved = await read();
    expect(saved.body.indexOf('/__studio/asset/')).toBeLessThan(saved.body.indexOf('AFTER'));
    const live = page.frameLocator('iframe');
    await expect(live.locator('img')).toBeVisible();
    expect(await live.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(
      24,
    );
    await editor.click();
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await read()).body).not.toContain('/__studio/asset/');
    await page.keyboard.press('Control+Shift+z');
    await expect.poll(async () => (await read()).body).toContain('/__studio/asset/');
    await page.getByRole('button', { name: '准备发布', exact: true }).click();
    await expect(page.locator('[data-assets-panel]')).toHaveAttribute('open', '');
    await expect(page.getByText('请先完成图片入库；待处理图片不会写入公开项目。')).toBeVisible();
    await page.getByRole('button', { name: '检查待上传图片' }).click();
    await expect(page.getByRole('button', { name: '需先验证 PicList 预设' })).toBeDisabled();
    await page.getByText('资源与管理', { exact: true }).click();
    await page.getByLabel('同步滚动').uncheck();
    await live.locator('body').evaluate(() => window.scrollTo(0, 900));
    await editor.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('\n\nLive update');
    await expect(live.locator('#live-body')).toContainText('Live update');
    expect(await live.locator('body').evaluate(() => window.scrollY)).toBeGreaterThan(800);
    await page.keyboard.press('Control+Enter');
    const production = page.frameLocator('iframe[title="Production Reader preview"]');
    await expect(production.locator('img').first()).toBeVisible({ timeout: 30000 });
    // The iframe title changes before its compiled document finishes navigating.
    // Wait for that document and retry if Astro replaces the frame in between.
    await expect
      .poll(
        async () => {
          try {
            return await production.locator('body').evaluate(() => {
              if (document.readyState !== 'complete' || !document.querySelector('.note-reader'))
                return 0;
              window.scrollTo(0, 1000);
              return window.scrollY;
            });
          } catch {
            return 0;
          }
        },
        { timeout: 30000 },
      )
      .toBeGreaterThan(850);
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: '编译预览' }).click();
    await expect(page.getByRole('button', { name: '编译预览' })).toBeEnabled({
      timeout: 30000,
    });
    await expect
      .poll(() => production.locator('body').evaluate(() => window.scrollY))
      .toBeGreaterThan(850);
    await page.screenshot({ path: 'artifacts/studio-v15-writing.png' });
  } finally {
    await page.close();
    await fs
      .unlink(path.join(process.cwd(), '.studio', 'drafts', id + '.json'))
      .catch(() => undefined);
    const manifests = path.join(process.cwd(), '.studio', 'assets', 'manifests');
    for (const name of await fs.readdir(manifests)) {
      const file = path.join(manifests, name);
      const record = JSON.parse(await fs.readFile(file, 'utf8'));
      if (name.startsWith('batch-')) {
        if (record.id === id) await fs.unlink(file);
        continue;
      }
      if (record.plan?.id !== id) continue;
      for (const p of [record.staged, record.plan.local, file])
        await fs.unlink(p).catch(() => undefined);
    }
    await fs
      .rmdir(path.join(process.cwd(), '.studio', 'assets', 'staging', id))
      .catch(() => undefined);
  }
});
