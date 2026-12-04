import { expect, test } from '@playwright/test';

test('taxonomy entry is available in article settings and stale proposals are cleared', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /notes\/rope · PUBLIC/ }).click();
  await page.getByRole('button', { name: 'Metadata & resources', exact: true }).click();
  await page.getByText('＋ 新增分类、系列或标签', { exact: true }).click();
  await page.getByLabel('词条名称', { exact: true }).fill('Attention');
  await page.getByLabel('词条 URL 标识').fill('attention-existing');
  await page.getByRole('button', { name: '检查新词条' }).click();
  await expect(page.getByRole('status', { name: '词条检查结果' })).toContainText('conflicts');
  await page.getByLabel('词条名称', { exact: true }).fill('Studio Test Proposal');
  await page.getByLabel('词条 URL 标识').fill('studio-test-proposal');
  await page.getByRole('button', { name: '检查新词条' }).click();
  await expect(page.getByRole('button', { name: '确认新增并选用' })).toBeVisible();
  await page.getByLabel('词条名称', { exact: true }).fill('Changed Proposal');
  await expect(page.getByRole('button', { name: '确认新增并选用' })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/settings-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '切换侧边栏' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'test-results/settings-mobile.png' });
  // Proposal checks never confirm registry writes or modify the article.
});
