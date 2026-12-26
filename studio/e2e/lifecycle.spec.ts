import { testWorkspace } from '../server/paths';
import { expect, test } from '@playwright/test';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
test('article management moves an isolated draft to trash and restores it without publishing', async ({
  page,
}) => {
  await page.goto('/');
  const { token } = await (await page.request.get('/api/bootstrap')).json();
  const headers = { 'x-studio-token': token };
  const id = `workflow-trash-${Date.now()}`;
  const draft = await (
    await page.request.post('/api/notes', { headers, data: { slug: id, kind: 'essay' } })
  ).json();
  await page.request.put(`/api/drafts/${id}`, {
    headers,
    data: { ...draft, metadata: { ...draft.metadata, title: id }, body: '需要保留的草稿。' },
  });
  let receipt = '';
  try {
    await page.reload();
    await page.getByRole('button', { name: new RegExp(id) }).click();
    await page.getByRole('button', { name: '文章管理', exact: true }).click();
    await page.getByRole('button', { name: '检查移除范围' }).click();
    const remove = page.getByRole('button', { name: '移入回收站', exact: true });
    await expect(remove).toBeDisabled();
    await page.getByLabel('输入文章标识确认移除').fill(id);
    await remove.click();
    await expect(page.locator('.studio-footer')).toContainText('回收站');
    await expect(page.locator('.note-list')).not.toContainText(id);
    await page.getByRole('button', { name: '回收站', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '本地回收站' });
    const row = dialog.getByRole('listitem').filter({ hasText: id });
    await expect(row).toBeVisible();
    const items = await (await page.request.get('/api/trash', { headers })).json();
    receipt = items.find((i: { id: string }) => i.id === id).receipt;
    await row.getByRole('button', { name: '恢复草稿' }).click();
    await expect(dialog).toContainText('已恢复');
    await dialog.getByRole('button', { name: '关闭' }).click();
    await page.getByRole('button', { name: new RegExp(id) }).click();
    await expect(page.locator('.cm-content')).toContainText('需要保留的草稿');
  } finally {
    await page.close();
    await unlink(path.resolve(testWorkspace, 'drafts', id + '.json')).catch(() => {});
    if (receipt)
      await unlink(path.resolve(testWorkspace, 'trash', receipt + '.json')).catch(() => {});
  }
});
