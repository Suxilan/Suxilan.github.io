import { testWorkspace } from '../server/paths';
import { expect, test } from '@playwright/test';
import { unlink } from 'node:fs/promises';
import path from 'node:path';

test('unified library finds journals; poem toolbar and essay previews match Reader', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('文章类型', { exact: true }).selectOption('photo-journal');
  await expect(page.locator('.note-list')).toContainText('关于旷野');
  await expect(page.locator('.note-list')).not.toContainText('CricaVPR');
  const { token } = await (await page.request.get('/api/bootstrap')).json();
  const headers = { 'x-studio-token': token };
  const slug = `studio-poem-${Date.now()}`;
  const draft = await (
    await page.request.post('/api/notes', { headers, data: { slug, kind: 'essay' } })
  ).json();
  await page.request.put(`/api/drafts/${slug}`, {
    headers,
    data: {
      ...draft,
      metadata: { ...draft.metadata, title: slug },
      body: '第一段。\n\n第二段。\n',
    },
  });
  try {
    await page.reload();
    await page.getByLabel('文章类型', { exact: true }).selectOption('essay');
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.getByRole('button', { name: '诗歌 / 散文诗', exact: true }).click();
    const live = page.frameLocator('iframe[title="Live Markdown preview"]');
    await expect(live.locator('.field-poem')).toBeVisible();
    await expect(live.locator('.note-reader')).toHaveAttribute('data-kind', 'essay');
    const poemStyle = await live.locator('.field-poem').evaluate((e) => ({
      border: getComputedStyle(e).borderLeftWidth,
      line: getComputedStyle(e).lineHeight,
    }));
    const paragraphStyle = await live
      .locator('.note-content > p')
      .first()
      .evaluate((e) => ({
        size: getComputedStyle(e).fontSize,
        margin: getComputedStyle(e).marginBottom,
      }));
    await page.getByRole('button', { name: '编译预览' }).click();
    await expect(page.getByRole('button', { name: '编译预览' })).toBeEnabled({ timeout: 30000 });
    const reader = page.frameLocator('iframe[title="Production Reader preview"]');
    await expect(reader.locator('.field-poem')).toBeVisible();
    expect(
      await reader.locator('.field-poem').evaluate((e) => ({
        border: getComputedStyle(e).borderLeftWidth,
        line: getComputedStyle(e).lineHeight,
      })),
    ).toEqual(poemStyle);
    expect(
      await reader
        .locator('.note-content > p')
        .first()
        .evaluate((e) => ({
          size: getComputedStyle(e).fontSize,
          margin: getComputedStyle(e).marginBottom,
        })),
    ).toEqual(paragraphStyle);
  } finally {
    await page.close();
    await unlink(path.resolve(testWorkspace, 'drafts', slug + '.json')).catch(() => undefined);
  }
});
