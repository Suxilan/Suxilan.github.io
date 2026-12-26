import { useEffect, useRef, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
import { stageImage } from '../stage-image';
import { articleImages } from '../../shared-assets';
import type { StudioDraft } from '../types';

type Connection = {
  available: boolean;
  uploadReady: boolean;
  verifiedPresets: string[];
  result: string;
};
type Marker = { planId: string; configName: string; remotePath: string };
type Result = { key: string; success: boolean; error?: string };
type Batch = {
  batchId: string;
  items: {
    key: string;
    url: string;
    urls: string[];
    reuse?: string;
    remotePath: string;
    metadata: {
      width: number;
      height: number;
      bytes: number;
      changed: boolean;
      exifPresent: boolean;
    };
  }[];
  failures: { url: string; error: string }[];
};
type Role = 'cover' | 'figures';
type Props = {
  draft: StudioDraft;
  publishing: boolean;
  onClose: () => void;
  onReview: () => void;
  onConnection: (value: Connection) => void;
  onLocate: (url: string) => void;
  onInsert: (role: Role, url: string) => void;
  onReplace: (oldUrl: string, url: string) => void;
  beforeCheck: () => Promise<void>;
  onUpload: (id: string) => Promise<Result[]>;
};
const labels = {
  local: '本地暂存',
  external: '外部链接',
  published: '已入图床',
  other: '其他路径',
};
const size = (n: number) =>
  n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : Math.ceil(n / 1024) + ' KB';
function origin(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url.split('/').pop();
  }
}
export function AssetPanel({
  draft,
  publishing,
  onClose,
  onReview,
  onConnection,
  onLocate,
  onInsert,
  onReplace,
  onUpload,
  beforeCheck,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [connection, setConnection] = useState<Connection>();
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const [batch, setBatch] = useState<Batch>(),
    [signature, setSignature] = useState('');
  const [lastBatch, setLastBatch] = useState<Batch>();
  const [progress, setProgress] = useState<string[]>([]),
    [results, setResults] = useState<Result[]>([]);
  const [strip, setStrip] = useState(true),
    [skip, setSkip] = useState<string[]>([]);
  const [role, setRole] = useState<Role>('figures'),
    [address, setAddress] = useState('');
  const images = articleImages(draft.body, draft.metadata.cover);
  const local = images.filter((i) => i.source === 'local');
  const external = images.filter((i) => i.source === 'external');
  const selected = external.filter((i) => !skip.includes(i.url)).map((i) => i.url);
  const count = local.length + selected.length;
  const fingerprint = JSON.stringify([draft.id, draft.body, draft.metadata, strip, selected]);
  const plan = signature === fingerprint ? batch : undefined;
  const writes = plan?.items.filter((i) => !i.reuse).length || 0;
  const ready = connection?.uploadReady || !writes;
  const pending = Boolean(busy);
  async function refresh() {
    const next = await api<Connection>('/api/assets/connection');
    setConnection(next);
    onConnection(next);
    return next;
  }
  useEffect(() => {
    dialog.current?.showModal();
    void refresh().catch(() => setError('连接检查失败，请刷新。'));
  }, []);
  async function run(label: string, action: () => Promise<void>) {
    if (pending) return;
    setBusy(label);
    setMessage('');
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : '图片处理失败，请重试。');
    } finally {
      setBusy('');
    }
  }
  function accept(file?: File, replace?: string, target = role) {
    if (!file) return;
    void run('正在暂存图片…', async () => {
      const asset = await stageImage(draft.id, file, target);
      if (replace) onReplace(replace, asset.url);
      else onInsert(target, asset.url);
      setMessage('已暂存到本地，尚未上传。');
    });
  }
  async function check() {
    setResults([]);
    setLastBatch(undefined);
    setProgress([]);
    setBatch(undefined);
    await beforeCheck();
    const next = await api<Batch>(
      '/api/assets/prepare-batch',
      jsonRequest('POST', { draft, stripMetadata: strip, external: selected }),
    );
    setBatch(next);
    setSignature(fingerprint);
    if (next.failures.length) setError('部分外链下载失败，请重新检查或取消对应的转存。');
    else setMessage('已检查 ' + next.items.length + ' 个文件。确认后只更新当前草稿。');
  }
  async function upload() {
    if (!plan) return;
    let polling = true;
    const timer = setInterval(
      () =>
        void api<string[]>('/api/assets/progress/' + plan.batchId)
          .then((p) => {
            if (polling && p.length) setProgress(p);
          })
          .catch(() => {}),
      500,
    );
    try {
      const done = await onUpload(plan.batchId);
      setLastBatch(plan);
      setResults(done);
      setProgress([]);
      const failed = done.filter((r) => !r.success);
      if (failed.length)
        setError(
          '已完成 ' +
            (done.length - failed.length) +
            ' 项，失败 ' +
            failed.length +
            ' 项。成功项已保存，重新检查只处理剩余图片。',
        );
      else setMessage('已完成 ' + done.length + ' 项，草稿链接已更新。文章尚未发布。');
      setBatch(undefined);
    } finally {
      polling = false;
      clearInterval(timer);
    }
  }
  return (
    <dialog
      ref={dialog}
      data-assets-panel
      class="publication-panel image-manager"
      aria-label="图片管理"
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onClose();
      }}
    >
      <div class="publication-panel__body">
        <header class="workflow-heading">
          <div>
            <span>
              {publishing ? '发布前检查 · ' : ''}
              {draft.metadata.title || draft.id}
            </span>
            <h2>
              图片管理 <small>{images.length}</small>
            </h2>
          </div>
          <button class="text-button" disabled={pending} onClick={onClose}>
            关闭
          </button>
        </header>
        <fieldset disabled={pending}>
          <div class="image-connection">
            <div>
              <strong>
                {!connection
                  ? '正在检查 PicList…'
                  : connection.uploadReady
                    ? '图床已连接'
                    : connection.available
                      ? 'PicList 已连接 · 首次验证'
                      : 'PicList 未连接'}
              </strong>
              <small>Suxilan/Cloud-Image-alpha · main</small>
            </div>
            <button
              class="text-button"
              onClick={() =>
                void run('检查连接…', async () => {
                  await refresh();
                })
              }
            >
              刷新
            </button>
            {connection && !connection.available && (
              <button
                class="secondary-button"
                onClick={() =>
                  void run('正在启动 PicList…', async () => {
                    await api('/api/assets/start', jsonRequest('POST', {}));
                    for (let i = 0; i < 10; i++) {
                      await new Promise((r) => setTimeout(r, 650));
                      if ((await refresh()).available) return;
                    }
                    throw new Error('请在 PicList 中检查本地服务是否已开启，再刷新连接。');
                  })
                }
              >
                启动 PicList
              </button>
            )}
            {connection?.available && !connection.uploadReady && !markers.length && (
              <button
                class="secondary-button"
                onClick={() =>
                  void run('准备验证清单…', async () => {
                    setMarkers(
                      await api<Marker[]>('/api/assets/check-presets', jsonRequest('POST', {})),
                    );
                  })
                }
              >
                检查预设
              </button>
            )}
          </div>
          {markers.length > 0 && (
            <section class="image-verify">
              <strong>首次验证 · 独立于文章图片</strong>
              <p>将向上方公开仓库各新增一张 8 × 8 的纯色 PNG。验证后保留测试文件。</p>
              {markers.map((m) => (
                <code key={m.planId}>
                  {m.configName} · {m.remotePath}
                </code>
              ))}
              <div class="button-row">
                <button class="secondary-button" onClick={() => setMarkers([])}>
                  取消验证
                </button>
                <button
                  class="primary-button"
                  onClick={() =>
                    void run('正在验证上传和公开链接…', async () => {
                      try {
                        await api(
                          '/api/assets/verify-presets',
                          jsonRequest('POST', { confirm: true, ids: markers.map((m) => m.planId) }),
                        );
                        setMessage('图床预设已验证。');
                      } finally {
                        setMarkers([]);
                        await refresh();
                      }
                    })
                  }
                >
                  确认上传 {markers.length} 张测试图
                </button>
              </div>
            </section>
          )}
          <div class="image-summary">
            <span>
              本地 {local.length}　外链 {external.length}　已入图床{' '}
              {images.filter((i) => i.source === 'published').length}
            </span>
            <details>
              <summary>＋ 添加图片</summary>
              <div class="image-add">
                <select
                  aria-label="图片用途"
                  value={role}
                  onChange={(e) => setRole(e.currentTarget.value as Role)}
                >
                  <option value="figures">正文插图</option>
                  <option value="cover">文章封面</option>
                </select>
                <label class="file-picker">
                  选择图片
                  <input
                    type="file"
                    aria-label="暂存图片"
                    accept="image/*"
                    onChange={(e) => accept(e.currentTarget.files?.[0])}
                  />
                </label>
                <div
                  class="asset-dropzone"
                  tabIndex={0}
                  onDrop={(e) => {
                    e.preventDefault();
                    accept(e.dataTransfer?.files[0]);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onPaste={(e) => {
                    if (e.clipboardData?.files.length) {
                      e.preventDefault();
                      accept(e.clipboardData.files[0]);
                    }
                  }}
                >
                  粘贴或拖入图片
                </div>
                <input
                  aria-label="导入外链图片"
                  placeholder="https://…"
                  value={address}
                  onInput={(e) => setAddress(e.currentTarget.value)}
                />
                <button
                  class="secondary-button"
                  disabled={!address.startsWith('https://')}
                  onClick={() =>
                    void run('正在下载…', async () => {
                      const asset = await api<{ url: string }>(
                        '/api/assets/fetch-external',
                        jsonRequest('POST', { id: draft.id, role, url: address }),
                      );
                      onInsert(role, asset.url);
                      setAddress('');
                    })
                  }
                >
                  下载并插入
                </button>
              </div>
            </details>
          </div>
          {!images.length && <p>正文粘贴图片或设置封面后，会在这里显示。</p>}
          {images.map(({ url, role, source }, index) => {
            const item = plan?.items.find((i) => i.urls.includes(url));
            const failure = plan?.failures.find((i) => i.url === url);
            const result = lastBatch?.items.find((i) => i.urls.includes(url));
            const problem = results.find((r) => r.key === result?.key)?.error;
            const preview = item?.url || url;
            return (
              <div class="image-entry" key={url}>
                <a href={source === 'other' ? undefined : preview} target="_blank" rel="noreferrer">
                  {source !== 'other' && (
                    <img
                      alt={role === 'cover' ? '文章封面' : '正文配图'}
                      referrerPolicy="no-referrer"
                      src={
                        preview.startsWith('/__studio/asset/staging/')
                          ? preview + '?thumbnail=1'
                          : preview
                      }
                      onError={(e) => {
                        if (e.currentTarget.getAttribute('src') !== preview)
                          e.currentTarget.src = preview;
                      }}
                      loading="lazy"
                    />
                  )}
                </a>
                <div>
                  <strong>
                    {role === 'cover'
                      ? '文章封面'
                      : '正文插图 ' + (index + (draft.metadata.cover ? 0 : 1))}
                  </strong>{' '}
                  · {labels[source]}
                  {role === 'cover' && (
                    <small>发布时为图床封面自动生成列表缩略图，文章保留原图。</small>
                  )}
                  <small>
                    {item
                      ? [
                          item.metadata.width + ' × ' + item.metadata.height,
                          size(item.metadata.bytes),
                          item.metadata.exifPresent
                            ? '保留原元数据，请核查隐私'
                            : item.metadata.changed
                              ? '脱敏副本'
                              : '原始字节',
                        ].join(' · ')
                      : origin(url)}
                  </small>
                  {item && (
                    <code>
                      {item.reuse ? '复用 · ' : item.urls[0] !== url ? '同图合并 · ' : ''}
                      {item.remotePath}
                    </code>
                  )}
                  {(failure || problem) && <small role="alert">{failure?.error || problem}</small>}
                  {source === 'external' && (
                    <label>
                      <input
                        type="checkbox"
                        checked={!skip.includes(url)}
                        onChange={(e) =>
                          setSkip(
                            e.currentTarget.checked
                              ? skip.filter((u) => u !== url)
                              : [...skip, url],
                          )
                        }
                      />{' '}
                      转存到图床
                    </label>
                  )}
                </div>
                <div class="image-tools">
                  {item && progress[plan!.items.indexOf(item)] && (
                    <strong>{progress[plan!.items.indexOf(item)]}</strong>
                  )}
                  <button class="text-button" onClick={() => onLocate(url)}>
                    定位
                  </button>
                  <label class="file-picker">
                    替换
                    <input
                      aria-label="替换图片"
                      type="file"
                      accept="image/*"
                      onChange={(e) => accept(e.currentTarget.files?.[0], url, role)}
                    />
                  </label>
                  <button
                    class="text-button"
                    onClick={() =>
                      void run('复制中…', async () => {
                        await navigator.clipboard.writeText(url);
                        setMessage('已复制当前引用地址。');
                      })
                    }
                  >
                    复制地址
                  </button>
                </div>
              </div>
            );
          })}
          {count > 0 && (
            <label class="image-privacy">
              <input
                type="checkbox"
                checked={strip}
                onChange={(e) => setStrip(e.currentTarget.checked)}
              />{' '}
              移除隐私元数据，保留本地原件。无需脱敏的图片不重新压缩。
            </label>
          )}
          {!!skip.filter((url) => external.some((i) => i.url === url)).length && (
            <p>未勾选的外链将继续使用原地址，访问依赖原站。</p>
          )}
        </fieldset>
        <footer class="image-footer">
          <div role="status" class={error ? 'image-error' : ''}>
            {busy ||
              error ||
              message ||
              (plan && !ready
                ? '连接并验证 PicList 后，可确认这份清单。'
                : count
                  ? '检查时仅在本机准备图片。'
                  : '当前没有待上传图片。')}
          </div>
          {!markers.length &&
            (count > 0 ? (
              !plan || plan.failures.length ? (
                <button
                  class="primary-button"
                  disabled={pending}
                  onClick={() => void run('正在检查图片与外链…', check)}
                >
                  {plan || results.length ? '重新检查剩余图片' : '检查待上传图片'}
                </button>
              ) : (
                <button
                  class="primary-button"
                  disabled={pending || !ready}
                  onClick={() => void run('正在处理图片…', upload)}
                >
                  {!ready
                    ? connection?.available
                      ? '需先验证 PicList 预设'
                      : '请先连接 PicList'
                    : writes
                      ? '确认上传 ' + writes + ' 张并替换链接'
                      : '确认复用并替换链接'}
                </button>
              )
            ) : publishing ? (
              <button class="primary-button" disabled={pending} onClick={onReview}>
                继续发布审阅
              </button>
            ) : (
              <button class="secondary-button" disabled={pending} onClick={onClose}>
                返回编辑
              </button>
            ))}
        </footer>
      </div>
    </dialog>
  );
}
