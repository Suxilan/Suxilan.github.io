import { markdown } from '@codemirror/lang-markdown';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { searchKeymap } from '@codemirror/search';
import { Annotation, EditorState, Transaction } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { editorKeymap, runEditorCommand } from '../editor/commands';
import type { EditorHandle } from '../editor/types';

const externalUpdate = Annotation.define<boolean>();

export function MarkdownEditor({
  value,
  onChange,
  onReady,
  onCursor,
}: {
  value: string;
  onChange: (value: string) => void;
  onReady: (handle?: EditorHandle) => void;
  onCursor?: (position: { line: number; column: number; selected: number }) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>();
  const changeHandler = useRef(onChange);
  changeHandler.current = onChange;
  const cursorHandler = useRef(onCursor);
  cursorHandler.current = onCursor;

  useEffect(() => {
    if (!host.current) return;
    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        history(),
        markdown(),
        syntaxHighlighting(defaultHighlightStyle),
        editorKeymap,
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged || update.selectionSet) {
            const range = update.state.selection.main;
            const line = update.state.doc.lineAt(range.head);
            cursorHandler.current?.({
              line: line.number,
              column: range.head - line.from + 1,
              selected: range.to - range.from,
            });
          }
          if (
            update.docChanged &&
            !update.transactions.some((transaction) => transaction.annotation(externalUpdate))
          )
            changeHandler.current(update.state.doc.toString());
        }),
        EditorView.theme({
          '&': { height: '100%', background: 'transparent' },
          '.cm-scroller': { lineHeight: '1.72' },
          '.cm-content': { padding: '24px 20px 100px' },
          '.cm-gutters': { background: 'transparent', border: 'none', color: '#8d918a' },
          '&.cm-focused': { outline: 'none' },
        }),
      ],
    });
    view.current = new EditorView({ state, parent: host.current });
    cursorHandler.current?.({ line: 1, column: 1, selected: 0 });
    onReady({
      view: view.current,
      run: (command, options) => view.current && runEditorCommand(view.current, command, options),
      focus: () => view.current?.focus(),
    });
    return () => {
      onReady(undefined);
      view.current?.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    const current = view.current?.state.doc.toString();
    if (view.current && current !== value) {
      view.current.dispatch({
        changes: { from: 0, to: current?.length || 0, insert: value },
        annotations: [externalUpdate.of(true), Transaction.addToHistory.of(false)],
      });
    }
  }, [value]);

  return <div class="markdown-editor markdown-editor--source" ref={host} />;
}
