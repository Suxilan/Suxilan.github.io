import { useRef, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
import type { Taxonomy } from '../types';

type Kind = keyof Taxonomy;
export type TaxonomyProposal = {
  kind: Kind;
  label: string;
  slug: string;
  affectedRoutes: string[];
};

export function TaxonomyPanel({
  onApplied,
}: {
  onApplied: (item: TaxonomyProposal) => Promise<void>;
}) {
  const [kind, setKind] = useState<Kind>('tags');
  const [label, setLabel] = useState('');
  const [slug, setSlug] = useState('');
  const [proposal, setProposal] = useState<TaxonomyProposal>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const invalidate = () => {
    setProposal(undefined);
    setMessage('');
  };

  const propose = async () => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      const next = await api<TaxonomyProposal>(
        '/api/taxonomy',
        jsonRequest('POST', { kind, label, slug, confirm: false }),
      );
      setProposal(next);
      setMessage('确认后写入项目词表，并选用于当前文章；不会发布文章。');
    } catch (error) {
      setProposal(undefined);
      setMessage(error instanceof Error ? error.message : 'Taxonomy proposal failed.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const apply = async () => {
    if (!proposal || locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await api('/api/taxonomy', jsonRequest('POST', { ...proposal, confirm: true }));
      await onApplied(proposal);
      setLabel('');
      setSlug('');
      setProposal(undefined);
      setMessage('已新增并选用。词表 src/data/taxonomy.ts 需随文章一起提交。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Taxonomy update failed.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <details class="tool-panel taxonomy-create">
      <summary>＋ 新增分类、系列或标签</summary>
      <div class="tool-panel__body">
        <p class="field-help">
          名称用于展示；URL 标识使用小写英文、数字与短横线。先检查，再确认写入。
        </p>
        <fieldset class="taxonomy-controls" disabled={busy}>
          <select
            aria-label="新增词条类型"
            value={kind}
            onChange={(event) => {
              setKind(event.currentTarget.value as Kind);
              invalidate();
            }}
          >
            <option value="categories">分类</option>
            <option value="series">系列</option>
            <option value="tags">标签</option>
          </select>
          <input
            aria-label="词条名称"
            placeholder="展示名称"
            value={label}
            onInput={(event) => {
              setLabel(event.currentTarget.value);
              invalidate();
            }}
          />
          <input
            placeholder="stable-slug"
            aria-label="词条 URL 标识"
            value={slug}
            onInput={(event) => {
              setSlug(event.currentTarget.value);
              invalidate();
            }}
          />
          <button class="secondary-button" disabled={!label || !slug} onClick={propose}>
            {busy ? '处理中…' : '检查新词条'}
          </button>
        </fieldset>
        {proposal && (
          <div class="proposal-box">
            <code>
              {proposal.label} → {proposal.slug}
            </code>
            <span>{proposal.affectedRoutes.join(', ')}</span>
            <button class="primary-button" disabled={busy} onClick={apply}>
              确认新增并选用
            </button>
          </div>
        )}
        {message && (
          <p class="tool-message" role="status" aria-label="词条检查结果">
            {message}
          </p>
        )}
      </div>
    </details>
  );
}
