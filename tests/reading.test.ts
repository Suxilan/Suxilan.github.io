import { describe, expect, it } from 'vitest';
import { getReadingToc } from '../src/lib/reading';

describe('reader contents outline', () => {
  it('keeps the principal heading depth and one subordinate depth', () => {
    const toc = getReadingToc([
      { depth: 2, slug: 'intro', text: 'Introduction' },
      { depth: 3, slug: 'detail', text: 'Detail' },
      { depth: 4, slug: 'proof', text: 'Proof' },
    ]);

    expect(toc.baseDepth).toBe(2);
    expect(toc.items.map((item) => item.slug)).toEqual(['intro', 'detail']);
  });

  it('uses the shallowest authored level instead of assuming h2', () => {
    const toc = getReadingToc([
      { depth: 1, slug: 'opening', text: 'Opening' },
      { depth: 2, slug: 'section', text: 'Section' },
    ]);

    expect(toc.baseDepth).toBe(1);
    expect(toc.items).toHaveLength(2);
  });

  it('keeps equation-heavy labels bounded in the rail', () => {
    const toc = getReadingToc([{ depth: 2, slug: 'equation', text: '\\theta (derivation)' }]);
    expect(toc.items[0]?.label).toBe('\\theta');
  });
});
