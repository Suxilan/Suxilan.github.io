import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import open from 'open';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const freePort = (start) =>
  new Promise((resolve, reject) => {
    const tryPort = (port) => {
      const server = net.createServer();
      server.once('error', () => tryPort(port + 1));
      server.once('listening', () => server.close(() => resolve(port)));
      server.listen(port, '127.0.0.1');
    };
    try {
      tryPort(start);
    } catch (error) {
      reject(error);
    }
  });

const waitFor = async (url, attempts = 240) => {
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
};

const requestedPort = async (name, fallback) =>
  process.env[name] ? Number(process.env[name]) : freePort(fallback);
const apiPort = await requestedPort('STUDIO_API_PORT', 4311);
const astroPort = await requestedPort('STUDIO_ASTRO_PORT', Math.max(4321, apiPort + 1));
const uiPort = await requestedPort('STUDIO_UI_PORT', Math.max(4331, astroPort + 1));

// Two Studio instances in the same workspace share the .astro content store and stop
// seeing newly compiled preview mirrors. Refuse an implicit second instance.
if (!process.env.STUDIO_API_PORT) {
  for (let port = 4311; port < apiPort; port += 1) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok)
        throw new Error(
          `Studio 已在 127.0.0.1:${port} 运行。请先关闭已有 Studio 窗口，再重新启动一个实例；多个实例会共用 .astro 缓存并导致编译预览卡住。`,
        );
    } catch (error) {
      if (error instanceof Error && error.message.includes('Studio 已在')) throw error;
    }
  }
}

// Respect a Windows loopback proxy without forwarding local Studio/PicList traffic.
if (process.platform === 'win32' && !process.env.HTTPS_PROXY) {
  try {
    const local = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "$p=Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'; if ($p.ProxyEnable) { $p.ProxyServer }",
      ],
      { windowsHide: true, encoding: 'utf8', timeout: 3500 },
    ).trim();
    if (/^127\.0\.0\.1:\d+$/.test(local)) process.env.HTTPS_PROXY = 'http://' + local;
  } catch {
    /* Proxy is optional. */
  }
}
const env = {
  ...process.env,
  ...(process.env.HTTPS_PROXY
    ? {
        NODE_USE_ENV_PROXY: '1',
        NO_PROXY: [process.env.NO_PROXY, '127.0.0.1', 'localhost'].filter(Boolean).join(','),
      }
    : {}),
  STUDIO_MODE: '1',
  STUDIO_API_PORT: String(apiPort),
  STUDIO_ASTRO_PORT: String(astroPort),
  STUDIO_UI_PORT: String(uiPort),
  ASTRO_DEV_BACKGROUND: 'false',
};

// Astro imports the generated gallery map even when only the Reader is open.
for (const asset of ['gallery-delivery', 'note-covers'])
  execFileSync(process.execPath, [`scripts/assets/prepare-${asset}.mjs`, '--if-needed'], {
    cwd: root,
    env,
    stdio: 'inherit',
    windowsHide: true,
  });

const children = [];
const launch = (entry, args = []) => {
  const child = spawn(process.execPath, [entry, ...args], {
    cwd: root,
    env,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('exit', (code) => {
    if (code && !stopping) {
      console.error(`[studio] child exited with code ${code}`);
      shutdown(code);
    }
  });
  return child;
};

let stopping = false;
const shutdown = (code = 0) => {
  if (stopping) return;
  stopping = true;
  children.forEach((child) => child.kill());
  setTimeout(() => process.exit(code), 150).unref();
};

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

launch('--experimental-strip-types', ['studio/server/index.ts']);
launch(path.join(root, 'node_modules', 'astro', 'bin', 'astro.mjs'), [
  'dev',
  '--host',
  '127.0.0.1',
  '--port',
  String(astroPort),
  '--ignore-lock',
]);
launch(path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), [
  '--config',
  'studio/vite.config.ts',
  '--host',
  '127.0.0.1',
  '--port',
  String(uiPort),
]);

await Promise.all([
  waitFor(`http://127.0.0.1:${apiPort}/api/health`),
  waitFor(`http://127.0.0.1:${astroPort}/`),
  waitFor(`http://127.0.0.1:${uiPort}/`),
]);

const studioUrl = `http://127.0.0.1:${uiPort}/`;
console.log(`\n[studio] ${studioUrl}`);
console.log(`[preview] http://127.0.0.1:${astroPort}/__studio/preview\n`);
if (process.env.STUDIO_NO_OPEN !== '1') await open(studioUrl);
