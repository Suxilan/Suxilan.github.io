import { expect, test } from 'vitest';
import { publicationTaxonomy } from '../server/publication-taxonomy';
const base = `export const taxonomy = {categories:[{label:'笔记',slug:'notes'}],series:[],tags:[]} satisfies Record<string, unknown>;`;
test('projects only this article new terms and preserves unrelated draft additions', async () => {
  const local = base
    .replace('series:[]', "series:[{label:'Current',slug:'current'},{label:'Other',slug:'other'}]")
    .replace('tags:[]', "tags:[{label:'One',slug:'one'},{label:'Two',slug:'two'}]");
  const result = await publicationTaxonomy(base, local, {
    category: '笔记',
    series: 'Current',
    tags: ['One', 'Two'],
  });
  expect(result.content).toContain('Current');
  expect(result.content).not.toContain('Other');
  expect(result.additions).toHaveLength(3);
  expect(
    (await publicationTaxonomy(result.content, result.content, { series: 'Current' })).additions,
  ).toEqual([]);
});
test('refuses edits, removals, code changes and missing required terms', async () => {
  await expect(
    publicationTaxonomy(base, base.replace("label:'笔记'", "label:'改名'"), {}),
  ).rejects.toThrow('修改或删除');
  await expect(publicationTaxonomy(base, base + '\nexport const leak = true;', {})).rejects.toThrow(
    '程序改动',
  );
  await expect(publicationTaxonomy(base, base, { tags: ['Missing'] })).rejects.toThrow('缺少');
});

test('publishing a later-added term first still permits the earlier pending term', async () => {
  const local = base.replace(
    'series:[]',
    "series:[{label:'Other',slug:'other'},{label:'Current',slug:'current'}]",
  );
  const first = await publicationTaxonomy(base, local, { series: 'Current' });
  const second = await publicationTaxonomy(first.content, local, { series: 'Other' });
  expect(second.additions).toEqual(['series: Other']);
  expect(second.content).toContain('Other');
  expect(second.content).toContain('Current');
});
