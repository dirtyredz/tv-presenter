// Build entry: `node src/build/build.mjs [wrapper] [site]` (no target = both).
//   wrapper -> dist/wrapper (Tizen widget, needs no npm install)
//   site    -> dist/site    (hosted presenter + content, needs `npm ci`)
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWrapper } from './wrapper.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const known = ['wrapper', 'site'];
const asked = process.argv.slice(2).filter((a) => known.includes(a));
const targets = asked.length ? asked : known;

try {
  if (targets.includes('wrapper')) buildWrapper(root);
  if (targets.includes('site')) {
    const { buildSite } = await import('./site.mjs');
    buildSite(root);
  }
} catch (e) {
  console.error('FAILED build: ' + e.message);
  process.exit(1);
}
