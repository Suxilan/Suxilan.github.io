import { describe, expect, it } from 'vitest';
import { previewFragmentHref } from '../preview/navigation';

describe('preview fragment isolation from the public base URL', () => {
  const preview =
    'http://127.0.0.1:4321/__studio/preview?slot=abc&target=%2Fnotes%2Funpublished%2F&mode=dark&expected=abc';
  it.each(['#user-content-fn-1', '#user-content-fnref-1', '#中文标题', '#'])(
    'keeps %s in the compiled document',
    (fragment) => {
      const resolved = new URL(previewFragmentHref(fragment, preview + '#old'));
      expect(resolved.pathname).toBe('/__studio/preview');
      expect(resolved.search).toBe(new URL(preview).search);
      expect(decodeURIComponent(resolved.hash)).toBe(fragment === '#' ? '' : fragment);
    },
  );
  it.each(['diagram.png', '../other/', 'https://example.com/paper#figure'])(
    'does not change public link/asset resolution: %s',
    (href) => {
      expect(previewFragmentHref(href, preview)).toBe(href);
    },
  );
});
