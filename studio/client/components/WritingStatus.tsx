import { useMemo } from 'preact/hooks';
import { openSearchPanel } from '@codemirror/search';
import { undo, redo } from '@codemirror/commands';
import type { EditorHandle } from '../editor/types';

export function WritingStatus({
  body,
  line,
  column,
  selected,
  editor,
  fontSize,
  onFontSize,
}: {
  body: string;
  line: number;
  column: number;
  selected: number;
  editor?: EditorHandle;
  fontSize: number;
  onFontSize: (size: number) => void;
}) {
  const count = useMemo(() => Array.from(body.replace(/\s/g, '')).length, [body]);
  return (
    <div class="writing-status">
      <span title="当前光标位置">
        Ln {line}, Col {column}
      </span>
      <span>{selected ? `选中 ${selected}` : `${count.toLocaleString()} 字符`}</span>
      <div class="writing-status__actions">
        <button
          title="撤销 Ctrl/⌘+Z"
          disabled={!editor}
          onClick={() => {
            if (editor) {
              undo(editor.view);
              editor.focus();
            }
          }}
        >
          ↶
        </button>
        <button
          title="重做 Ctrl/⌘+Shift+Z"
          disabled={!editor}
          onClick={() => {
            if (editor) {
              redo(editor.view);
              editor.focus();
            }
          }}
        >
          ↷
        </button>
        <button onClick={() => editor && openSearchPanel(editor.view)} disabled={!editor}>
          查找 / 替换
        </button>
        <label>
          字号{' '}
          <select
            aria-label="编辑字号"
            value={fontSize}
            onChange={(event) => onFontSize(Number(event.currentTarget.value))}
          >
            {[12, 14, 15, 16, 18, 20, 22].map((size) => (
              <option value={size}>{size}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
