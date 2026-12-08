import { markdown } from '@codemirror/lang-markdown';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { searchKeymap } from '@codemirror/search';
import { Annotation, EditorState, Transaction } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, redo } from '@codemirror/commands';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { editorKeymap, runEditorCommand } from '../editor/commands';
import type { EditorHandle } from '../editor/types';

const externalUpdate = Annotation.define<boolean>();

export function MarkdownEditor({
  value,
  onChange,
  onReady,
  onCursor,
  onStage,
  onError,
  readOnly = false,
}: {
  onStage?: (file: File) => Promise<string>;
  onError?: (message: string) => void;
  readOnly?: boolean;
  value: string;
  onChange: (value: string) => void;
  onReady: (handle?: EditorHandle) => void;
  onCursor?: (position: { line: number; column: number; selected: number }) => void;
}) {
  const stageHandler = useRef(onStage);
  stageHandler.current = onStage;
  const errorHandler = useRef(onError);
  errorHandler.current = onError;
  const locked = useRef(readOnly);
  locked.current = readOnly;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>();
  const changeHandler = useRef(onChange);
  changeHandler.current = onChange;
  const cursorHandler = useRef(onCursor);
  cursorHandler.current = onCursor;

  const pendingImages = useRef(new Map<string, { from: number; to: number }>());
  async function insertImages(files: File[], editor: EditorView) {
    const items = files.map((file) => {
      const key = crypto.randomUUID();
      const selection = editor.state.selection.main;
      pendingImages.current.set(key, { from: selection.from, to: selection.to });
      return { key, file };
    });
    for (const { key, file } of items) {
      try {
        const url = await stageHandler.current!(file);
        const selection = pendingImages.current.get(key);
        pendingImages.current.delete(key);
        if (view.current !== editor || !selection) continue;
        editor.dispatch({
          changes: { from: selection.from, to: selection.to, insert: '![图片说明](' + url + ')' },
          userEvent: 'input.image',
        });
      } catch (error) {
        pendingImages.current.delete(key);
        errorHandler.current?.(error instanceof Error ? error.message : 'Image staging failed.');
      }
    }
  }
  useEffect(() => {
    if (!host.current) return;
    const state = EditorState.create({
      doc: value,
      extensions: [
        EditorState.changeFilter.of(
          (tr) => Boolean(tr.annotation(externalUpdate)) || !locked.current,
        ),
        EditorView.domEventHandlers({
          paste: (event, editor) => {
            const files = [...(event.clipboardData?.files || [])].filter((file) =>
              file.type.startsWith('image/'),
            );
            if (!files.length || !stageHandler.current || locked.current) return false;
            event.preventDefault();
            void insertImages(files, editor);
            return true;
          },
          drop: (event, editor) => {
            const files = [...(event.dataTransfer?.files || [])].filter((file) =>
              file.type.startsWith('image/'),
            );
            if (!files.length || !stageHandler.current || locked.current) return false;
            event.preventDefault();
            const position = editor.posAtCoords({ x: event.clientX, y: event.clientY });
            if (position !== null) editor.dispatch({ selection: { anchor: position } });
            void insertImages(files, editor);
            return true;
          },
          dragover: (event) => {
            if (event.dataTransfer?.types.includes('Files')) {
              event.preventDefault();
              return true;
            }
            return false;
          },
        }),
        lineNumbers(),
        history(),
        markdown(),
        syntaxHighlighting(defaultHighlightStyle),
        editorKeymap,
        keymap.of([
          { key: 'Mod-Shift-z', run: redo },
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
          indentWithTab,
        ]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.transactions.some((tr) => tr.isUserEvent('undo')))
            pendingImages.current.clear();
          else if (update.docChanged)
            for (const position of pendingImages.current.values()) {
              position.from = update.changes.mapPos(position.from, 1);
              position.to = update.changes.mapPos(position.to, 1);
            }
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
      pendingImages.current.clear();
      onReady(undefined);
      view.current?.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    const current = view.current?.state.doc.toString();
    if (view.current && current !== value) {
      let from = 0;
      const previous = current || '';
      while (from < previous.length && from < value.length && previous[from] === value[from])
        from++;
      let end = previous.length,
        nextEnd = value.length;
      while (end > from && nextEnd > from && previous[end - 1] === value[nextEnd - 1]) {
        end--;
        nextEnd--;
      }
      view.current.dispatch({
        changes: { from, to: end, insert: value.slice(from, nextEnd) },
        annotations: [externalUpdate.of(true), Transaction.addToHistory.of(false)],
      });
    }
  }, [value]);

  return <div class="markdown-editor markdown-editor--source" ref={host} />;
}
