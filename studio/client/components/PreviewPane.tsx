import { LivePreview } from './LivePreview';
import type { StudioDraft } from '../types';
import type { EditorHandle } from '../editor/types';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

export function PreviewPane({
  draft,
  editor,
  astroPort,
  revision,
  target,
  mode,
  viewport,
  diagnostic,
  compiling,
  stale,
  canCompile,
  onCompile,
  onMode,
  onViewport,
  split,
}: {
  draft: StudioDraft;
  editor?: EditorHandle;
  astroPort: number;
  revision: string;
  target: string;
  mode: 'light' | 'dark';
  viewport: 'fit' | 'mobile' | 'tablet' | 'desktop';
  diagnostic: string;
  compiling: boolean;
  stale: boolean;
  canCompile: boolean;
  onCompile: () => void;
  onMode: (mode: 'light' | 'dark') => void;
  onViewport: (viewport: 'fit' | 'mobile' | 'tablet' | 'desktop') => void;
  split: boolean;
}) {
  const [frameError, setFrameError] = useState('');
  const [live, setLive] = useState(true);
  const [sync, setSync] = useState(true);
  useEffect(() => {
    if (compiling) setLive(false);
  }, [compiling]);
  const production = useRef<HTMLIFrameElement>(null);
  const scroll = useRef(0);
  const restoring = useRef(false);
  const busy = useRef(compiling);
  busy.current = compiling;
  useEffect(() => {
    scroll.current = 0;
  }, [target]);
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (
        event.source === production.current?.contentWindow &&
        event.origin === `http://127.0.0.1:${astroPort}` &&
        event.data?.type === 'studio-scroll' &&
        !busy.current &&
        !restoring.current
      )
        scroll.current = event.data.top;
      if (
        event.source === production.current?.contentWindow &&
        event.origin === `http://127.0.0.1:${astroPort}` &&
        event.data?.type === 'studio-restored'
      ) {
        restoring.current = false;
        setFrameError('');
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [astroPort]);
  const [availableWidth, setAvailableWidth] = useState(768);
  const [reloadKey, setReloadKey] = useState(0);
  const width =
    viewport === 'fit'
      ? Math.max(320, Math.floor(availableWidth))
      : viewport === 'mobile'
        ? 390
        : viewport === 'tablet'
          ? 768
          : 1440;
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [stageHeight, setStageHeight] = useState(800);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let animationFrame = 0;
    const update = (availableWidth: number, availableHeight: number) => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        setAvailableWidth(availableWidth);
        const nextScale = Math.min(1, Math.max(0.25, availableWidth / width));
        const nextHeight = Math.max(320, Math.floor(availableHeight));
        setScale((current) => (Math.abs(current - nextScale) < 0.001 ? current : nextScale));
        setStageHeight((current) => (current === nextHeight ? current : nextHeight));
      });
    };
    const observer = new ResizeObserver(([entry]) => {
      if (entry) update(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(stage);
    const bounds = stage.getBoundingClientRect();
    update(Math.max(0, bounds.width - 32), Math.max(0, bounds.height - 32));
    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [width]);
  const src = revision
    ? `http://127.0.0.1:${astroPort}/__studio/preview?slot=${encodeURIComponent(revision)}&target=${encodeURIComponent(target)}&mode=${mode}&expected=${encodeURIComponent(revision)}`
    : '';
  useLayoutEffect(() => {
    setFrameError('');
    if (!src || live) return;
    const timer = window.setTimeout(() => {
      if (restoring.current) setFrameError('阅读器未就绪，可点击「返回当前预览」重载。');
    }, 12000);
    restoring.current = true;
    return () => window.clearTimeout(timer);
  }, [src, live, reloadKey]);
  return (
    <section class="preview-pane">
      <header class="pane-toolbar">
        <div class="segmented">
          <button class={live ? 'is-active' : ''} onClick={() => setLive(true)}>
            Live Markdown
          </button>
          <button class={!live ? 'is-active' : ''} onClick={() => setLive(false)}>
            Production Reader
          </button>
        </div>
        <button
          class="primary-button compile-button"
          disabled={compiling || !canCompile}
          onClick={onCompile}
        >
          {compiling ? '编译中…' : '编译预览'}
        </button>
        <span class={`preview-state ${stale ? 'is-stale' : ''}`}>
          {compiling
            ? '正在编译'
            : diagnostic
              ? revision
                ? '保留上次预览'
                : '编译未完成'
              : !revision
                ? '尚未编译'
                : stale
                  ? '预览待更新'
                  : '预览已更新'}
        </span>
        <div class="segmented">
          {(['fit', 'mobile', 'tablet', 'desktop'] as const).map((item) => (
            <button class={viewport === item ? 'is-active' : ''} onClick={() => onViewport(item)}>
              {item}
            </button>
          ))}
        </div>
        <button class="mode-button" onClick={() => onMode(mode === 'light' ? 'dark' : 'light')}>
          {mode === 'light' ? 'Light' : 'Dark'}
        </button>
        {live && split && (
          <label class="live-sync">
            <input
              type="checkbox"
              checked={sync}
              onChange={(e) => setSync(e.currentTarget.checked)}
            />
            同步滚动
          </label>
        )}
        {src && (
          <button
            class="text-button"
            title="重新打开当前已编译版本，不丢失编辑内容"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            返回当前预览
          </button>
        )}
        {src && (
          <a class="text-button" href={src} target="_blank" rel="noreferrer">
            独立打开 ↗
          </a>
        )}
        {!live && (diagnostic || frameError) && (
          <p class="preview-diagnostic" role="alert">
            {diagnostic || frameError}
          </p>
        )}
      </header>
      <div class="preview-stage" ref={stageRef}>
        {live ? (
          <div
            class="preview-frame"
            style={{ width: `${width * scale}px`, height: `${stageHeight}px` }}
          >
            <LivePreview
              draft={draft}
              editor={editor}
              mode={mode}
              width={width}
              height={stageHeight}
              scale={scale}
              sync={sync && split}
            />
          </div>
        ) : src ? (
          <div
            class="preview-frame"
            style={{ width: `${width * scale}px`, height: `${stageHeight}px` }}
          >
            <iframe
              key={reloadKey}
              ref={production}
              onLoad={() => {
                restoring.current = true;
                production.current?.contentWindow?.postMessage(
                  { type: 'studio-restore-scroll', top: scroll.current },
                  `http://127.0.0.1:${astroPort}`,
                );
              }}
              title="Production Reader preview"
              src={src}
              style={{
                width: `${width}px`,
                height: `${stageHeight / scale}px`,
                transform: `scale(${scale})`,
              }}
            />
          </div>
        ) : (
          <div class="preview-awaiting">
            <span>Production Reader</span>
            <strong>编译后显示生产阅读器。</strong>
            <p>草稿会自动保存。按 Ctrl/⌘+Enter 或点击「编译预览」查看实际排版。</p>
          </div>
        )}
      </div>
    </section>
  );
}
