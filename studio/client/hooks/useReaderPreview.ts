import { useRef, useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';
import type { StudioDraft } from '../types';

type Validation = { valid: boolean; issues: string[] };
const fingerprint = (draft?: StudioDraft) =>
  draft ? JSON.stringify({ id: draft.id, metadata: draft.metadata, body: draft.body }) : '';

/** Only the production compiler owns preview output. Autosave never changes its revision. */
export function useReaderPreview(
  draft: StudioDraft | undefined,
  options: {
    enqueue: <T>(operation: () => Promise<T>) => Promise<T>;
    onValidation: (value: Validation) => void;
    onMessage: (value: string) => void;
  },
) {
  const [result, setResult] = useState({ id: '', revision: '', snapshot: '' });
  const [failure, setFailure] = useState({ id: '', detail: '' });
  const [compiling, setCompiling] = useState(false);
  const current = useRef(draft);
  current.current = draft;
  const busy = useRef(false);
  const revision = result.id === draft?.id ? result.revision : '';
  const stale = Boolean(revision && result.snapshot !== fingerprint(draft));

  const compile = async () => {
    if (!draft || busy.current) return;
    const snapshot = fingerprint(draft);
    busy.current = true;
    setCompiling(true);
    setFailure({ id: '', detail: '' });
    options.onMessage('正在编译阅读器预览…');
    const report = (detail: string) => {
      if (current.current?.id !== draft.id) return;
      setFailure({ id: draft.id, detail });
      options.onMessage(revision ? '编译失败，保留上次预览。' : '首次编译未完成，请查看预览区。');
    };
    try {
      const response = await options.enqueue(() =>
        api<{
          validation: Validation;
          previewRevision: string;
          previewReady: boolean;
          previewDiagnostic: string;
        }>(`/api/preview/${draft.id}`, {
          ...jsonRequest('POST', draft),
          signal: AbortSignal.timeout(22000),
        }),
      );
      if (current.current?.id !== draft.id) return;
      if (fingerprint(current.current) === snapshot) options.onValidation(response.validation);
      if (response.previewReady) {
        setResult({ id: draft.id, revision: response.previewRevision, snapshot });
        options.onMessage('已编译，继续编辑后可重新生成预览。');
      } else report(response.previewDiagnostic);
    } catch (error) {
      report(
        error instanceof Error && error.name !== 'TimeoutError'
          ? error.message
          : '编译请求超时，请重试。',
      );
    } finally {
      busy.current = false;
      setCompiling(false);
    }
  };
  return {
    revision,
    diagnostic: failure.id === draft?.id ? failure.detail : '',
    compiling,
    previewStale: stale,
    compilePreview: compile,
  };
}
