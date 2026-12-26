import { expect, test } from '@playwright/test';

test('workspace resizing, outline, focus and narrow layouts', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /rope · 项目正式稿/ }).click();
  const divider = page.getByRole('separator', { name: '编辑与预览比例' });
  await divider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', '52');
  const bounds = await divider.boundingBox();
  if (!bounds) throw new Error('Missing divider');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 100);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 70, bounds.y + 100, { steps: 5 });
  await page.mouse.up();
  expect(Number(await divider.getAttribute('aria-valuenow'))).toBeGreaterThan(52);
  await divider.focus();
  await page.keyboard.press('Enter');
  await expect(divider).toHaveAttribute('aria-valuenow', '50');
  await page.keyboard.press('ArrowRight');
  await page.reload();
  await page.getByRole('button', { name: /rope · 项目正式稿/ }).click();
  await expect(divider).toHaveAttribute('aria-valuenow', '52');
  await page.getByRole('button', { name: '文章大纲', exact: true }).click();
  const outline = page.getByRole('navigation', { name: '文章大纲' });
  await expect(outline.getByRole('button').first()).toBeVisible();
  await outline.getByRole('button').nth(1).click();
  await expect(outline.locator('[aria-current="location"]')).toHaveCount(1);
  await page.getByRole('button', { name: '专注写作', exact: true }).click();
  await expect(page.locator('.library')).toBeHidden();
  await expect(page.locator('.preview-pane')).toBeHidden();
  await page.getByRole('button', { name: '退出专注', exact: true }).click();
  await expect(page.locator('.preview-pane')).toBeVisible();
  await page.screenshot({ path: 'test-results/workspace-desktop.png' });
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    // Sidebar is an intentional overlay on narrow screens, not a permanent column.
    await page.getByRole('button', { name: '切换侧边栏' }).click();
    await expect(page.locator('.cm-content')).toBeVisible();
    const title = await page.locator('.editor-header > div').first().boundingBox();
    const actions = await page.locator('.editor-actions').boundingBox();
    expect(actions!.y).toBeGreaterThanOrEqual(title!.y + title!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await page.screenshot({ path: `test-results/workspace-${width}.png` });
    await page.getByRole('button', { name: '切换侧边栏' }).click();
  }
});

test('phone writing keeps the editor, secondary actions and publish control reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /rope · 项目正式稿/ }).click();
  await expect(page.locator('.preview-pane')).toBeHidden();
  await expect(page.getByRole('button', { name: '源码', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const publish = await page.getByRole('button', { name: '发布上线' }).boundingBox();
    expect(publish!.x + publish!.width).toBeLessThanOrEqual(width);
    const editor = await page.locator('.cm-editor').boundingBox();
    expect(editor!.height).toBeGreaterThan(520);
    await page.screenshot({ path: `test-results/phone-${width}.png` });
  }
  await page.locator('.workspace-more summary').click();
  await page.getByRole('button', { name: '回收站', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '本地回收站' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '预览', exact: true }).click();
  await expect(page.locator('.preview-pane')).toBeVisible();
});
