import { markdownLanguage } from '@codemirror/lang-markdown';

export type OutlineHeading = { text: string; level: number; from: number; line: number };

/** Parse Markdown rather than matching lines: fenced code must not become an outline entry. */
export function documentOutline(source: string): OutlineHeading[] {
  const headings: OutlineHeading[] = [];
  const lineStarts = [0];
  for (let index = 0; index < source.length; index += 1)
    if (source[index] === '\n') lineStarts.push(index + 1);
  let line = 0;
  markdownLanguage.parser.parse(source).iterate({
    enter(node) {
      const match = /^(?:ATX|Setext)Heading([1-6])$/.exec(node.name);
      if (!match) return;
      while (line + 1 < lineStarts.length && lineStarts[line + 1] <= node.from) line += 1;
      const text = source
        .slice(node.from, node.to)
        .replace(/^#{1,6}\s+/, '')
        .replace(/\n[=-]+\s*$/, '')
        .replace(/\s+#+\s*$/, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/(`+)(.*?)\1/g, '$2')
        .replace(/\*\*|__|~~|\*/g, '')
        .trim();
      headings.push({ text, level: Number(match[1]), from: node.from, line: line + 1 });
    },
  });
  return headings;
}
