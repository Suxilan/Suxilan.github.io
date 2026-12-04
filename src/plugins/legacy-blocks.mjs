const marker = /^\s*\{\{<\s*(\/\s*)?(notice|sidenote|poem)(?:\s+([a-z]+))?\s*>\}\}\s*$/i;
const lineMarker =
  /(^|\n)[ \t]*(\{\{<\s*\/?\s*(?:notice|sidenote|poem)(?:\s+[a-z]+)?\s*>\}\})[ \t]*(?=\n|$)/gi;
const text = (node) =>
  node.type === 'paragraph' && node.children.every((child) => child.type === 'text')
    ? node.children.map((child) => child.value).join('')
    : '';

/** Split delimiter lines in phrasing nodes, never reparse code, HTML, math or rich children. */
function splitParagraph(node) {
  if (node.type !== 'paragraph') return [node];
  const output = [];
  let split = false;
  let pending = [];
  const flush = () => {
    if (pending.some((child) => child.type !== 'text' || child.value.trim()))
      output.push({ type: 'paragraph', children: pending });
    pending = [];
  };
  for (const [childIndex, child] of node.children.entries()) {
    if (child.type !== 'text') {
      pending.push(child);
      continue;
    }
    let cursor = 0;
    for (const match of child.value.matchAll(lineMarker)) {
      if (match.index === 0 && !match[1] && childIndex > 0) continue;
      if (
        match.index + match[0].length === child.value.length &&
        childIndex < node.children.length - 1
      )
        continue;
      split = true;
      if (match.index > cursor)
        pending.push({ type: 'text', value: child.value.slice(cursor, match.index) });
      flush();
      output.push({ type: 'paragraph', children: [{ type: 'text', value: match[2] }] });
      cursor = match.index + match[0].length;
    }
    if (cursor < child.value.length)
      pending.push({ type: 'text', value: child.value.slice(cursor) });
  }
  flush();
  return split ? output : [node];
}

function container(name, variant, children) {
  if (name === 'notice') {
    const type = ['note', 'info', 'tip', 'warning', 'danger'].includes(variant) ? variant : 'note';
    return {
      type: 'blockquote',
      children: [
        {
          type: 'paragraph',
          data: { hName: 'div', hProperties: { className: ['field-notice__heading'] } },
          children: [
            {
              type: 'text',
              value: { note: '≡', info: 'i', tip: '✓', warning: '!', danger: '×' }[type],
              data: {
                hName: 'span',
                hProperties: { className: ['field-notice__icon'], ariaHidden: 'true' },
              },
            },
            { type: 'text', value: type[0].toUpperCase() + type.slice(1) },
          ],
        },
        ...children,
      ],
      data: {
        hName: 'aside',
        hProperties: {
          className: ['field-notice', `field-notice--${type}`],
          dataNoticeLabel: type[0].toUpperCase() + type.slice(1),
          role: 'note',
        },
      },
    };
  }
  return {
    type: 'blockquote',
    children,
    data: {
      hName: name === 'poem' ? 'blockquote' : 'aside',
      hProperties: {
        className: [name === 'poem' ? 'field-poem' : 'field-sidenote-block'],
        ...(name === 'sidenote' ? { role: 'note', ariaLabel: '边注' } : {}),
      },
    },
  };
}

export function replaceLegacyBlocks(parent) {
  parent.children = parent.children.flatMap(splitParagraph);
  for (let index = 0; index < parent.children.length; index++) {
    const opening = marker.exec(text(parent.children[index]));
    if (!opening || opening[1]) continue;
    const name = opening[2].toLowerCase();
    let depth = 1;
    for (let end = index + 1; end < parent.children.length; end++) {
      const next = marker.exec(text(parent.children[end]));
      if (!next || next[2].toLowerCase() !== name) continue;
      // Historical Hugo notes also used a bare {{< notice >}} closing delimiter.
      const closing = next[1] || (name === 'notice' && !next[3]);
      depth += closing ? -1 : 1;
      if (depth !== 0) continue;
      const children = parent.children.slice(index + 1, end);
      parent.children.splice(
        index,
        end - index + 1,
        container(name, opening[3]?.toLowerCase(), children),
      );
      break;
    }
  }
}
