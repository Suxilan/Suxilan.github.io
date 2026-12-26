import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { parse } from 'yaml';

// Only public article front matter can select a delivery source. Studio's render
// mirror, staged uploads, external embeds and private masters are never scanned.
const sources = new Set();
const prefix = 'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@';
const allowed =
  /^(?:main|[0-9a-f]{40})\/imagebed\/(?:covers\/\d{4}|photography\/[\w-]+)\/[\w-]+\.(?:png|jpe?g|webp|avif)$/i;
for (const file of await readdir('src/content/articles')) {
  if (!/^(?!index\.)[a-z0-9][\w-]*\.mdx?$/.test(file)) continue;
  const source = await readFile('src/content/articles/' + file, 'utf8');
  const data = parse(source.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '');
  const url = data?.cover?.trim();
  if (!data?.draft && url?.startsWith(prefix) && allowed.test(url.slice(prefix.length)))
    sources.add(url);
}

const directory = 'astro-public/images/note-covers';
const mapPath = '.cache/note-covers.json';
const widths = [480, 800];
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
await mkdir(directory, { recursive: true });
await mkdir('.cache', { recursive: true });
const previous = await readFile(mapPath, 'utf8')
  .then(JSON.parse)
  .catch(() => ({}));
const manifest = {};
const keep = new Set();

async function fetchCover(url) {
  const raw =
    'https://raw.githubusercontent.com/Suxilan/Cloud-Image-alpha/' + url.slice(prefix.length);
  for (const candidate of [raw, url]) {
    try {
      const response = await fetch(candidate, {
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
      });
      if (response.ok) return Buffer.from(await response.arrayBuffer());
    } catch {
      // A CDN outage should not block authoring. The original URL is a safe fallback.
    }
  }
  throw new Error('unavailable');
}
async function prepare(url) {
  const stem = digest(url).slice(0, 20);
  const filenames = widths.map((w) => stem + '-' + w + '.webp');
  const cached = previous[url];
  try {
    if (!cached || process.argv.includes('--refresh')) throw new Error('regenerate');
    for (const name of filenames) {
      if (digest(await readFile(directory + '/' + name)) !== cached.hashes[name])
        throw new Error('invalid cache');
    }
    manifest[url] = cached;
  } catch {
    const input = sharp(await fetchCover(url)).rotate();
    const hashes = {};
    const variants = [];
    for (const [i, width] of widths.entries()) {
      const { data, info } = await input
        .clone()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer({ resolveWithObject: true });
      const name = filenames[i];
      await writeFile(directory + '/' + name, data);
      hashes[name] = digest(data);
      if (!variants.some((item) => item.width === info.width))
        variants.push({
          width: info.width,
          height: info.height,
          src: '/images/note-covers/' + name,
        });
    }
    const { channels } = await sharp(
      await input
        .clone()
        .resize(36, 36, { fit: 'fill' })
        .flatten({ background: '#fff' })
        .png()
        .toBuffer(),
    ).stats();
    manifest[url] = { variants, hashes, bright: channels.every((channel) => channel.mean > 188) };
  }
  for (const name of filenames) keep.add(name);
}

const urls = [...sources];
for (let i = 0; i < urls.length; i += 4) {
  await Promise.all(
    urls.slice(i, i + 4).map((url) =>
      prepare(url).catch(() => {
        console.warn('Cover ' + digest(url).slice(0, 8) + ' unavailable, using original URL.');
      }),
    ),
  );
}
// Remove only our own generated previews when an article is withdrawn.
for (const name of await readdir(directory)) {
  if (/^[a-f0-9]{20}-(480|800)\.webp$/.test(name) && !keep.has(name))
    await unlink(directory + '/' + name);
}
await writeFile(mapPath, JSON.stringify(manifest));
console.log('Prepared Notes covers: ' + Object.keys(manifest).length + '/' + sources.size);
