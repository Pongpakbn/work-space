// Resize the already-approved artwork for web delivery; keep its colors and alpha.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const root = fileURLToPath(new URL('../', import.meta.url));
const files = (await fs.readdir(path.join(root, 'design/masters'))).filter((file) => /^cat-[a-z]+\.webp$/.test(file)).sort();
if (files.length !== 8) throw new Error('Expected eight approved source files.');
await fs.mkdir(path.join(root, 'assets'), { recursive: true });
const report = [];
for (const file of files) {
  const source = path.join(root, 'design/masters', file);
  const destination = path.join(root, 'assets', file);
  await sharp(source).resize(512, 512).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(destination);
  const { data, info } = await sharp(destination).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let outside = 0, transparent = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (alpha < 8) transparent++;
    if (alpha > 32 && Math.hypot(x - 256, y - 256) > 241) outside++;
  }
  if (outside || transparent < 512 * 512 * .15) throw new Error(`${file}: alpha/circular crop check failed.`);
  report.push({ file, width: 512, height: 512, bytes: (await fs.stat(destination)).size, sourceBytes: (await fs.stat(source)).size, transparentBackground: true, pixelsOutsideCircle: outside });
}
await fs.writeFile(path.join(root, 'design/asset-checks.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ cats: report.length, totalBytes: report.reduce((sum, item) => sum + item.bytes, 0), sourceBytes: report.reduce((sum, item) => sum + item.sourceBytes, 0) }, null, 2));
