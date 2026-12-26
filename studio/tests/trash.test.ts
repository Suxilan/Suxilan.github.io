import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { afterEach, expect, test } from 'vitest';
import { createTrash } from '../server/trash';
const roots: string[] = [];
afterEach(async () => {
  for (const root of roots.splice(0)) await fs.rm(root, { recursive: true, force: true });
});
async function fixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-trash-'));
  roots.push(root);
  await fs.mkdir(path.join(root, '.studio/drafts'), { recursive: true });
  return { root, service: createTrash(root), file: path.join(root, '.studio/drafts/draft.json') };
}
test('preserves a draft and staged image byte for byte and restores after service restart', async () => {
  const { root, file, service } = await fixture();
  const image = path.join(root, '.studio/assets/staging/draft/a.png');
  await fs.mkdir(path.dirname(image), { recursive: true });
  await fs.writeFile(file, 'private markdown');
  await fs.writeFile(image, Buffer.from([0, 1, 2, 3]));
  const record = await service.move('draft', 'Draft', [file, image]);
  await expect(fs.readFile(file)).rejects.toThrow();
  expect(await service.list()).toHaveLength(1);
  await createTrash(root).restore(record.receipt);
  expect(await fs.readFile(file, 'utf8')).toBe('private markdown');
  expect(await fs.readFile(image)).toEqual(Buffer.from([0, 1, 2, 3]));
  expect(await service.list()).toEqual([]);
});
test('refuses same-name overwrite and paths outside draft scope', async () => {
  const { root, file, service } = await fixture();
  await fs.writeFile(file, 'before');
  const record = await service.move('draft', 'Draft', [file]);
  await fs.writeFile(file, 'new');
  await expect(service.restore(record.receipt)).rejects.toThrow('同名');
  expect(await fs.readFile(file, 'utf8')).toBe('new');
  await expect(service.move('draft', 'Draft', [path.join(root, 'secrets.txt')])).rejects.toThrow(
    '路径',
  );
  await expect(service.restore('../../other')).rejects.toThrow('记录');
});
