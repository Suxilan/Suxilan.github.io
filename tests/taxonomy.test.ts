import { describe, expect, it } from 'vitest';
import { getTaxonomyItem, sortTaxonomyLabels, taxonomyPath } from '../src/data/taxonomy';

describe('taxonomy contract', () => {
  it('uses the canonical public slug for an authored label', () => {
    expect(taxonomyPath('tags', 'Visual Place Recognition')).toBe(
      '/tags/visual-place-recognition/',
    );
  });

  it('normalizes lookup case without changing the authored label', () => {
    expect(getTaxonomyItem('series', 'transformer')).toEqual({
      label: 'Transformer',
      slug: 'transformer',
    });
  });

  it('sorts labels by the maintained taxonomy order', () => {
    expect(sortTaxonomyLabels('tags', ['VPR', 'Attention', 'Math'])).toEqual([
      'Attention',
      'Math',
      'VPR',
    ]);
  });

  it('rejects labels that bypass the content vocabulary', () => {
    expect(() => taxonomyPath('tags', 'Invented Label')).toThrow(/Unknown tags taxonomy label/);
  });
});
