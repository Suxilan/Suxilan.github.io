import { useState } from 'preact/hooks';
import { api } from '../api';

type AssetPlan = {
  planId: string;
  id: string;
  role: 'cover' | 'figures';
  filename: string;
  local: string;
  remotePath: string;
  publicUrl: string;
  configName: string;
  metadata: Record<string, unknown>;
  markdown: string;
};

export function AssetPanel({
  id,
  uploadEnabled,
  onInsert,
}: {
  id: string;
  uploadEnabled: boolean;
  onInsert: (plan: AssetPlan) => void;
}) {
  const [file, setFile] = useState<File>();
  const [role, setRole] = useState<'cover' | 'figures'>('figures');
  const [plan, setPlan] = useState<AssetPlan>();
  const [message, setMessage] = useState('');

  const acceptFile = (next?: File) => {
    if (!next || !next.type.startsWith('image/')) {
      setMessage('Choose or paste an image file.');
      return;
    }
    setFile(next);
    setPlan(undefined);
    setMessage(`${next.name} is ready for local inspection.`);
  };

  const prepare = async () => {
    if (!file) return;
    setMessage('Inspecting…');
    const form = new FormData();
    form.set('id', id);
    form.set('role', role);
    form.set('image', file);
    try {
      setPlan(await api<AssetPlan>('/api/assets/plan', { method: 'POST', body: form }));
      setMessage('Upload plan ready. No remote write has occurred.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not prepare image.');
    }
  };

  const upload = async () => {
    if (!plan || !confirm(`Upload exactly this object?\n\n${plan.remotePath}`)) return;
    if (
      plan.metadata.exifPresent &&
      !confirm(
        'Metadata was detected in this file. Confirm that its EXIF/XMP is safe to publish before continuing.',
      )
    )
      return;
    setMessage('Uploading and verifying…');
    try {
      await api('/api/assets/upload', {
        method: 'POST',
        body: JSON.stringify({ ...plan, confirm: true }),
      });
      onInsert(plan);
      setMessage('Verified. The canonical URL has been inserted into this Studio draft.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed. Nothing was inserted.');
    }
  };

  return (
    <details class="tool-panel">
      <summary>Images</summary>
      <div class="tool-panel__body">
        <div class="asset-controls">
          <select
            value={role}
            onChange={(event) => {
              setRole(event.currentTarget.value as typeof role);
              setPlan(undefined);
            }}
          >
            <option value="cover">Article cover</option>
            <option value="figures">Body figure</option>
          </select>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => acceptFile(event.currentTarget.files?.[0])}
          />
          <button class="secondary-button" onClick={prepare} disabled={!file}>
            Prepare plan
          </button>
        </div>
        <div
          class="asset-dropzone"
          tabIndex={0}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            acceptFile(event.dataTransfer?.files?.[0]);
          }}
          onPaste={(event) => {
            const clipboard = event.clipboardData;
            const item =
              clipboard && [...clipboard.items].find((entry) => entry.type.startsWith('image/'));
            acceptFile(item?.getAsFile() || undefined);
          }}
        >
          Drop an image here, or focus this area and paste from the clipboard.
          {file && <strong>{file.name}</strong>}
        </div>
        {plan && (
          <div class="asset-plan">
            <code>{plan.remotePath}</code>
            <details>
              <summary>PicList 手动上传</summary>
              <p>{plan.configName}</p>
              <code>{plan.local}</code>
            </details>
            <span>
              {Object.entries(plan.metadata)
                .map(([key, value]) => `${key}: ${value}`)
                .join(' · ')}
            </span>
            <button class="primary-button" onClick={upload} disabled={!uploadEnabled}>
              {uploadEnabled ? 'Confirm upload' : 'Preset verification required'}
            </button>
          </div>
        )}
        {message && <p class="tool-message">{message}</p>}
      </div>
    </details>
  );
}
