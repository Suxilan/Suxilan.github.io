import { useEffect, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
type Audit = {
  id: string;
  path: string;
  title?: string;
  references?: string[];
  stagedAssets?: string[];
  confirmation: string;
  revision: string;
  deletionDiff?: string;
};
export function LifecyclePanel({
  id,
  studioOnly,
  onDeleted,
  runMutation,
  beforeInspect,
}: {
  id: string;
  studioOnly: boolean;
  onDeleted: (kind: 'draft' | 'content') => Promise<void>;
  runMutation: <T>(operation: () => Promise<T>) => Promise<T>;
  beforeInspect: () => Promise<void>;
}) {
  const [audit, setAudit] = useState<Audit>();
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    setAudit(undefined);
    setConfirmation('');
    setError('');
  }, [id]);
  async function inspect() {
    setPending(true);
    setError('');
    try {
      await beforeInspect();
      setAudit(
        await api<Audit>(studioOnly ? `/api/draft-delete-audit/${id}` : `/api/delete-audit/${id}`),
      );
      setConfirmation('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }
  return (
    <section class="lifecycle-card" aria-label="草稿管理">
      <h2>移除草稿</h2>
      <p>将本地草稿移入回收站，可随时恢复。线上文章和图床图片不受影响。</p>
      <p class="workflow-hint">
        {studioOnly
          ? '此草稿只保存在 Studio，本地暂存图片会一并保留。'
          : '项目中的正式稿不在此删除；仅支持尚未发布的仓库草稿。修改“草稿”选项也不会让线上文章自动下线。'}
      </p>
      {!audit && (
        <button class="secondary-button" disabled={pending} onClick={inspect}>
          {pending ? '正在检查…' : '检查移除范围'}
        </button>
      )}
      {audit && (
        <div class="delete-audit">
          <strong>{audit.title || id}</strong>
          <code>{audit.path}</code>
          <span>暂存图片：{audit.stagedAssets?.length || 0} 张；会随草稿保留在回收站。</span>
          {Boolean(audit.references?.length) && (
            <p role="alert">有站内引用，暂不能移除：{audit.references?.join('、')}</p>
          )}
          {audit.deletionDiff && (
            <details>
              <summary>查看将移除的本地内容</summary>
              <pre class="diff-view">{audit.deletionDiff}</pre>
            </details>
          )}
          <label>
            输入文章标识 <strong>{id}</strong> 确认
            <input
              aria-label="输入文章标识确认移除"
              value={confirmation}
              onInput={(e) => setConfirmation(e.currentTarget.value)}
              autoComplete="off"
            />
          </label>
          <div class="button-row">
            <button
              class="secondary-button"
              disabled={pending}
              onClick={() => {
                setAudit(undefined);
                setConfirmation('');
              }}
            >
              取消
            </button>
            <button
              class="danger-button"
              disabled={pending || confirmation !== id || Boolean(audit.references?.length)}
              onClick={async () => {
                setPending(true);
                setError('');
                try {
                  await runMutation(() =>
                    api(
                      studioOnly ? `/api/draft/${id}` : `/api/notes/${id}`,
                      jsonRequest('DELETE', {
                        confirmation: audit.confirmation,
                        revision: audit.revision,
                      }),
                    ),
                  );
                  await onDeleted(studioOnly ? 'draft' : 'content');
                } catch (e) {
                  setError(e instanceof Error ? e.message : String(e));
                } finally {
                  setPending(false);
                }
              }}
            >
              {pending ? '正在移入…' : '移入回收站'}
            </button>
          </div>
        </div>
      )}
      {error && (
        <div class="workflow-error">
          <p role="alert">{error}</p>
          <button class="secondary-button" disabled={pending} onClick={inspect}>
            重新检查范围
          </button>
        </div>
      )}
    </section>
  );
}
