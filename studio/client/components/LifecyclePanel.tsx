import { useState } from 'preact/hooks';
import { api, jsonRequest } from '../api';

type Audit = {
  id: string;
  path: string;
  references: string[];
  confirmation: string;
  deletionDiff: string;
};

export function LifecyclePanel({
  id,
  studioOnly,
  onDeleted,
}: {
  id: string;
  studioOnly: boolean;
  onDeleted: () => Promise<void>;
}) {
  const [audit, setAudit] = useState<Audit>();
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');

  const inspect = async () => {
    try {
      const next = await api<Audit>(`/api/delete-audit/${id}`);
      setAudit(next);
      setMessage(
        next.references.length
          ? 'Deletion is blocked by site references.'
          : 'No site references found.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Deletion audit failed.');
    }
  };

  const remove = async () => {
    if (!audit || confirmation !== audit.confirmation) return;
    if (
      !confirm(
        `Permanently delete ${audit.path}? Git may recover tracked content, but Studio will not undo this action.`,
      )
    )
      return;
    try {
      await api(`/api/notes/${id}`, jsonRequest('DELETE', { confirmation }));
      await onDeleted();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Deletion failed.');
    }
  };

  return (
    <details class="tool-panel">
      <summary>Withdraw & delete</summary>
      <div class="tool-panel__body danger-zone">
        <p>
          Ordinary withdrawal is handled by “Write as repo draft”. Permanent deletion is a separate
          audited action.
        </p>
        {studioOnly ? (
          <p class="tool-message">
            This is an isolated Studio draft and has no repository file to delete.
          </p>
        ) : (
          <>
            <button class="secondary-button" onClick={inspect}>
              Audit permanent deletion
            </button>
            {audit && (
              <div class="delete-audit">
                <code>{audit.path}</code>
                {audit.references.length > 0 && (
                  <span>References: {audit.references.join(', ')}</span>
                )}
                <details>
                  <summary>Deletion diff</summary>
                  <pre class="diff-view">{audit.deletionDiff}</pre>
                </details>
                <input
                  placeholder={audit.confirmation}
                  value={confirmation}
                  onInput={(event) => setConfirmation(event.currentTarget.value)}
                />
                <button
                  class="danger-button"
                  disabled={audit.references.length > 0 || confirmation !== audit.confirmation}
                  onClick={remove}
                >
                  Delete audited file
                </button>
              </div>
            )}
          </>
        )}
        {message && <p class="tool-message">{message}</p>}
      </div>
    </details>
  );
}
