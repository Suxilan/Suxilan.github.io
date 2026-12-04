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
    options.onMessage('Compiling through the production Reader…');
    try {
      const response = await options.enqueue(() =>
        api<{
          validation: Validation;
          previewRevision: string;
          previewReady: boolean;
          previewDiagnostic: string;
        }>(`/api/preview/${draft.id}`, jsonRequest('POST', draft)),
      );
      if (current.current?.id !== draft.id) return;
      if (fingerprint(current.current) === snapshot) options.onValidation(response.validation);
      if (response.previewReady) {
        setResult({ id: draft.id, revision: response.previewRevision, snapshot });
        options.onMessage('Preview compiled. Further edits do not refresh it.');
      } else options.onMessage(`Last successful preview retained: ${response.previewDiagnostic}`);
    } catch (error) {
      options.onMessage(
        `Last successful preview retained: ${error instanceof Error ? error.message : 'Compilation failed.'}`,
      );
    } finally {
      busy.current = false;
      setCompiling(false);
    }
  };
  return { revision, compiling, previewStale: stale, compilePreview: compile };
}
