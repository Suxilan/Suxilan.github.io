import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

vi.mock('../server/paths', async (importOriginal) => {
  const original = await importOriginal<typeof import('../server/paths')>();
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-taxonomy-test-'));
  return { ...original, projectRoot: root };
});

import { projectRoot } from '../server/paths';
import { applyTaxonomy } from '../server/content';
const file = path.join(projectRoot, 'src/data/taxonomy.ts');

beforeAll(async () => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(
    file,
    'export const taxonomy = {\n  categories: [\n  ],\n  series: [\n  ],\n  tags: [\n  ],\n};\n',
  );
});
afterAll(async () => {
  if (!projectRoot.startsWith(path.join(os.tmpdir(), 'studio-taxonomy-test-')))
    throw new Error('Unsafe test cleanup');
  await fs.rm(projectRoot, { recursive: true });
});

test('concurrent new series and tags persist without losing either registry entry', async () => {
  await Promise.all([
    applyTaxonomy('series', 'Studio fixture series', 'studio-fixture-series'),
    applyTaxonomy('tags', 'Studio fixture tag', 'studio-fixture-tag'),
  ]);
  const source = await fs.readFile(file, 'utf8');
  expect(source).toContain('studio-fixture-series');
  expect(source).toContain('studio-fixture-tag');
  await expect(applyTaxonomy('tags', 'Studio fixture tag', 'studio-fixture-tag')).rejects.toThrow(
    'conflicts',
  );
});
