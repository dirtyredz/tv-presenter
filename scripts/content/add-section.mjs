// Adds (or replaces) one catalog section from a fragment file.
// Usage: node scripts/content/add-section.mjs <section-id> "<Section title>" <fragment.json>
// Ends with OK or FAILED. Run `npm test` afterwards to validate the catalog.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [id, title, fragment] = process.argv.slice(2);
if (!id || !title || !fragment) {
  console.error('FAILED: usage: add-section.mjs <section-id> "<title>" <fragment.json>');
  process.exit(1);
}
const file = join(root, 'content', 'catalog.json');
const catalog = JSON.parse(readFileSync(file, 'utf8'));
const lessons = JSON.parse(readFileSync(resolve(fragment), 'utf8'));
const section = { id, title, lessons };
const at = catalog.sections.findIndex((s) => s.id === id);
if (at >= 0) catalog.sections[at] = section; else catalog.sections.push(section);
writeFileSync(file, JSON.stringify(catalog, null, 2) + '\n');
console.log('OK: section ' + id + ' now has ' + lessons.length + ' lessons');
