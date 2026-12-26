import { testWorkspace } from '../server/paths';
import { test, expect } from '@playwright/test';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
test('publication review requires confirmation and displays deployment progress without real push', async ({
  page,
}) => {
  await page.goto('/');
  const { token } = await (await page.request.get('/api/bootstrap')).json();
  const headers = { 'x-studio-token': token };
  const slug = `studio-release-${Date.now()}`;
  const draft = await (
    await page.request.post('/api/notes', { headers, data: { slug, kind: 'essay' } })
  ).json();
  await page.request.put(`/api/drafts/${slug}`, {
    headers,
    data: { ...draft, metadata: { ...draft.metadata, title: slug }, body: '发布流程测试。' },
  });
  let pushes = 0;
  await page.route('**/api/publish/prepare', (route) =>
    route.fulfill({
      json: {
        planId: 'test-plan',
        file: `src/content/articles/${slug}.md`,
        before: '',
        after: '待发布正文',
        branch: 'main',
        repository: 'https://github.com/Suxilan/Suxilan.github.io.git',
        articleUrl: 'https://example.invalid/article',
      },
    }),
  );
  await page.route('**/api/publish/start', (route) => {
    expect(route.request().postDataJSON()).toEqual({ planId: 'test-plan', confirm: true });
    pushes++;
    return route.fulfill({
      json: {
        id: 'job',
        stage: '正在检查并构建',
        articleUrl: 'https://example.invalid/article',
        actionsUrl: 'https://example.invalid/actions',
      },
    });
  });
  await page.route('**/api/publish/status/job', (route) =>
    route.fulfill({
      json: {
        id: 'job',
        stage: '已上线',
        articleUrl: 'https://example.invalid/article',
        actionsUrl: 'https://example.invalid/actions',
        commit: '123456789',
      },
    }),
  );
  try {
    await page.reload();
    await page.getByRole('button', { name: new RegExp(slug) }).click();
    await expect(page.locator('.editor-header')).toContainText('文章标识');
    await page.getByRole('button', { name: '发布上线', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '文章发布' });
    await expect(dialog).toContainText(`src/content/articles/${slug}.md`);
    expect(pushes).toBe(0);
    await page.screenshot({ path: 'artifacts/studio-publication-review.png' });
    await dialog.getByRole('button', { name: '关闭' }).click();
    await expect(dialog).not.toBeVisible();
    expect(pushes).toBe(0);
    await page.getByRole('button', { name: '发布上线', exact: true }).click();
    await dialog.getByRole('button', { name: '确认发布这篇文章' }).click();
    await dialog.getByRole('button', { name: '关闭' }).click();
    await expect(page.getByRole('complementary', { name: '发布任务' })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: '查看详情', exact: true }).click();
    await expect(dialog).toContainText('已上线', { timeout: 15000 });
    expect(pushes).toBe(1);
    await expect(dialog.getByRole('link', { name: '打开文章 ↗' })).toHaveAttribute(
      'href',
      'https://example.invalid/article',
    );
  } finally {
    await page.close();
    await unlink(path.resolve(testWorkspace, 'drafts', slug + '.json')).catch(() => {});
  }
});
