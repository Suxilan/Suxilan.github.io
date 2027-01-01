import { describe, expect, it } from 'vitest';
import { searchKey, searchTerms, termPattern } from '../src/lib/search';
import { searchText } from '../src/lib/search-text';

describe('reader search index', () => {
  it('keeps prose, headings, inline code and captions without joining separate blocks', () => {
    const html = [
      '<h2>前置<strong>数学</strong>理论</h2>',
      '<p>位置<a href="/hidden/">编码</a>与<code>RoPE</code></p>',
      '<figure><img src="asset.png"><figcaption>Q &amp; K</figcaption></figure>',
      '<table><tr><td>A</td><td>B</td></tr></table>',
    ].join('');
    expect(searchText(html)).toBe('前置数学理论 位置编码与RoPE Q & K A B');
  });

  it('keeps notice text while omitting generated labels, math, hidden text and code blocks', () => {
    const html = [
      '<aside><div class="field-notice__heading">Note</div>**“特征融合”**</aside>',
      '<span class="katex-display"><span class="katex">x<annotation>latex</annotation></span></span>',
      '<span class="katex">inline math</span><pre><code>source</code></pre>',
      '<!--comment--><i hidden>hidden</i><b aria-hidden="true">icon</b><script>script</script>',
    ].join('');
    expect(searchText(html)).toBe('“特征融合”');
  });
});

describe('archive query matching', () => {
  it('matches plain and typographic subscripts without matching longer numbers', () => {
    for (const input of ['L2', 'L₂']) {
      const pattern = termPattern(searchTerms(input)[0]);
      expect(pattern.test(searchKey('使用L₂归一化'))).toBe(true);
      expect(pattern.test(searchKey('L20'))).toBe(false);
    }
    expect(searchKey('√dₖ')).toBe('√dk');
  });
  it('matches complete Latin terms independently of case, including next to Chinese', () => {
    const rope = termPattern('RoPE');
    expect(rope.test('使用rope编码')).toBe(true);
    expect(rope.test('RoPE-based')).toBe(true);
    expect(rope.test('improper property Europe ropes RoPE2')).toBe(false);
  });

  it('allows Chinese substrings and requires all whitespace-separated terms', () => {
    const patterns = searchTerms('  数学理\tRoPE  ').map(termPattern);
    expect(patterns.every((term) => term.test('RoPE 的前置数学理论'))).toBe(true);
    expect(patterns.every((term) => term.test('前置数学理论'))).toBe(false);
    expect(searchTerms('   ')).toEqual([]);
  });

  it('interprets punctuation in technical names and queries literally', () => {
    for (const term of ['C++', 'C#', '.NET', 'Q/K/V', 'top-1', 'a[b]', '.*', '\\frac', '$$']) {
      expect(termPattern(term).test(term)).toBe(true);
      expect(termPattern(term).test('unrelated words')).toBe(false);
    }
  });
});
