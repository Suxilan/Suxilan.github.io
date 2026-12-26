import { testWorkspace } from '../server/paths';
import { expect, test } from '@playwright/test';
import { access, unlink } from 'node:fs/promises';
import path from 'node:path';

test('source remains exact, toolbar edits persist and only compilation updates Reader', async ({
  page,
}) => {
  const slug = `studio-e2e-${Date.now()}`;
  const id = slug;
  // Exercise viewer controls without clicking during PhotoSwipe's opening transition.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://example.com/test.png', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300"><rect width="800" height="300" fill="#668877"/></svg>',
    }),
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
    '## 测试标题\n\n正文 **加粗** 与 $x^2$。\n\n<mark>重要观察</mark>\n\n{{< notice note >}}\n\n注意 **细节**。\n\n{{< /notice >}}\n\n$$\na+b=c\n$$\n\n```python\nprint("hello")\n```\n';
  const read = async () =>
    (await (await page.request.get(`/api/notes/${id}`, { headers })).json()).body;
  try {
    expect(
      (
        await page.request.put(`/api/drafts/${id}`, {
          headers,
          data: { ...draft, body, metadata: { ...draft.metadata, title: slug } },
        })
      ).ok(),
    ).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    await expect(page.locator('.cm-content')).toBeVisible();
    await expect(page.frameLocator('iframe').locator('.katex').first()).toBeVisible();
    await page.getByRole('button', { name: 'Production Reader', exact: true }).click();
    await expect(page.getByText('编译后显示生产阅读器。')).toBeVisible();
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.insertText('新增文字');
    await expect.poll(read).toBe(body + '\n\n新增文字');
    await page.keyboard.press('Control+Enter');
    await expect(page.getByRole('button', { name: '编译预览' })).toBeEnabled({
      timeout: 30000,
    });
    const reader = page.frameLocator('iframe');
    await expect(reader.locator('.field-notice')).toContainText('细节');
    await expect(reader.locator('mark')).toHaveText('重要观察');
    await expect(reader.locator('.katex').first()).toBeVisible();
    const revision = await page.locator('iframe').getAttribute('src');
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('\n\n后续修改');
    await expect.poll(read).toContain('后续修改');
    await expect(page.getByText('预览待更新')).toBeVisible();
    expect(await page.locator('iframe').getAttribute('src')).toBe(revision);
    await page.getByRole('button', { name: '预览', exact: true }).click();
    await page.getByRole('button', { name: '源码', exact: true }).click();
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+z');
    await expect.poll(read).not.toContain('后续修改');
    await page.getByRole('button', { name: '加粗 (Ctrl+B)', exact: true }).click();
    await expect.poll(read).toContain('**重点文字**');
    await page.getByRole('button', { name: '图片 URL', exact: true }).click();
    await page
      .getByRole('textbox', { name: '图片 URL', exact: true })
      .fill('https://example.com/test.png');
    await page.getByLabel('图片说明（alt）').fill('测试图片');
    await page.getByRole('button', { name: '插入', exact: true }).click();
    await expect.poll(read).toContain('![测试图片](<https://example.com/test.png>)');
    await page.getByRole('button', { name: '编辑与预览', exact: true }).click();
    await page.getByRole('button', { name: '编译预览' }).click();
    await expect(page.getByRole('button', { name: '编译预览' })).toBeEnabled({
      timeout: 30000,
    });
    const insertedImage = reader.locator('.note-content img[alt="测试图片"]');
    await insertedImage.scrollIntoViewIfNeeded();
    await expect
      .poll(() => insertedImage.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(800);
    await reader.getByRole('link', { name: '放大查看：测试图片' }).click();
    await expect(reader.locator('.pswp')).toBeVisible();
    await reader.getByRole('button', { name: '关闭图片' }).click();
    await expect(reader.locator('.pswp')).toHaveCount(0);
    const saved = await read();
    expect(saved.startsWith(body)).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    expect(await read()).toBe(saved);
    await expect(page.locator('iframe[title="Live Markdown preview"]')).toBeVisible();
  } finally {
    await page.close();
    await unlink(
      path.resolve(import.meta.dirname, '../..', testWorkspace, 'drafts', `${slug}.json`),
    ).catch(() => undefined);
  }
});

test('real article preview matches public Reader content and formulas', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /rope · 项目正式稿/ }).click();
  await page.getByRole('button', { name: '编译预览' }).click();
  await expect(page.getByRole('button', { name: '编译预览' })).toBeEnabled({
    timeout: 30000,
  });
  const reader = page.frameLocator('iframe');
  await expect(reader.locator('article h1')).toContainText('旋转位置编码');
  await expect(reader.locator('.katex').first()).toBeVisible();
  await access(path.resolve(testWorkspace, 'drafts', 'rope.json'));
  const publicPage = await page.context().newPage();
  await publicPage.goto('http://127.0.0.1:4421/notes/rope/');
  expect(await reader.locator('.note-content').textContent()).toBe(
    await publicPage.locator('.note-content').textContent(),
  );
  expect(await reader.locator('.katex').count()).toBe(await publicPage.locator('.katex').count());
  await publicPage.close();
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(reader.locator('html')).toHaveAttribute('data-mode', 'dark');
  for (const [viewport, width] of [
    ['mobile', '390px'],
    ['tablet', '768px'],
    ['desktop', '1440px'],
  ]) {
    await page.getByRole('button', { name: viewport, exact: true }).click();
    await expect(page.locator('iframe')).toHaveCSS('width', width);
  }
  await page.getByRole('button', { name: '信息与资源', exact: true }).click();
  await expect(page.getByText('外部资源')).toBeVisible();
});
