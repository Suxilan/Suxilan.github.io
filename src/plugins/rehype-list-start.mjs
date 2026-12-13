function preserveOrderedListStart(node) {
  if (node?.type !== 'element' || node.tagName !== 'ol') return;
  const start = Number(node.properties?.start);
  if (!Number.isFinite(start)) return;
  const existing = typeof node.properties?.style === 'string' ? node.properties.style.trim() : '';
  const prefix = existing ? `${existing.replace(/;$/, '')}; ` : '';
  node.properties = {
    ...node.properties,
    style: `${prefix}counter-reset: note-order ${start - 1}`,
  };
}

function transformChildren(parent) {
  if (!Array.isArray(parent?.children)) return;
  for (const node of parent.children) {
    preserveOrderedListStart(node);
    transformChildren(node);
  }
}

export default function rehypeListStart() {
  return (tree) => transformChildren(tree);
}
