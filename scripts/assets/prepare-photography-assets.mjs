import { mkdir, stat, writeFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import sharp from 'sharp';

const [outputRoot, ...specs] = process.argv.slice(2);

if (!outputRoot || specs.length === 0) {
  console.error(
    'Usage: node scripts/assets/prepare-photography-assets.mjs <output-dir> <record-slug=source>...',
  );
  process.exit(1);
}

const root = resolve(outputRoot);
const webDirectory = join(root, 'web');
await mkdir(webDirectory, { recursive: true });

const results = [];

for (const spec of specs) {
  const separator = spec.indexOf('=');
  if (separator < 1) throw new Error(`Invalid asset specification: ${spec}`);
  const recordSlug = spec.slice(0, separator).trim();
  const source = resolve(spec.slice(separator + 1));
  if (!/^[a-z0-9-]+$/.test(recordSlug)) throw new Error(`Invalid record slug: ${recordSlug}`);

  const sourceName = basename(source);
  const sourceExtension = extname(sourceName);
  const rawSourceStem = sourceExtension ? sourceName.slice(0, -sourceExtension.length) : sourceName;
  const sourceStem = rawSourceStem
    .normalize('NFKC')
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
    .replace(/\s+/g, '_')
    .replace(/-+/g, '-')
    .replace(/^[-. ]+|[-. ]+$/g, '');
  if (!sourceStem) throw new Error(`Unable to derive a safe source id from: ${sourceName}`);

  const input = sharp(source, { failOn: 'error' }).rotate();
  const metadata = await input.metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (!width || !height) throw new Error(`Unable to read dimensions for ${source}`);

  const recordDirectory = join(webDirectory, recordSlug);
  await mkdir(recordDirectory, { recursive: true });
  const previewPath = join(recordDirectory, `${sourceStem}--preview-1440.webp`);
  const displayPath = join(recordDirectory, `${sourceStem}--display-2560.webp`);

  // Sharp strips source metadata unless withMetadata() is requested. This is
  // deliberate: public derivatives must not retain GPS or unrestricted EXIF.
  await sharp(source)
    .rotate()
    .resize({ width: 1440, height: 1440, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86, smartSubsample: true, effort: 6 })
    .toFile(previewPath);

  await sharp(source)
    .rotate()
    .resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 91, smartSubsample: true, effort: 6 })
    .toFile(displayPath);

  const [previewMeta, displayMeta] = await Promise.all([
    sharp(previewPath).metadata(),
    sharp(displayPath).metadata(),
  ]);
  // Kept alongside local exports, not uploaded with the public WebPs.
  const manifest = {
    recordSlug,
    sourceId: sourceStem,
    sourceName,
    sourcePixels: { width, height },
    derivatives: [
      {
        role: 'preview',
        file: basename(previewPath),
        width: previewMeta.width,
        height: previewMeta.height,
        bytes: (await stat(previewPath)).size,
        quality: 86,
      },
      {
        role: 'display',
        file: basename(displayPath),
        width: displayMeta.width,
        height: displayMeta.height,
        bytes: (await stat(displayPath)).size,
        quality: 91,
      },
    ],
  };
  await writeFile(
    join(recordDirectory, 'asset-manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
  );
  results.push({
    recordSlug,
    source: sourceName,
    sourceId: sourceStem,
    sourceSize: `${width}x${height}`,
    preview: { path: previewPath, size: `${previewMeta.width}x${previewMeta.height}` },
    display: { path: displayPath, size: `${displayMeta.width}x${displayMeta.height}` },
  });
}

console.log(JSON.stringify(results, null, 2));
