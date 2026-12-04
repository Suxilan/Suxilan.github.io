import { useRef, useState } from 'preact/hooks';

export type WorkspacePreferences = {
  sidebar: boolean;
  libraryWidth: number;
  split: number;
  fontSize: number;
};
const defaults: WorkspacePreferences = {
  sidebar: true,
  libraryWidth: 248,
  split: 50,
  fontSize: 15,
};
const key = 'suxilan-studio.workspace.v1';
const clamp = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

export function normalizeWorkspace(value: Partial<WorkspacePreferences>): WorkspacePreferences {
  return {
    sidebar: typeof value.sidebar === 'boolean' ? value.sidebar : defaults.sidebar,
    libraryWidth: clamp(value.libraryWidth, 248, 200, 380),
    split: clamp(value.split, 50, 30, 70),
    fontSize: clamp(value.fontSize, 15, 12, 22),
  };
}

export function useWorkspacePreferences() {
  const [preferences, setPreferences] = useState(() => {
    try {
      return normalizeWorkspace(JSON.parse(localStorage.getItem(key) || '{}') || {});
    } catch {
      return defaults;
    }
  });
  const latest = useRef(preferences);
  function save(next: WorkspacePreferences) {
    latest.current = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Storage may be unavailable in private sessions. */
    }
    setPreferences(next);
  }
  const update = (patch: Partial<WorkspacePreferences>) =>
    save(normalizeWorkspace({ ...latest.current, ...patch }));
  return { preferences, update, reset: () => save(defaults) };
}
