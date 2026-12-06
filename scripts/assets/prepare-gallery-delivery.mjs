import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Deploy copies only previously published, checksum-approved preview bytes.
// Full-resolution images and private masters never enter this cache.
const manifest = JSON.parse(await readFile('src/data/photography-delivery.json', 'utf8'));
const directory = 'astro-public/images/gallery';
const required = new Set();
for (const file of await readdir('src/content/photography')) {
  if (!file.endsWith('.md')) continue;
  const source = await readFile(`src/content/photography/${file}`, 'utf8');
  if (/^draft:\s*true\s*$/m.test(source)) continue;
  const url = source.match(/^preview:\s*["']?(https:\/\/[^\s"']+)/m)?.[1];
  if (url) required.add(url);
}
await mkdir(directory, { recursive: true });
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function prepare(url) {
  const asset = manifest[url];
  if (!asset || !/^[a-f0-9]{20}\.webp$/.test(asset.file))
    throw new Error(`Missing approved gallery delivery manifest entry: ${url}`);
  const output = `${directory}/${asset.file}`;
  try {
    if (digest(await readFile(output)) === asset.sha256) return;
  } catch {
    /* A clean checkout has no generated cache. */
  }
  const prefix = 'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@';
  if (!url.startsWith(prefix)) throw new Error('Unexpected gallery source');
  const raw =
    'https://raw.githubusercontent.com/Suxilan/Cloud-Image-alpha/' + url.slice(prefix.length);
  for (const candidate of [raw, url]) {
    try {
      const response = await fetch(candidate, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length !== asset.bytes || digest(bytes) !== asset.sha256)
        throw new Error('Gallery preview checksum mismatch');
      await writeFile(output, bytes);
      return;
    } catch {
      /* Try the published CDN, then fail the build rather than ship holes. */
    }
  }
  throw new Error(`Cannot prepare verified gallery preview: ${url}`);
}
const urls = [...required];
for (let i = 0; i < urls.length; i += 4) await Promise.all(urls.slice(i, i + 4).map(prepare));
console.log(`Verified same-origin gallery delivery: ${required.size} published previews.`);
