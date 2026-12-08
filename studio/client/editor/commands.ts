import type { Extension } from '@codemirror/state';
import { EditorSelection } from '@codemirror/state';
import { keymap, type EditorView } from '@codemirror/view';
import type { EditorCommandName, EditorCommandOptions } from './types';
import { highlightOpening } from './highlights';
import { removeHighlight } from './remove-highlight';

type WrapSpec = { before: string; after: string; placeholder: string };

function wrapSelection(view: EditorView, spec: WrapSpec) {
  const transaction = view.state.changeByRange((range) => {
    const selected = view.state.sliceDoc(range.from, range.to) || spec.placeholder;
    return {
      changes: { from: range.from, to: range.to, insert: `${spec.before}${selected}${spec.after}` },
      range: EditorSelection.range(
        range.from + spec.before.length,
        range.from + spec.before.length + selected.length,
      ),
    };
  });
  view.dispatch({
    ...transaction,
    scrollIntoView: true,
  });
  view.focus();
}

function prefixLines(
  view: EditorView,
  prefix: string | ((index: number) => string),
  isolate = false,
) {
  const lines: number[] = [];
  for (const range of view.state.selection.ranges) {
    let line = view.state.doc.lineAt(range.from);
    const end = view.state.doc.lineAt(
      range.empty ? range.to : Math.max(range.from, range.to - 1),
    ).number;
    while (line.number <= end) {
      if (!lines.includes(line.number)) lines.push(line.number);
      if (line.number === end) break;
      line = view.state.doc.line(line.number + 1);
    }
  }
  const changes = lines.map((lineNumber, index) => ({
    from: view.state.doc.line(lineNumber).from,
    insert:
      (isolate &&
      !lines.includes(lineNumber - 1) &&
      lineNumber > 1 &&
      view.state.doc.line(lineNumber - 1).text.trim()
        ? '\n'
        : '') + (typeof prefix === 'function' ? prefix(index) : prefix),
  }));
  if (isolate)
    for (const lineNumber of lines) {
      if (
        !lines.includes(lineNumber + 1) &&
        lineNumber < view.state.doc.lines &&
        view.state.doc.line(lineNumber + 1).text.trim()
      )
        changes.push({ from: view.state.doc.line(lineNumber).to, insert: '\n' });
    }
  view.dispatch({
    changes: changes.sort((a, b) => a.from - b.from),
    scrollIntoView: true,
  });
  view.focus();
}

function setHeading(view: EditorView, level: number) {
  const line = view.state.doc.lineAt(view.state.selection.main.head);
  const match = line.text.match(/^#{1,6}\s+/);
  view.dispatch({
    changes: {
      from: line.from,
      to: line.from + (match?.[0].length ?? 0),
      insert: level ? `${'#'.repeat(level)} ` : '',
    },
    scrollIntoView: true,
  });
  view.focus();
}

function insertBlock(
  view: EditorView,
  content: string,
  selectionOffset: number,
  selectionLength: number,
) {
  const range = view.state.selection.main;
  const selected = view.state.sliceDoc(range.from, range.to);
  const block = content.replace('{{selection}}', selected);
  view.dispatch({
    changes: { from: range.from, to: range.to, insert: block },
    selection: {
      anchor: range.from + selectionOffset,
      head: range.from + selectionOffset + selectionLength,
    },
    scrollIntoView: true,
  });
  view.focus();
}

export function runEditorCommand(
  view: EditorView,
  command: EditorCommandName,
  options: EditorCommandOptions = {},
) {
  switch (command) {
    case 'bold':
      return wrapSelection(view, { before: '**', after: '**', placeholder: '重点文字' });
    case 'italic':
      return wrapSelection(view, { before: '*', after: '*', placeholder: '强调文字' });
    case 'strike':
      return wrapSelection(view, { before: '~~', after: '~~', placeholder: '删除线文字' });
    case 'horizontalRule':
      return insertBlock(view, '\n\n---\n\n', 7, 0);
    case 'footnote': {
      const source = view.state.doc.toString();
      let number = 1;
      while (source.includes(`[^${number}]`)) number++;
      const range = view.state.selection.main;
      const selected = view.state.sliceDoc(range.from, range.to) || '脚注内容';
      const reference = `[^${number}]`;
      const definition = `\n\n${reference}: ${selected.replace(/\n/g, '\n    ')}\n`;
      const end = source.length;
      view.dispatch({
        changes:
          range.to === end
            ? [{ from: range.from, to: range.to, insert: reference + definition }]
            : [
                { from: range.from, to: range.to, insert: reference },
                { from: end, insert: definition },
              ],
        selection: { anchor: range.from + reference.length },
        scrollIntoView: true,
      });
      view.focus();
      return;
    }
    case 'removeHighlight':
      return removeHighlight(view);
    case 'highlight': {
      const before = options.highlightPair
        ? highlightOpening(options.highlightPair)
        : options.highlightColor
          ? `<mark data-color="${options.highlightColor}">`
          : '<mark>';
      if (!before) return;
      return wrapSelection(view, {
        before,
        after: '</mark>',
        placeholder: '高亮文字',
      });
    }
    case 'poem':
      return wrapSelection(view, {
        before: '\n\n{{< poem >}}\n\n',
        after: '\n\n{{< /poem >}}\n\n',
        placeholder: '诗歌正文',
      });
    case 'sidenote':
      return wrapSelection(view, {
        before: '\n\n{{< sidenote >}}\n',
        after: '\n{{< /sidenote >}}\n\n',
        placeholder: '边注内容',
      });
    case 'inlineCode':
      return wrapSelection(view, { before: '`', after: '`', placeholder: 'code' });
    case 'inlineMath':
      return wrapSelection(view, { before: '$', after: '$', placeholder: 'x' });
    case 'heading2':
      return setHeading(view, options.headingLevel ?? 2);
    case 'heading3':
      return setHeading(view, 3);
    case 'quote':
      return prefixLines(view, '> ', true);
    case 'bulletList':
      return prefixLines(view, '- ');
    case 'taskList':
      return prefixLines(view, '- [ ] ');
    case 'numberedList':
      return prefixLines(view, (index) => `${index + 1}. `);
    case 'link':
      return wrapSelection(view, { before: '[', after: '](https://)', placeholder: '链接文字' });
    case 'image':
      return insertBlock(view, '![图片说明](https://)\n', 2, 4);
    case 'codeBlock': {
      const language = options.language ?? 'text';
      if (!/^[a-z0-9+-]+$/i.test(language)) return;
      const selected = view.state.sliceDoc(
        view.state.selection.main.from,
        view.state.selection.main.to,
      );
      const fence = '`'.repeat(
        Math.max(3, ...Array.from(selected.matchAll(/`+/g), (match) => match[0].length + 1)),
      );
      return insertBlock(
        view,
        `\n\n${fence}${language}\n{{selection}}\n${fence}\n\n`,
        3 + fence.length + language.length,
        selected.length,
      );
    }
    case 'displayMath':
      return wrapSelection(view, { before: '\n\n$$\n', after: '\n$$\n\n', placeholder: 'x = y' });
    case 'table': {
      const bound = (value: number | undefined, fallback: number) =>
        Number.isFinite(value) ? Math.max(1, Math.min(8, Math.floor(value!))) : fallback;
      const columns = bound(options.columns, 3);
      const rows = bound(options.rows, 1);
      const row = (cells: string[]) => `| ${cells.join(' | ')} |\n`;
      return insertBlock(
        view,
        '\n\n' +
          row(Array.from({ length: columns }, (_, index) => `列${index + 1}`)) +
          row(Array(columns).fill('---')) +
          row(Array(columns).fill('内容')).repeat(rows) +
          '\n',
        4,
        2,
      );
    }
    case 'notice':
      return wrapSelection(view, {
        before: `\n\n{{< notice ${options.noticeType ?? 'note'} >}}\n\n`,
        after: '\n\n{{< /notice >}}\n\n',
        placeholder: '提示内容',
      });
  }
}

export const editorKeymap: Extension = keymap.of([
  { key: 'Mod-b', run: (view) => (runEditorCommand(view, 'bold'), true) },
  { key: 'Mod-i', run: (view) => (runEditorCommand(view, 'italic'), true) },
  { key: 'Mod-k', run: (view) => (runEditorCommand(view, 'link'), true) },
  { key: 'Mod-Shift-h', run: (view) => (runEditorCommand(view, 'highlight'), true) },
  { key: 'Mod-Shift-m', run: (view) => (runEditorCommand(view, 'displayMath'), true) },
  { key: 'Mod-Alt-2', run: (view) => (runEditorCommand(view, 'heading2'), true) },
  { key: 'Mod-Alt-3', run: (view) => (runEditorCommand(view, 'heading3'), true) },
]);
