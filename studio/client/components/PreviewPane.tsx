import { useEffect, useRef, useState } from 'preact/hooks';

export function PreviewPane({
  astroPort,
  revision,
  target,
  mode,
  viewport,
  compiling,
  stale,
  canCompile,
  onCompile,
  onMode,
  onViewport,
}: {
  astroPort: number;
  revision: string;
  target: string;
  mode: 'light' | 'dark';
  viewport: 'fit' | 'mobile' | 'tablet' | 'desktop';
  compiling: boolean;
  stale: boolean;
  canCompile: boolean;
  onCompile: () => void;
  onMode: (mode: 'light' | 'dark') => void;
  onViewport: (viewport: 'fit' | 'mobile' | 'tablet' | 'desktop') => void;
}) {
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
  return (
    <section class="preview-pane">
      <header class="pane-toolbar">
        <button
          class="primary-button compile-button"
          disabled={compiling || !canCompile}
          onClick={onCompile}
        >
          {compiling ? 'Compiling…' : 'Compile & review'}
        </button>
        <span class={`preview-state ${stale ? 'is-stale' : ''}`}>
          {!revision ? 'Not compiled' : stale ? 'Preview out of date' : 'Preview current'}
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
            Open preview ↗
          </a>
        )}
      </header>
      <div class="preview-stage" ref={stageRef}>
        {src ? (
          <div
            class="preview-frame"
            style={{ width: `${width * scale}px`, height: `${stageHeight}px` }}
          >
            <iframe
              key={`${src}:${reloadKey}`}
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
            <strong>Preview waits for compilation.</strong>
            <p>
              Drafts autosave independently. Compile with Ctrl/⌘+Enter to view the production
              Reader.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
