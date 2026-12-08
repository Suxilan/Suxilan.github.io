import { fromMarkdown } from 'mdast-util-from-markdown';
import type { CollectionEntry } from 'astro:content';

export type ReadingEntry = CollectionEntry<'articles'>;

export type ReadingHeading = {
  depth: number;
  slug: string;
  text: string;
};

export const getReadingBackLink = (_entry: ReadingEntry) => ({ href: '/notes/', label: 'Notes' });

const cleanTocLabel = (text: string) => {
  const plain = (node: { type: string; value?: string; children?: unknown[] }): string =>
    node.type === 'html'
      ? ''
      : (node.value ??
        (node.children || []).map((child) => plain(child as Parameters<typeof plain>[0])).join(''));
  const normalized = plain(fromMarkdown(text)).replace(/\s+/g, ' ').trim();
  if (!normalized.includes('\\')) return normalized;
  return normalized.split(/\s*\(/, 1)[0].trim() || 'Equation section';
};

export const getReadingToc = (headings: ReadingHeading[]) => {
  const baseDepth = headings.length > 0 ? Math.min(...headings.map((heading) => heading.depth)) : 2;
  return {
    baseDepth,
    items: headings
      .filter((heading) => heading.depth === baseDepth || heading.depth === baseDepth + 1)
      .map((heading) => ({ ...heading, label: cleanTocLabel(heading.text) })),
  };
};
