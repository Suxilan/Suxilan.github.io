import { useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
import { stageImage } from '../stage-image';
import { imageReferences, isOwnImage } from '../../shared-assets';
import type { StudioDraft } from '../types';
type Batch = {
  batchId: string;
  items: {
    key: string;
    url: string;
    role: string;
    remotePath: string;
    metadata: {
      width: number;
      height: number;
      bytes: number;
      exifPresent: boolean;
      sourceMetadataPresent: boolean;
    };
  }[];
};
export function AssetPanel({
  draft,
  uploadEnabled,
  onInsert,
  onReplace,
  onUpload,
}: {
  draft: StudioDraft;
  uploadEnabled: boolean;
  onInsert: (role: 'cover' | 'figures', url: string) => void;
  onReplace: (oldUrl: string, url: string) => void;
  onUpload: (id: string) => Promise<string>;
}) {
  const [role, setRole] = useState<'cover' | 'figures'>('figures');
  const [externalUrl, setExternalUrl] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [strip, setStrip] = useState(true),
    [batch, setBatch] = useState<Batch>(),
    [signature, setSignature] = useState('');
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const fingerprint = JSON.stringify([draft.id, draft.body, draft.metadata, strip]);
  const refs = [
    ...new Set([
      ...imageReferences(draft.body).map((r) => r.url),
      ...(draft.metadata.cover ? [draft.metadata.cover] : []),
    ]),
  ];
  const pending = refs.filter((url) => url.startsWith('/__studio/asset/'));
  const external = refs.filter((url) => url.startsWith('https://') && !isOwnImage(url));
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Image operation failed.');
    } finally {
      setBusy(false);
    }
  }
  function accept(file?: File) {
    if (file)
      void run(async () => {
        const result = await stageImage(draft.id, file, role);
        onInsert(role, result.url);
        setMessage('已暂存本地；尚未上传图床。');
      });
  }
  return (
    <details class="tool-panel" data-assets-panel>
      <summary>图片 · {pending.length} 待入图床</summary>
      <fieldset class="tool-panel__body" disabled={busy} style={{ border: 0, minWidth: 0 }}>
        <label>
          用途{' '}
          <select value={role} onChange={(e) => setRole(e.currentTarget.value as typeof role)}>
            <option value="figures">正文插图</option>
            <option value="cover">文章封面</option>
          </select>
        </label>
        <label class="file-picker">
          选择图片
          <input
            aria-label="暂存图片"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
            onChange={(e) => accept(e.currentTarget.files?.[0])}
          />
        </label>
        <div
          class="asset-dropzone"
          tabIndex={0}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            accept(e.dataTransfer?.files[0]);
          }}
          onPaste={(e) => {
            if (e.clipboardData?.files.length) {
              e.preventDefault();
              accept(e.clipboardData.files[0]);
            }
          }}
        >
          粘贴或拖入图片。正文插图插入当前光标位置。
        </div>
        <label>
          导入外链图片
          <input
            type="url"
            value={externalUrl}
            placeholder="https://…"
            onInput={(e) => setExternalUrl(e.currentTarget.value)}
          />
        </label>
        <button
          disabled={!externalUrl.startsWith('https://')}
          onClick={() =>
            void run(async () => {
              const result = await api<{ url: string }>(
                '/api/assets/fetch-external',
                jsonRequest('POST', { id: draft.id, role, url: externalUrl }),
              );
              onInsert(role, result.url);
              setExternalUrl('');
              setMessage('图片已暂存本地。');
            })
          }
        >
          下载并插入
        </button>
        {external.map((url) => (
          <div class="asset-plan">
            <label>
              <input
                type="checkbox"
                checked={selected.includes(url)}
                onChange={(e) =>
                  setSelected(
                    e.currentTarget.checked
                      ? [...selected, url]
                      : selected.filter((item) => item !== url),
                  )
                }
              />
              转存此图
            </label>
            <code>{url}</code>
            <button
              onClick={() =>
                void run(async () => {
                  const result = await api<{ url: string }>(
                    '/api/assets/fetch-external',
                    jsonRequest('POST', {
                      id: draft.id,
                      role: draft.metadata.cover === url ? 'cover' : 'figures',
                      url,
                    }),
                  );
                  onReplace(url, result.url);
                  setMessage('外链图片已下载到本地暂存区。');
                })
              }
            >
              下载并暂存此图
            </button>
          </div>
        ))}
        {external.length > 0 && (
          <button
            disabled={!selected.length}
            onClick={() =>
              void run(async () => {
                const failed: string[] = [];
                for (const url of selected.filter((url) => external.includes(url))) {
                  try {
                    const result = await api<{ url: string }>(
                      '/api/assets/fetch-external',
                      jsonRequest('POST', {
                        id: draft.id,
                        role: draft.metadata.cover === url ? 'cover' : 'figures',
                        url,
                      }),
                    );
                    onReplace(url, result.url);
                  } catch {
                    failed.push(url);
                  }
                }
                setSelected(failed);
                setMessage(
                  failed.length
                    ? `${failed.length} 张下载失败，原链接保留。`
                    : '所选图片已暂存，请检查上传清单。',
                );
              })
            }
          >
            暂存所选外链图片
          </button>
        )}
        <label>
          <input
            type="checkbox"
            checked={strip}
            onChange={(e) => setStrip(e.currentTarget.checked)}
          />
          上传副本去除 EXIF / GPS（保留本地原件）
        </label>
        <button
          disabled={!pending.length}
          onClick={() =>
            void run(async () => {
              const next = await api<Batch>(
                '/api/assets/prepare-batch',
                jsonRequest('POST', { draft, stripMetadata: strip }),
              );
              setBatch(next);
              setSignature(fingerprint);
              setMessage('清单已生成，未执行远端写入。');
            })
          }
        >
          检查待上传图片
        </button>
        {batch?.items.map((item) => (
          <div class="asset-plan">
            <img
              src={item.url}
              alt="待上传图片"
              style={{ maxWidth: '100%', maxHeight: '120px', objectFit: 'contain' }}
            />
            <strong>{item.role === 'cover' ? '封面' : '正文'}</strong>
            <code>{item.remotePath}</code>
            <span>
              {item.metadata.width} × {item.metadata.height} ·{' '}
              {Math.round(item.metadata.bytes / 1024)} KB
            </span>
            <span>
              {item.metadata.exifPresent
                ? '包含元数据：请核查隐私后再确认'
                : '上传副本无 EXIF / XMP'}
            </span>
          </div>
        ))}
        {batch && (
          <button
            class="primary-button"
            disabled={!uploadEnabled || !batch.items.length || signature !== fingerprint}
            onClick={() =>
              void run(async () => {
                setMessage(await onUpload(batch.batchId));
                setBatch(undefined);
              })
            }
          >
            {!uploadEnabled
              ? '需先验证 PicList 预设'
              : signature !== fingerprint
                ? '草稿已修改，请重新检查清单'
                : `确认上传上述 ${batch.items.length} 项并替换草稿链接`}
          </button>
        )}
        <p class="tool-message" role="status">
          {message}
        </p>
      </fieldset>
    </details>
  );
}
