import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

export default async function setupStudio() {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const child = spawn(process.execPath, ['studio/orchestrator.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      STUDIO_NO_OPEN: '1',
      STUDIO_CLOUD_DISABLED: '1',
      STUDIO_E2E: '1',
      STUDIO_API_PORT: '4411',
      STUDIO_ASTRO_PORT: '4421',
      STUDIO_UI_PORT: '4431',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += String(chunk)));
  child.stderr.on('data', (chunk) => (output += String(chunk)));

  for (let attempt = 0; attempt < 240; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Studio E2E server exited early.\n${output}`);
    try {
      const [ui, api] = await Promise.all([
        fetch('http://127.0.0.1:4431/'),
        fetch('http://127.0.0.1:4411/api/bootstrap'),
      ]);
      if (ui.ok && api.ok) break;
    } catch {}
    if (attempt === 239) throw new Error(`Studio E2E server did not become ready.\n${output}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  return async () => {
    if (child.exitCode !== null) return;
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
    } else {
      child.kill('SIGTERM');
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (child.exitCode === null) child.kill('SIGKILL');
    }
  };
}
