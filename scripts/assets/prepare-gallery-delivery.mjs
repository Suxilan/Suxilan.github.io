import { readFile, readdir, mkdir, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import sharp from 'sharp';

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
  for (const wait of [0, 1500, 4000]) {
    if (wait) {
      console.warn(`Retrying public preview ${asset.file} in ${wait} ms.`);
      await delay(wait);
    }
    for (const candidate of [raw, url]) {
      let bytes;
      try {
        const response = await fetch(candidate, { signal: AbortSignal.timeout(20000) });
        if (!response.ok) continue;
        bytes = Buffer.from(await response.arrayBuffer());
      } catch {
        continue;
      }
      if (bytes.length !== asset.bytes || digest(bytes) !== asset.sha256) continue;
      await writeFile(output, bytes);
      return;
    }
  }
  throw new Error(`Cannot prepare verified gallery preview: ${url}`);
}
const urls = [...required];
for (let i = 0; i < urls.length; i += 4) await Promise.all(urls.slice(i, i + 4).map(prepare));
console.log(`Verified same-origin gallery delivery: ${required.size} published previews.`);

// Three public delivery tiers. Original verified source bytes remain unchanged.
for (const tier of ['fast', 'hd', 'thumb'])
  await mkdir(`${directory}/${tier}`, { recursive: true });
await mkdir('.cache', { recursive: true });
const lqip = {};
const mapPath = '.cache/gallery-lqip.json';
let cached = {};
if (process.argv.includes('--if-needed')) {
  try {
    cached = JSON.parse(await readFile(mapPath, 'utf8')) ?? {};
  } catch {
    // The first Studio launch also works without a prior site build.
  }
}
const stats = { lqip: [], fast: [], hd: [], thumb: [] };
for (const url of urls) {
  const asset = manifest[url];
  const input = await readFile(`${directory}/${asset.file}`);
  if (digest(input) !== asset.sha256) throw new Error('Derivative source checksum mismatch');
  const stem = asset.file.replace('.webp', '');
  for (const [tier, quality, suffix] of [
    ['lqip', 45, ''],
    ['fast', 72, '540-q72'],
    ['hd', 82, 'q82'],
    ['thumb', 76, 'h160-q76'],
  ]) {
    const output = `${directory}/${tier}/${stem}-${suffix}.webp`;
    if (typeof cached[url] === 'string' && cached[url].startsWith('data:image/webp;base64,')) {
      if (tier === 'lqip') {
        lqip[url] = cached[url];
        stats.lqip.push(Buffer.byteLength(cached[url].split(',')[1], 'base64'));
        continue;
      }
      const size = await stat(output).then(
        (file) => file.size,
        () => 0,
      );
      if (size > 0) {
        stats[tier].push(size);
        continue;
      }
    }
    const pipeline = sharp(input).rotate();
    if (tier === 'lqip') pipeline.resize({ width: 32, withoutEnlargement: true }).blur(1.5);
    if (tier === 'fast')
      pipeline.resize({ width: 540, height: 540, fit: 'inside', withoutEnlargement: true });
    if (tier === 'thumb') pipeline.resize({ height: 160, withoutEnlargement: true });
    const bytes = await pipeline.webp({ quality, smartSubsample: true, effort: 6 }).toBuffer();
    if (tier === 'lqip') lqip[url] = `data:image/webp;base64,${bytes.toString('base64')}`;
    else await writeFile(output, bytes);
    stats[tier].push(bytes.length);
  }
}
if (JSON.stringify(cached) !== JSON.stringify(lqip)) await writeFile(mapPath, JSON.stringify(lqip));
for (const [tier, sizes] of Object.entries(stats)) {
  const total = sizes.reduce((a, b) => a + b, 0);
  console.log(
    `${tier}: count=${sizes.length}, max=${Math.max(...sizes)}, mean=${Math.round(total / sizes.length)}, total=${total} bytes`,
  );
}
console.log(
  `LQIP data URI payload: ${Object.values(lqip).reduce((sum, value) => sum + Buffer.byteLength(value), 0)} bytes`,
);
