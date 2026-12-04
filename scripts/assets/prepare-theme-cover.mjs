import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const [sourceArg, outputArg, mobileCrop] = process.argv.slice(2);

if (!sourceArg || !outputArg) {
  console.error(
    'Usage: node scripts/assets/prepare-theme-cover.mjs <source> <source-id-prefix> [approved-mobile-crop]',
  );
  process.exit(1);
}

const source = resolve(sourceArg);
const outputPrefix = resolve(outputArg);
await mkdir(dirname(outputPrefix), { recursive: true });

const variants = [
  { role: 'hero', width: 2560, quality: 90 },
  { role: 'hero', width: 3860, quality: 90 },
  ...(mobileCrop ? [{ role: 'hero-mobile', width: 1440, quality: 88 }] : []),
];

for (const variant of variants) {
  const output = `${outputPrefix}--${variant.role}-${variant.width}.webp`;
  await sharp(variant.role === 'hero-mobile' ? mobileCrop : source)
    .rotate()
    .resize({
      width: variant.width,
      height: variant.width,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: variant.quality, smartSubsample: true, effort: 6 })
    .toFile(output);
  const metadata = await sharp(output).metadata();
  console.log(`${output} ${metadata.width}x${metadata.height}`);
}
