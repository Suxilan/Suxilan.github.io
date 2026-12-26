import { testWorkspace } from '../server/paths';
import { expect, test } from '@playwright/test';
import { promises as fs } from 'node:fs';
import path from 'node:path';
test('paste at cursor, local image previews, publication gate and persistent preview scroll', async ({
  page,
}) => {
  const slug = 'studio-assets-e2e-' + Date.now(),
    id = slug;
  await page.route('**/api/assets/connection', (route) =>
    route.fulfill({ json: { available: true, uploadReady: false, verifiedPresets: [] } }),
  );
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
    await page.getByRole('button', { name: '文章管理', exact: true }).click();
    await page.getByRole('button', { name: '写入本地正式稿', exact: true }).click();
    await expect(page.locator('[data-assets-panel]')).toHaveAttribute('open', '');
    const thumbnail = page.locator('[data-assets-panel] .image-entry img').first();
    await expect(thumbnail).toHaveAttribute('src', /\?thumbnail=1$/);
    const small = await page.request.get((await thumbnail.getAttribute('src'))!);
    expect(small.headers()['content-type']).toContain('image/webp');
    await expect(page.getByText('请先完成图片入库；待处理图片不会写入公开项目。')).toBeVisible();
    await page.getByRole('button', { name: '检查待上传图片' }).click();
    await expect(page.getByRole('button', { name: '需先验证 PicList 预设' })).toBeDisabled();
    await page.getByRole('dialog').getByRole('button', { name: '关闭', exact: true }).click();
    await page.getByRole('button', { name: '编辑与预览', exact: true }).click();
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
      .unlink(path.join(process.cwd(), testWorkspace, 'drafts', id + '.json'))
      .catch(() => undefined);
    const manifests = path.join(process.cwd(), testWorkspace, 'assets', 'manifests');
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
      .rmdir(path.join(process.cwd(), testWorkspace, 'assets', 'staging', id))
      .catch(() => undefined);
  }
});

test('publication checks an external figure first and resumes only at review after explicit upload', async ({
  page,
}) => {
  const slug = 'image-flow-' + Date.now();
  await page.goto('/');
  const { token } = await (await page.request.get('/api/bootstrap')).json();
  const headers = { 'x-studio-token': token };
  const draft = await (
    await page.request.post('/api/notes', { headers, data: { slug, kind: 'essay' } })
  ).json();
  const url = 'https://example.invalid/image.jpg';
  const uploaded =
    'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/imagebed/figures/2026/test.jpg';
  const current = {
    ...draft,
    metadata: { ...draft.metadata, title: slug },
    body: '![图](<' + url + '> "示意图 || caption=保留")',
  };
  let uploads = 0,
    reviews = 0;
  try {
    await page.request.put('/api/drafts/' + slug, { headers, data: current });
    await page.route('**/api/assets/connection', (route) =>
      route.fulfill({ json: { available: true, uploadReady: true } }),
    );
    await page.route('**/api/assets/prepare-batch', (route) => {
      expect(route.request().postDataJSON().external).toEqual([url]);
      return route.fulfill({
        json: {
          batchId: 'batch',
          items: [
            {
              key: 'first',
              url,
              urls: [url],
              metadata: { width: 800, height: 500, bytes: 130000 },
              remotePath: 'imagebed/figures/2026/test.jpg',
            },
          ],
          failures: [],
        },
      });
    });
    await page.route('**/api/assets/upload-batch', (route) => {
      expect(route.request().postDataJSON()).toEqual({ batchId: 'batch', confirm: true });
      uploads++;
      return route.fulfill({
        json: {
          draft: { ...current, body: current.body.replace(url, uploaded) },
          results: [{ key: 'first', success: true }],
        },
      });
    });
    await page.route('**/api/publish/prepare', (route) => {
      reviews++;
      return route.fulfill({
        json: {
          planId: 'review',
          file: 'article.md',
          before: '',
          after: 'text',
          branch: 'main',
          repository: 'example',
          articleUrl: '/notes/' + slug + '/',
        },
      });
    });
    await page.reload();
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    await page.getByRole('button', { name: '发布上线' }).click();
    const manager = page.getByRole('dialog', { name: '图片管理' });
    await expect(manager).toContainText('外链 1');
    await manager.getByText('检查待上传图片').click();
    await expect(manager).toContainText('imagebed/figures/2026/test.jpg');
    expect(uploads).toBe(0);
    await manager.getByText('确认上传 1 张并替换链接').click();
    await expect(manager).toContainText('已入图床 1');
    expect(uploads).toBe(1);
    expect(reviews).toBe(0);
    await manager.getByText('继续发布审阅').click();
    await expect(page.getByRole('dialog', { name: '文章发布' })).toContainText('确认发布这篇文章');
    expect(reviews).toBe(1);
    const saved = await (await page.request.get('/api/notes/' + slug, { headers })).json();
    expect(saved.body).toBe(current.body.replace(url, uploaded));
  } finally {
    await page.close();
    await fs
      .unlink(path.join(process.cwd(), testWorkspace, 'drafts', slug + '.json'))
      .catch(() => undefined);
  }
});
