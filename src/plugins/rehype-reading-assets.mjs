const allowedWidth = /^\d+(?:\.\d+)?(?:%|px|rem|em|vw)$/;

const classes = (node) =>
  Array.isArray(node?.properties?.className) ? node.properties.className : [];

function parseImageTitle(title = '') {
  const [labelPart, metadataPart = ''] = String(title).split('||', 2);
  const metadata = {};
  metadataPart.split(';').forEach((item) => {
    const separator = item.indexOf('=');
    if (separator < 0) return;
    metadata[item.slice(0, separator).trim().toLowerCase()] = item.slice(separator + 1).trim();
  });
  return {
    label: labelPart.trim(),
    caption: metadata.caption?.trim() || labelPart.trim(),
    attribution: metadata.attr?.trim(),
    attributionLink: /^https?:\/\//i.test(metadata.attrlink || '') ? metadata.attrlink : undefined,
    kind: metadata.kind === 'diagram' ? 'diagram' : undefined,
    width: allowedWidth.test(metadata.width || '') ? metadata.width : undefined,
  };
}

function figureFromImage(image) {
  const data = parseImageTitle(image.properties?.title);
  const imageProperties = { ...image.properties };
  delete imageProperties.title;
  if (!imageProperties.alt && data.label) imageProperties.alt = data.label;
  const captionChildren = [];
  if (data.caption)
    captionChildren.push({
      type: 'element',
      tagName: 'span',
      properties: {},
      children: [{ type: 'text', value: data.caption }],
    });
  if (data.attribution) {
    const source = data.attributionLink
      ? {
          type: 'element',
          tagName: 'a',
          properties: {
            href: data.attributionLink,
            target: '_blank',
            rel: ['noopener', 'noreferrer'],
          },
          children: [{ type: 'text', value: data.attribution }],
        }
      : { type: 'text', value: data.attribution };
    captionChildren.push({
      type: 'element',
      tagName: 'cite',
      properties: {},
      children: [{ type: 'text', value: 'Source · ' }, source],
    });
  }
  return {
    type: 'element',
    tagName: 'figure',
    properties: {
      className: ['content-figure'],
      ...(data.kind ||
      /(?:架构|流程|示意|结构图|architecture|diagram|pipeline|framework)/i.test(
        String(imageProperties.alt || '') + ' ' + data.caption,
      )
        ? { 'data-figure-kind': 'diagram' }
        : {}),
      ...(data.width ? { style: `--figure-width:${data.width}` } : {}),
    },
    children: [
      { ...image, properties: imageProperties },
      ...(captionChildren.length
        ? [{ type: 'element', tagName: 'figcaption', properties: {}, children: captionChildren }]
        : []),
    ],
  };
}

function transformChildren(parent) {
  if (!Array.isArray(parent.children)) return;
  for (let index = 0; index < parent.children.length; index += 1) {
    const node = parent.children[index];
    if (node.type === 'element' && node.tagName === 'p') {
      const meaningful = node.children.filter(
        (child) => child.type !== 'text' || child.value.trim(),
      );
      if (
        meaningful.length === 1 &&
        meaningful[0].type === 'element' &&
        meaningful[0].tagName === 'img'
      ) {
        parent.children[index] = figureFromImage(meaningful[0]);
        continue;
      }
    }
    if (
      node.type === 'element' &&
      node.tagName === 'img' &&
      !classes(parent).includes('content-figure')
    ) {
      parent.children[index] = figureFromImage(node);
      continue;
    }
    if (
      node.type === 'element' &&
      node.tagName === 'table' &&
      !classes(parent).includes('content-table')
    ) {
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: {
          className: ['content-table'],
          tabIndex: 0,
          role: 'region',
          ariaLabel: 'Scrollable table',
        },
        children: [node],
      };
      continue;
    }
    transformChildren(node);
  }
}

export default function rehypeReadingAssets() {
  return (tree) => transformChildren(tree);
}
