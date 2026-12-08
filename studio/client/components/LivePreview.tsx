import { useEffect, useRef, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
import type { StudioDraft } from '../types';
import type { EditorHandle } from '../editor/types';
import tokens from '../../../src/styles/tokens.css?url';
import shell from '../../../src/styles/reading-shell.css?url';
import prose from '../../../src/styles/reading-prose.css?url';
import units from '../../../src/styles/reading-units.css?url';
import katex from 'katex/dist/katex.min.css?url';
const documentShell = `<!doctype html><html><head><meta charset="utf-8">${[tokens, shell, prose, units, katex].map((url) => `<link rel="stylesheet" href="${url}">`).join('')}<style>body{margin:0}.note-reader{box-sizing:border-box;padding:24px;min-height:100vh;min-width:0}.live-article{box-sizing:border-box;width:100%;max-width:46rem;min-width:0;margin:auto}#live-body{min-width:0}.katex-display,pre{max-width:100%;overflow-x:auto}img{max-width:100%;height:auto}h1{font:600 1.7rem/1.3 system-ui}</style></head><body><main class="note-reader"><article class="live-article"><h1 id="live-title"></h1><div id="live-body" class="note-content"></div></article></main></body></html>`;
export function LivePreview({
  draft,
  mode,
  editor,
  width,
  height,
  scale,
  sync,
}: {
  draft: StudioDraft;
  mode: string;
  editor?: EditorHandle;
  width: number;
  height: number;
  scale: number;
  sync: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(0),
    [html, setHtml] = useState(''),
    [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      void api<{ html: string }>('/api/preview-live', jsonRequest('POST', { body: draft.body }))
        .then((result) => {
          if (active) {
            setHtml(result.html);
            setError('');
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft.id, draft.body]);
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const content = doc.getElementById('live-body');
    if (!content) return;
    const scroll = doc.scrollingElement?.scrollTop || 0;
    if (content.innerHTML !== html) content.innerHTML = html;
    doc.getElementById('live-title')!.textContent = draft.metadata.title;
    doc.documentElement.dataset.mode = mode;
    doc.querySelector<HTMLElement>('.note-reader')!.dataset.kind = draft.metadata.kind || '';
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = scroll;
  }, [html, ready, mode, draft.metadata.title, draft.metadata.kind]);
  useEffect(() => {
    const source = editor?.view.scrollDOM,
      win = frame.current?.contentWindow;
    if (!sync || !source || !win) return;
    let until = 0;
    const transfer = (from: Element, to: Element) => {
      if (performance.now() < until) return;
      until = performance.now() + 100;
      to.scrollTop =
        (from.scrollTop / Math.max(1, from.scrollHeight - from.clientHeight)) *
        Math.max(0, to.scrollHeight - to.clientHeight);
    };
    const fromEditor = () => {
      const dest = win.document.scrollingElement;
      if (dest) transfer(source, dest);
    };
    const fromPreview = () => {
      const origin = win.document.scrollingElement;
      if (origin) transfer(origin, source);
    };
    source.addEventListener('scroll', fromEditor, { passive: true });
    win.addEventListener('scroll', fromPreview, { passive: true });
    return () => {
      source.removeEventListener('scroll', fromEditor);
      win.removeEventListener('scroll', fromPreview);
    };
  }, [editor, ready, sync]);
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <iframe
        ref={frame}
        title="Live Markdown preview"
        sandbox="allow-same-origin"
        srcDoc={documentShell}
        onLoad={() => setReady((n) => n + 1)}
        style={{
          width: `${width}px`,
          height: `${Math.max(100, height) / scale}px`,
          transform: `scale(${scale})`,
        }}
      />
    </>
  );
}
