import { fromMarkdown } from 'mdast-util-from-markdown';
import { replaceLegacyBlocks } from './legacy-blocks.mjs';

const sidenoteOpen = /\{\{<\s*sidenote\s*>\}\}/i;
const sidenoteClose = /\{\{<\s*\/\s*sidenote\s*>\}\}/i;
const relrefPattern = /\[([^\]]+)\]\(\{\{<\s*relref\s+["“]?([^"”\s>]+)["”]?\s*>\}\}\)/gi;
const paperSlugs = new Set(['cricavpr', 'image-retrieval-tutorials', 'netvlad', 'supervlad']);

const routeForRelref = (target) => {
  const slug = target
    .replace(/^.*[\\/]/, '')
    .replace(/\.md$/i, '')
    .replace(/_/g, '-')
    .toLowerCase();
  return `/${paperSlugs.has(slug) ? 'papers' : 'notes'}/${slug}/`;
};

const phrasingFrom = (value) => {
  const tree = fromMarkdown(value.trim());
  const first = tree.children[0];
  return first?.type === 'paragraph' ? first.children : [{ type: 'text', value: value.trim() }];
};

function replaceRelrefs(parent) {
  if (!Array.isArray(parent.children)) return;
  for (let index = 0; index < parent.children.length; index += 1) {
    const node = parent.children[index];
    if (node.type === 'text' && node.value.includes('relref')) {
      const replacement = [];
      let cursor = 0;
      relrefPattern.lastIndex = 0;
      for (const match of node.value.matchAll(relrefPattern)) {
        if (match.index > cursor)
          replacement.push({ type: 'text', value: node.value.slice(cursor, match.index) });
        replacement.push({
          type: 'link',
          url: routeForRelref(match[2]),
          children: [{ type: 'text', value: match[1] }],
        });
        cursor = match.index + match[0].length;
      }
      if (cursor > 0) {
        if (cursor < node.value.length)
          replacement.push({ type: 'text', value: node.value.slice(cursor) });
        parent.children.splice(index, 1, ...replacement);
        index += replacement.length - 1;
      }
    }
  }
}

function replaceInlineSidenotes(parent) {
  if (!Array.isArray(parent.children)) return;
  let searchFrom = 0;
  while (searchFrom < parent.children.length) {
    let opening;
    for (let index = searchFrom; index < parent.children.length; index += 1) {
      const node = parent.children[index];
      if (node.type !== 'text') continue;
      const match = sidenoteOpen.exec(node.value);
      if (match) {
        opening = { index, start: match.index, end: match.index + match[0].length };
        break;
      }
    }
    if (!opening) break;

    let closing;
    for (let index = opening.index; index < parent.children.length; index += 1) {
      const node = parent.children[index];
      if (node.type !== 'text') continue;
      const start = index === opening.index ? opening.end : 0;
      const match = sidenoteClose.exec(node.value.slice(start));
      if (match) {
        closing = { index, start: start + match.index, end: start + match.index + match[0].length };
        break;
      }
    }
    if (!closing) break;

    const openNode = parent.children[opening.index];
    const closeNode = parent.children[closing.index];
    const before = openNode.value.slice(0, opening.start);
    const after = closeNode.value.slice(closing.end);
    let inner;
    if (opening.index === closing.index) {
      inner = phrasingFrom(openNode.value.slice(opening.end, closing.start));
    } else {
      inner = [
        ...phrasingFrom(openNode.value.slice(opening.end)),
        ...parent.children.slice(opening.index + 1, closing.index),
        ...phrasingFrom(closeNode.value.slice(0, closing.start)),
      ];
    }

    const replacement = [];
    if (before) replacement.push({ type: 'text', value: before });
    replacement.push({
      type: 'emphasis',
      children: inner,
      data: { hName: 'span', hProperties: { className: ['field-sidenote'], role: 'note' } },
    });
    if (after) replacement.push({ type: 'text', value: after });
    parent.children.splice(opening.index, closing.index - opening.index + 1, ...replacement);
    searchFrom = opening.index + replacement.length;
  }
}

function transformChildren(parent) {
  if (!Array.isArray(parent.children)) return;

  replaceLegacyBlocks(parent);

  replaceRelrefs(parent);
  replaceInlineSidenotes(parent);
  parent.children.forEach(transformChildren);
}

export default function remarkLegacyHugo() {
  return (tree) => transformChildren(tree);
}
