import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Root, RootContent } from 'mdast';
export type ImageReference = { url: string; from: number; to: number };
export function imageReferences(body: string): ImageReference[] {
  const result: ImageReference[] = [];
  const tree = fromMarkdown(body);
  const used = new Set<string>();
  function walk(node: Root | RootContent, visit: (node: Root | RootContent) => void) {
    visit(node);
    if ('children' in node) node.children.forEach((child) => walk(child, visit));
  }
  walk(tree, (node) => {
    if (node.type === 'imageReference') used.add(node.identifier);
  });
  walk(tree, (node) => {
    const from = node.position?.start.offset;
    const to = node.position?.end.offset;
    if (from === undefined || to === undefined) return;
    const raw = body.slice(from, to);
    if (node.type === 'image' || (node.type === 'definition' && used.has(node.identifier))) {
      const start = node.type === 'image' ? raw.lastIndexOf('](') + 2 : raw.indexOf(':') + 1;
      const index = raw.indexOf(node.url, start);
      if (index >= 0)
        result.push({ url: node.url, from: from + index, to: from + index + node.url.length });
    } else if (node.type === 'html') {
      for (const match of raw.matchAll(/<img\b[^>]*?\bsrc\s*=\s*(["'])(.*?)\1/gi)) {
        const index = match.index! + match[0].lastIndexOf(match[2]);
        result.push({ url: match[2], from: from + index, to: from + index + match[2].length });
      }
    }
  });
  return result;
}
export function replaceImageUrl(body: string, oldUrl: string, next: string) {
  return imageReferences(body)
    .filter((ref) => ref.url === oldUrl)
    .sort((a, b) => b.from - a.from)
    .reduce((text, ref) => text.slice(0, ref.from) + next + text.slice(ref.to), body);
}
export function hasLocalAssets(body: string, cover?: string) {
  return /(?:__studio\/asset|__studio%2[fF]asset|__studio_pending_)/.test(
    (cover || '') + '\n' + body,
  );
}
export const isOwnImage = (url: string) =>
  /^https:\/\/cdn\.jsdelivr\.net\/gh\/Suxilan\/Cloud-Image-alpha@[^/]+\//.test(url);

export function articleImages(body: string, cover?: string) {
  const urls = new Set([...(cover ? [cover] : []), ...imageReferences(body).map((r) => r.url)]);
  return [...urls].map((url) => ({
    url,
    role: url === cover ? ('cover' as const) : ('figures' as const),
    source: url.startsWith('/__studio/asset/')
      ? ('local' as const)
      : isOwnImage(url)
        ? ('published' as const)
        : url.startsWith('https://')
          ? ('external' as const)
          : ('other' as const),
  }));
}
