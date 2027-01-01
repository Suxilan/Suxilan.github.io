import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';

const excluded = new Set([
  'pre',
  'script',
  'style',
  'template',
  'noscript',
  'math',
  'svg',
  'button',
]);
const blocks = new Set([
  'p',
  'div',
  'aside',
  'section',
  'blockquote',
  'li',
  'dt',
  'dd',
  'br',
  'hr',
  'figure',
  'figcaption',
  'td',
  'th',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

function visibleText(node: DefaultTreeAdapterMap['node']): string {
  if (node.nodeName === '#text' && 'value' in node) return node.value;
  if (!('childNodes' in node)) return '';
  if (
    excluded.has(node.nodeName) ||
    ('attrs' in node &&
      node.attrs.some(
        ({ name, value }) =>
          name === 'hidden' ||
          (name === 'aria-hidden' && value === 'true') ||
          (name === 'class' &&
            /(?:^|\s)(?:katex(?:-display)?|field-notice__heading)(?:\s|$)/.test(value)),
      ))
  )
    return ' ';

  // Inline emphasis and links can split a single Chinese phrase or technical name.
  const text = node.childNodes.map(visibleText).join('');
  return blocks.has(node.nodeName) ? ' ' + text + ' ' : text;
}

// The reader's Markdown pipeline has already resolved legacy shortcodes and KaTeX.
export function searchText(html: string | DefaultTreeAdapterMap['documentFragment']) {
  return visibleText(typeof html === 'string' ? parseFragment(html) : html)
    .replace(/\*{2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
