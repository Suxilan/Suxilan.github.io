import { useCallback, useRef } from 'preact/hooks';
import { api, jsonRequest } from '../api';
import type { StudioDraft } from '../types';

/** Draft saves and compiler snapshots share one queue: an older snapshot cannot win a race. */
export function useDraftStorage() {
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T>(operation: () => Promise<T>): Promise<T> => {
    const request = pending.current.catch(() => undefined).then(operation);
    pending.current = request;
    return request;
  }, []);
  const saveSnapshot = useCallback(
    (snapshot: StudioDraft) =>
      enqueue(() =>
        api<StudioDraft & { validation: { valid: boolean; issues: string[] } }>(
          `/api/drafts/${snapshot.id}`,
          jsonRequest('PUT', snapshot),
        ),
      ),
    [enqueue],
  );
  return { enqueue, saveSnapshot };
}
