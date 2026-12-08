import { promises as fs } from 'node:fs';
import path from 'node:path';
import { afterAll, expect, test, vi } from 'vitest';

vi.mock('../server/paths.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../server/paths')>();
  const os = await import('node:os');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-draft-test-'));
  const draftsRoot = path.join(root, 'drafts');
  return {
    ...actual,
    draftsRoot,
    draftPath: (id: string) => path.join(draftsRoot, `${actual.assertNoteId(id)}.json`),
  };
});

import { createDraft, readNote } from '../server/content';
import { draftsRoot } from '../server/paths';

afterAll(async () => {
  await fs.rm(path.dirname(draftsRoot), { recursive: true, force: true });
});

test('first draft creates its storage directory in a fresh installation', async () => {
  await expect(fs.stat(draftsRoot)).rejects.toMatchObject({ code: 'ENOENT' });
  const draft = await createDraft('fresh-installation', 'essay');
  expect((await readNote(draft.id)).id).toBe('fresh-installation');
  expect((await fs.stat(draftsRoot)).isDirectory()).toBe(true);
});
