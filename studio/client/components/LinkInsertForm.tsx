import { useState } from 'preact/hooks';
import type { EditorHandle } from '../editor/types';
import { validInsertionUrl } from '../editor/links';

/** URL entry is UI-only; insertion is a single undoable source transaction. */
export function LinkInsertForm({
  editor,
  image,
  onClose,
}: {
  editor: EditorHandle;
  image: boolean;
  onClose: () => void;
}) {
  const [range] = useState(() => editor.view.state.selection.main);
  const [source] = useState(() => editor.view.state.doc.toString());
  const [label, setLabel] = useState(() => editor.view.state.sliceDoc(range.from, range.to));
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  return (
    <form
      class="insert-form"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
          editor.focus();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (editor.view.state.doc.toString() !== source) {
          setError('正文已变化，请取消并重新选择插入位置。');
          return;
        }
        const value = url.trim();
        if (!validInsertionUrl(value)) {
          setError('请输入 http(s) 地址或站内相对路径。');
          return;
        }
        const text = label.replace(/[\r\n]/g, ' ').replace(/[\\[\]]/g, '\\$&');
        const markdown = `${image ? '!' : ''}[${text}](<${value}>)`;
        // Reader figures are standalone blocks; do not glue an inserted figure to prose.
        const insert = image ? `\n\n${markdown}\n\n` : markdown;
        editor.view.dispatch({
          changes: { from: range.from, to: range.to, insert },
          selection: { anchor: range.from + insert.length },
          scrollIntoView: true,
        });
        onClose();
        editor.focus();
      }}
    >
      <label>
        {image ? '图片 URL' : '链接地址'}
        <input
          autoFocus
          required
          value={url}
          onInput={(event) => setUrl(event.currentTarget.value)}
        />
      </label>
      {image && (
        <small class="field-help">插入后点击编译查看正式效果；不会上传或下载图片。Esc 取消。</small>
      )}
      <label>
        {image ? '图片说明（alt）' : '链接文字'}
        <input value={label} onInput={(event) => setLabel(event.currentTarget.value)} />
      </label>
      {error && <span role="alert">{error}</span>}
      <button type="submit" class="primary-button">
        插入
      </button>
      <button type="button" class="secondary-button" onClick={onClose}>
        取消
      </button>
    </form>
  );
}
