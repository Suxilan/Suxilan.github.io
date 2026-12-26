const escapeAlt = (value: string) => value.replace(/([\\\[\]])/g, '\\$1');

const cleanCaption = (value: string) =>
  value
    .replace(/\s*\|\|\s*/g, ' / ')
    .replace(/;/g, '；')
    .replace(/"/g, '”')
    .replace(/[\r\n]+/g, ' ')
    .trim();

const captionHref = (url: string) => `<${url.replace(/</g, '%3C').replace(/>/g, '%3E')}>`;

export function formatFigureMarkdown(url: string, caption: string, alt = '图片说明'): string {
  const cleaned = cleanCaption(caption);
  if (!cleaned) return `![${escapeAlt(alt)}](${captionHref(url)})`;
  return `![${escapeAlt(alt || cleaned)}](${captionHref(url)} "Studio 插图 || caption=${cleaned}")`;
}
