import type { EditorView } from '@codemirror/view';
import { syntaxTree } from '@codemirror/language';

/** Remove matched mark wrappers only; retain their Markdown and HTML children verbatim. */
export function removeHighlight(view: EditorView) {
  const source = view.state.doc.toString();
  const code: Array<[number, number]> = [];
  syntaxTree(view.state).iterate({
    enter(node) {
      if (['FencedCode', 'CodeBlock', 'InlineCode'].includes(node.name)) {
        code.push([node.from, node.to]);
        return false;
      }
    },
  });
  const stack: Array<{ from: number; to: number }> = [];
  const changes: Array<{ from: number; to: number; insert: string }> = [];
  for (const match of source.matchAll(/<mark\b[^>]*>|<\/mark\s*>/gi)) {
    const from = match.index!,
      to = from + match[0].length;
    if (code.some(([start, end]) => from >= start && from < end)) continue;
    if (!match[0].startsWith('</')) {
      stack.push({ from, to });
      continue;
    }
    const open = stack.pop();
    if (!open) continue;
    const selected = view.state.selection.ranges.some((range) =>
      range.empty
        ? range.from >= open.from && range.from <= to
        : range.from < to && range.to > open.from,
    );
    if (selected) changes.push({ ...open, insert: '' }, { from, to, insert: '' });
  }
  if (changes.length)
    view.dispatch({ changes: changes.sort((a, b) => a.from - b.from), scrollIntoView: true });
  view.focus();
}
