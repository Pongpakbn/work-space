// Runs after `next build`. Next 16's static export writes a route's segment prefetch files as nested folders
// (projects/riphsa/__next.projects/$d$id/__PAGE__.txt), but the client router fetches them by a flat, dot-joined
// name (projects/riphsa/__next.projects.$d$id.__PAGE__.txt). A static host answers that with a 404, the prefetch
// fails, and every click then waits for the full page payload. This copies each nested file to the flat name the
// router asks for. A file that already exists under the flat name is left alone, so this is a no-op once Next
// writes the flat names itself.
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(import.meta.dirname, '..', 'out');
if (!fs.existsSync(out)) {
  console.error(`flatten-segments: ${out} not found; run next build first.`);
  process.exit(1);
}

let copied = 0;

/** Every file under dir, as paths relative to dir. */
function filesUnder(dir, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? filesUnder(dir, r) : [r];
  });
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (entry.name === '_next') continue; // static assets, no segment files
    if (entry.name.startsWith('__next.')) {
      for (const rel of filesUnder(full)) {
        const flat = path.join(dir, `${entry.name}.${rel.split('/').join('.')}`);
        if (fs.existsSync(flat)) continue;
        fs.copyFileSync(path.join(full, rel), flat);
        copied++;
      }
      continue;
    }
    walk(full);
  }
}

walk(out);
console.log(`flatten-segments: ${copied} segment file(s) copied to their flat names.`);
