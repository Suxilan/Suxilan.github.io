import { describe, expect, it } from 'vitest';
import { parseFragment } from 'parse5';
import { getReadingToc } from '../src/lib/reading';
import { startsWithCover } from '../src/lib/reading-html';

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

  it('reads a math heading once and keeps the original deep link', () => {
    const slug = 'l2l_2l2-归一化';
    const html = parseFragment(
      '<h2 id="' +
        slug +
        '"><span class="katex"><math><semantics><mrow><msub><mi>L</mi><mn>2</mn></msub></mrow>' +
        '<annotation encoding="application/x-tex">L_2</annotation></semantics></math>' +
        '<span class="katex-html" aria-hidden="true">L2</span></span> <em>归一化</em></h2>',
    );
    const toc = getReadingToc([{ depth: 2, slug, text: 'L2L_2L2 归一化' }], html);
    expect(toc.items[0]).toMatchObject({ slug, label: 'L₂ 归一化' });
  });

  it('keeps roots, superscripts and adjacent prose in a single heading', () => {
    const html = parseFragment(
      '<h2 id="scale">Scale <math><msqrt><msub><mi>d</mi><mi>k</mi></msub></msqrt></math> 和 <math><msup><mi>x</mi><mn>2</mn></msup></math></h2>',
    );
    expect(getReadingToc([{ depth: 2, slug: 'scale', text: 'Scale' }], html).items[0].label).toBe(
      'Scale √dₖ 和 x²',
    );
  });
});

describe('reader opening image', () => {
  const first =
    '<figure class="content-figure"><img src="/photo.jpg"><figcaption>署名</figcaption></figure>';
  const matches = (html: string) => startsWithCover(parseFragment(html), '/photo.jpg');
  it('lets a matching opening figure retain its caption and viewer', () => {
    expect(matches(first)).toBe(true);
    expect(matches('<!-- comment -->\n<h1>标题</h1>\n' + first)).toBe(true);
  });
  it('preserves the cover when the image is different or repeated later', () => {
    expect(matches('<p>正文</p>' + first)).toBe(false);
    expect(matches('<h1>标题</h1><p>正文</p>' + first)).toBe(false);
    expect(matches(first.replace('photo.jpg', 'other.jpg'))).toBe(false);
    expect(matches('')).toBe(false);
  });
});
