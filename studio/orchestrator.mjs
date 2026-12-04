import { spawn } from 'node:child_process';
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
const env = {
  ...process.env,
  STUDIO_MODE: '1',
  STUDIO_API_PORT: String(apiPort),
  STUDIO_ASTRO_PORT: String(astroPort),
  STUDIO_UI_PORT: String(uiPort),
  ASTRO_DEV_BACKGROUND: 'false',
};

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
