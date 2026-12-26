import { createPortal } from 'preact/compat';
import { useRef, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
type Item = { receipt: string; id: string; title: string; createdAt: string };
export function TrashPanel({ onRestored }: { onRestored: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  async function load() {
    setItems(await api<Item[]>('/api/trash'));
  }
  return (
    <>
      <button
        class="text-button"
        onClick={async () => {
          dialog.current?.showModal();
          setPending(true);
          setMessage('');
          try {
            await load();
          } catch (e) {
            setMessage(String(e));
          } finally {
            setPending(false);
          }
        }}
      >
        回收站
      </button>
      {createPortal(
        <dialog ref={dialog} class="publication-panel" aria-label="本地回收站">
          <div class="publication-panel__body">
            <header class="workflow-heading">
              <div>
                <span>文章管理</span>
                <h2>本地回收站</h2>
              </div>
              <button class="text-button" onClick={() => dialog.current?.close()}>
                关闭
              </button>
            </header>
            <p>恢复草稿及其本地暂存图片；不会覆盖同名内容，也不会触发上线。</p>
            {pending && <p role="status">正在处理…</p>}
            {!pending && !items.length && <p class="workflow-empty">回收站为空。</p>}
            <ul class="trash-list">
              {items.map((item) => (
                <li key={item.receipt}>
                  <div>
                    <strong>{item.title || item.id}</strong>
                    <span>
                      {item.id} · {new Date(item.createdAt).toLocaleString('zh-CN')}
                    </span>
                  </div>
                  <button
                    class="secondary-button"
                    disabled={pending}
                    onClick={async () => {
                      setPending(true);
                      try {
                        await api(
                          '/api/trash/restore',
                          jsonRequest('POST', { receipt: item.receipt }),
                        );
                        await load();
                        await onRestored();
                        setMessage(`已恢复「${item.title || item.id}」，可在文章库重新打开。`);
                      } catch (e) {
                        setMessage(e instanceof Error ? e.message : String(e));
                      } finally {
                        setPending(false);
                      }
                    }}
                  >
                    恢复草稿
                  </button>
                </li>
              ))}
            </ul>
            {message && <p role="status">{message}</p>}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
