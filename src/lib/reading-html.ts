import type { DefaultTreeAdapterMap } from 'parse5';

type Node = DefaultTreeAdapterMap['node'];
type Fragment = DefaultTreeAdapterMap['documentFragment'];
const elements = (node: Node) =>
  'childNodes' in node ? node.childNodes.filter((child) => 'tagName' in child) : [];
const attr = (node: Node, name: string) =>
  'attrs' in node ? node.attrs.find((item) => item.name === name)?.value : undefined;
const heading = /^h[1-6]$/;

// An opening figure owns its caption and viewer. Only skip a second copy of
// the same image when nothing but an optional section title precedes it.
export function startsWithCover(root: Fragment, cover?: string) {
  if (!cover) return false;
  const blocks = root.childNodes.filter(
    (n) => n.nodeName !== '#comment' && !('value' in n && !n.value.trim()),
  );
  const first = blocks[heading.test(blocks[0]?.nodeName) ? 1 : 0];
  if (first?.nodeName !== 'figure') return false;
  const [image] = elements(first);
  return image?.nodeName === 'img' && attr(image, 'src') === cover.trim();
}

function script(value: string, sub: boolean) {
  const letters = sub ? '0123456789+-ijkn' : '0123456789+-Tn';
  const glyphs = sub ? '₀₁₂₃₄₅₆₇₈₉₊₋ᵢⱼₖₙ' : '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ᵀⁿ';
  if ([...value].every((c) => letters.includes(c)))
    return [...value].map((c) => glyphs[letters.indexOf(c)]).join('');
  return (sub ? '_' : '^') + (value.length > 1 ? '(' + value + ')' : value);
}

// KaTeX ships a MathML expression, TeX annotation and visual HTML. Use only
// the expression for navigation, without changing the published heading id.
function label(node: Node): string {
  if ('value' in node) return node.value;
  if (
    !('childNodes' in node) ||
    node.nodeName === 'annotation' ||
    attr(node, 'aria-hidden') === 'true'
  )
    return '';
  const children = node.childNodes.map(label);
  const [base = '', index = ''] = children;
  switch (node.nodeName) {
    case 'msub':
    case 'msup':
      return base + script(index, node.nodeName === 'msub');
    case 'msubsup':
      return base + script(index, true) + script(children[2] ?? '', false);
    case 'msqrt':
      return '√' + (children.length > 1 ? '(' + children.join('') + ')' : children.join(''));
    case 'mfrac':
      return '(' + base + ')/(' + index + ')';
    default:
      return children.join('');
  }
}

export function mathHeadingLabels(root: Fragment) {
  const labels = new Map<string, string>();
  function visit(node: Node) {
    if (heading.test(node.nodeName)) {
      const id = attr(node, 'id');
      if (id && hasMath(node)) labels.set(id, label(node).replace(/\s+/g, ' ').trim());
      return;
    }
    for (const child of elements(node)) visit(child);
  }
  function hasMath(node: Node): boolean {
    return node.nodeName === 'math' || elements(node).some(hasMath);
  }
  visit(root);
  return labels;
}
