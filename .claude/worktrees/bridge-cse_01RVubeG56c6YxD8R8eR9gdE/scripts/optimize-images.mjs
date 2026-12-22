// Generates web-sized WebP copies of every photo in public/images and a manifest the app
// uses to build srcset attributes. The original JPEGs stay untouched (the poster scripts
// read them at full resolution); only the small WebP copies are shown on the site.
//
// Run after adding or replacing a photo:  npm run optimize:images
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'public', 'images');
const outDir = path.join(srcDir, 'opt');
const manifestPath = path.join(root, 'src', 'data', 'imageManifest.json');

const WIDTHS = [160, 480, 960, 1600];
const QUALITY = 74;

const photos = fs
  .readdirSync(srcDir, { recursive: true })
  .map((p) => p.split(path.sep).join('/'))
  .filter((p) => /\.(jpe?g|png)$/i.test(p) && !p.startsWith('opt/'));

const manifest = {};
let before = 0;
let after = 0;

for (const rel of photos) {
  const input = path.join(srcDir, rel);
  const { width, height } = await sharp(input).metadata();
  const stem = rel.replace(/\.(jpe?g|png)$/i, '');
  const widths = WIDTHS.filter((w) => w < width);
  if (widths.length < WIDTHS.length) widths.push(width); // largest copy = native size, never upscaled

  fs.mkdirSync(path.dirname(path.join(outDir, stem)), { recursive: true });
  before += fs.statSync(input).size;

  for (const w of widths) {
    const output = path.join(outDir, `${stem}-${w}.webp`);
    await sharp(input).resize({ width: w }).webp({ quality: QUALITY, effort: 5 }).toFile(output);
    after += fs.statSync(output).size;
  }

  manifest[`/images/${rel}`] = {
    base: `/images/opt/${stem}`,
    widths,
    width,
    height,
  };
  console.log(`${rel}: ${widths.join(', ')}`);
}

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `\n${photos.length} photos. Originals ${(before / 1e6).toFixed(1)} MB -> all WebP sizes ${(after / 1e6).toFixed(1)} MB`
);
