import { describe, expect, it } from 'vitest';
import { EditorSelection, EditorState, type TransactionSpec } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { runEditorCommand } from '../client/editor/commands';

function editor(doc: string, ranges = [EditorSelection.range(0, doc.length)]) {
  const view = {
    state: EditorState.create({
      doc,
      selection: EditorSelection.create(ranges),
      extensions: [EditorState.allowMultipleSelections.of(true)],
    }),
    dispatch(spec: TransactionSpec) {
      this.state = this.state.update(spec).state;
    },
    focus() {},
  };
  return view as unknown as EditorView;
}

describe('source commands', () => {
  it('preserves selected text in each highlight color', () => {
    for (const highlightColor of ['yellow', 'green', 'blue', 'pink', 'purple'] as const) {
      const view = editor('重要公式 $x$');
      runEditorCommand(view, 'highlight', { highlightColor });
      expect(view.state.doc.toString()).toBe(
        `<mark data-color="${highlightColor}">重要公式 $x$</mark>`,
      );
    }
  });
  it('inserts all Reader Notice variants', () => {
    for (const noticeType of ['note', 'info', 'tip', 'warning', 'danger'] as const) {
      const view = editor('保留正文');
      runEditorCommand(view, 'notice', { noticeType });
      expect(view.state.doc.toString()).toBe(
        `\n\n{{< notice ${noticeType} >}}\n\n保留正文\n\n{{< /notice >}}\n\n`,
      );
    }
  });
  it('uses language-specific fences without closing on selected backticks', () => {
    const view = editor('print("```")');
    runEditorCommand(view, 'codeBlock', { language: 'python' });
    expect(view.state.doc.toString()).toBe('\n\n````python\nprint("```")\n````\n\n');
    const range = view.state.selection.main;
    expect(view.state.sliceDoc(range.from, range.to)).toBe('print("```")');
  });
  it('creates requested table dimensions separated from surrounding prose', () => {
    const view = editor('');
    runEditorCommand(view, 'table', { columns: 2, rows: 3 });
    expect(view.state.doc.toString()).toBe(
      '\n\n| 列1 | 列2 |\n| --- | --- |\n| 内容 | 内容 |\n| 内容 | 内容 |\n| 内容 | 内容 |\n\n',
    );
  });
  it('changes and removes heading levels without replacing text', () => {
    const view = editor('## 标题');
    runEditorCommand(view, 'heading2', { headingLevel: 4 });
    expect(view.state.doc.toString()).toBe('#### 标题');
    runEditorCommand(view, 'heading2', { headingLevel: 0 });
    expect(view.state.doc.toString()).toBe('标题');
  });
  it('wraps selected math without adding a sample equation', () => {
    const view = editor('E=mc^2');
    runEditorCommand(view, 'displayMath');
    expect(view.state.doc.toString()).toBe('\n\n$$\nE=mc^2\n$$\n\n');
  });
  it('keeps Notice selection intact', () => {
    const view = editor('真实内容');
    runEditorCommand(view, 'notice');
    expect(view.state.doc.toString()).toBe(
      '\n\n{{< notice note >}}\n\n真实内容\n\n{{< /notice >}}\n\n',
    );
  });
  it('maps multiple selections after earlier insertions', () => {
    const view = editor('alpha beta', [EditorSelection.range(0, 5), EditorSelection.range(6, 10)]);
    runEditorCommand(view, 'bold');
    expect(view.state.doc.toString()).toBe('**alpha** **beta**');
    expect(
      view.state.selection.ranges.map((range) => view.state.sliceDoc(range.from, range.to)),
    ).toEqual(['alpha', 'beta']);
  });
});
