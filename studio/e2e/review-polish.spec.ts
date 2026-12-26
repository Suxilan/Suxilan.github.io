import { testWorkspace } from '../server/paths';
import { expect, test } from '@playwright/test';
import { unlink } from 'node:fs/promises';
import path from 'node:path';

test('read-only browsing stays clean; live mode, overflow and sync controls work', async ({
  page,
}) => {
  await page.goto('/');
  const { token } = await (await page.request.get('/api/bootstrap')).json();
  const headers = { 'x-studio-token': token };
  const slug = `studio-review-${Date.now()}`;
  const id = slug;
  const draft = await (
    await page.request.post('/api/notes', {
      headers,
      data: { slug, kind: 'technical-note' },
    })
  ).json();
  await page.request.put(`/api/drafts/${id}`, {
    headers,
    data: {
      ...draft,
      metadata: { ...draft.metadata, title: slug },
      body: `## **清晰标题** 与 \`rotate_half\`\n\n$$\n${Array(60).fill('x_i').join('+')}\n$$\n\n\`\`\`python\n${'value = '.repeat(80)}\n\`\`\`\n`,
    },
  });
  try {
    const saves: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'PUT' && r.url().includes('/api/drafts/')) saves.push(r.url());
    });
    await page.reload();
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    const live = page.frameLocator('iframe[title="Live Markdown preview"]');
    await expect(live.locator('.katex-display')).toBeVisible();
    await page.waitForTimeout(1300);
    expect(saves).toHaveLength(0);
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(live.locator('html')).toHaveAttribute('data-mode', 'dark');
    await expect(live.locator('.note-reader')).toHaveCSS('background-color', 'rgb(16, 16, 22)');
    for (const selector of ['.katex-display', 'pre']) {
      expect(
        await live.locator(selector).evaluate((e) => {
          e.scrollLeft = 100;
          return e.scrollWidth > e.clientWidth && e.scrollLeft > 0;
        }),
      ).toBe(true);
    }
    await page.getByRole('button', { name: '预览', exact: true }).click();
    await expect(page.getByLabel('同步滚动')).toHaveCount(0);
    await page.getByRole('button', { name: '编辑与预览', exact: true }).click();
    await expect(page.getByLabel('同步滚动')).toBeVisible();
    await page.getByRole('button', { name: '文章大纲', exact: true }).click();
    await expect(page.locator('.document-outline')).toContainText('清晰标题 与 rotate_half');
    await expect(page.locator('.document-outline')).not.toContainText('**');
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('\n真实编辑');
    await expect.poll(() => saves.length).toBeGreaterThan(0);
  } finally {
    await page.close();
    await unlink(
      path.resolve(import.meta.dirname, '../..', testWorkspace, 'drafts', `${slug}.json`),
    );
  }
});
