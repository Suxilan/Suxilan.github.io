import type { StudioMetadata, Taxonomy } from '../types';
import { TaxonomyPanel, type TaxonomyProposal } from './TaxonomyPanel';
import { useState } from 'preact/hooks';

const kinds = ['technical-note', 'paper-reading', 'essay', 'photo-journal'] as const;
const resourceKinds = [
  'paper',
  'code',
  'repository',
  'project',
  'demo',
  'dataset',
  'website',
] as const;

export function MetadataForm({
  id,
  onStageCover,
  value,
  taxonomy,
  onChange,
  onTaxonomyApplied,
}: {
  id: string;
  onStageCover: (file: File) => Promise<void>;
  value: StudioMetadata;
  taxonomy: Taxonomy;
  onChange: (value: StudioMetadata) => void;
  onTaxonomyApplied: (item: TaxonomyProposal) => Promise<void>;
}) {
  const [tagQuery, setTagQuery] = useState('');
  const set = (key: keyof StudioMetadata, next: unknown) => onChange({ ...value, [key]: next });
  const toggleTag = (tag: string) =>
    set(
      'tags',
      value.tags.includes(tag) ? value.tags.filter((item) => item !== tag) : [...value.tags, tag],
    );

  return (
    <div class="metadata-form">
      <div class="metadata-heading field--wide">
        <h2>文章设置</h2>
        <p>修改自动保存为本地草稿。写入项目与上线发布是独立操作。</p>
      </div>
      <div class="field field--wide metadata-identifier">
        <span>文章标识（slug）</span>
        <code>{id}</code>
        <p class="field-help">
          网址为 <code>/notes/{id}/</code>
          。标识在新建草稿时确定，创建后不能在这里修改；如需更换，请删除本地草稿后重新创建。
        </p>
      </div>
      <label class="field field--wide">
        <span>标题</span>
        <input value={value.title} onInput={(event) => set('title', event.currentTarget.value)} />
      </label>
      <label class="field field--wide">
        <span>摘要</span>
        <textarea
          rows={2}
          value={value.summary || value.description || ''}
          onInput={(event) => set('summary', event.currentTarget.value)}
        />
      </label>
      <label class="field">
        <span>内容类型</span>
        <select
          value={value.kind || ''}
          onChange={(event) => set('kind', event.currentTarget.value)}
        >
          <option value="">未指定</option>
          {kinds.map((kind) => (
            <option value={kind}>{kind}</option>
          ))}
        </select>
      </label>
      <label class="field">
        <span>日期</span>
        <input
          type="datetime-local"
          value={value.date ? String(value.date).slice(0, 16) : ''}
          onInput={(event) => set('date', event.currentTarget.value || undefined)}
        />
      </label>
      <label class="field">
        <span>分类</span>
        <select
          value={value.category || ''}
          onChange={(event) => set('category', event.currentTarget.value || undefined)}
        >
          <option value="">无</option>
          {taxonomy.categories.map((item) => (
            <option value={item.label}>{item.label}</option>
          ))}
        </select>
      </label>
      <label class="field">
        <span>系列</span>
        <select
          value={value.series || ''}
          onChange={(event) => set('series', event.currentTarget.value || undefined)}
        >
          <option value="">无</option>
          {taxonomy.series.map((item) => (
            <option value={item.label}>{item.label}</option>
          ))}
        </select>
      </label>
      <div class="field field--wide">
        <span>标签</span>
        <input
          aria-label="筛选标签"
          placeholder="搜索已有标签…"
          value={tagQuery}
          onInput={(event) => setTagQuery(event.currentTarget.value)}
        />
        <div class="choice-list">
          {taxonomy.tags
            .filter(
              (item) =>
                value.tags.includes(item.label) ||
                item.label.toLowerCase().includes(tagQuery.toLowerCase()),
            )
            .map((item) => (
              <button
                type="button"
                class={value.tags.includes(item.label) ? 'choice is-selected' : 'choice'}
                aria-pressed={value.tags.includes(item.label)}
                onClick={() => toggleTag(item.label)}
              >
                {item.label}
              </button>
            ))}
        </div>
      </div>
      <div class="field--wide">
        <TaxonomyPanel onApplied={onTaxonomyApplied} />
      </div>
      <label class="field field--wide">
        <span>封面地址 · 支持粘贴 / 拖入图片</span>
        <div
          class="asset-dropzone"
          tabIndex={0}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer?.files[0];
            if (f) void onStageCover(f);
          }}
          onPaste={(e) => {
            const f = e.clipboardData?.files[0];
            if (f) {
              e.preventDefault();
              void onStageCover(f);
            }
          }}
        >
          选择、拖入或粘贴封面
          <span class="file-picker">
            选择封面
            <input
              aria-label="暂存封面"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0];
                if (f) void onStageCover(f);
              }}
            />
          </span>
        </div>
        <input
          value={value.cover || ''}
          onInput={(event) => set('cover', event.currentTarget.value || undefined)}
        />
        {value.cover && (
          <img class="cover-preview" src={value.cover} alt={value.coverAlt || '封面预览'} />
        )}
      </label>
      <label class="field field--wide">
        <span>封面说明</span>
        <input
          value={value.coverAlt || ''}
          onInput={(event) => set('coverAlt', event.currentTarget.value || undefined)}
        />
      </label>
      <div class="resource-editor field--wide">
        <div class="field-heading">
          <span>外部资源</span>
          <button
            type="button"
            class="text-button"
            onClick={() =>
              set('resources', [...value.resources, { label: '', href: '', kind: 'website' }])
            }
          >
            + Add
          </button>
        </div>
        {value.resources.map((resource, index) => (
          <div class="resource-row" key={index}>
            <select
              value={resource.kind}
              onChange={(event) => {
                const resources = [...value.resources];
                resources[index] = {
                  ...resource,
                  kind: event.currentTarget.value as typeof resource.kind,
                };
                set('resources', resources);
              }}
            >
              {resourceKinds.map((kind) => (
                <option value={kind}>{kind}</option>
              ))}
            </select>
            <input
              aria-label="Resource label"
              placeholder="Label"
              value={resource.label}
              onInput={(event) => {
                const resources = [...value.resources];
                resources[index] = { ...resource, label: event.currentTarget.value };
                set('resources', resources);
              }}
            />
            <input
              aria-label="Resource URL"
              placeholder="https://"
              value={resource.href}
              onInput={(event) => {
                const resources = [...value.resources];
                resources[index] = { ...resource, href: event.currentTarget.value };
                set('resources', resources);
              }}
            />
            <button
              type="button"
              class="icon-button"
              aria-label="Remove resource"
              onClick={() =>
                set(
                  'resources',
                  value.resources.filter((_, itemIndex) => itemIndex !== index),
                )
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div class="toggle-row field--wide">
        <label>
          <input
            type="checkbox"
            checked={value.featured}
            onChange={(event) => set('featured', event.currentTarget.checked)}
          />{' '}
          Featured
        </label>
        <label>
          <input
            type="checkbox"
            checked={value.draft}
            onChange={(event) => set('draft', event.currentTarget.checked)}
          />{' '}
          Draft
        </label>
      </div>
    </div>
  );
}
