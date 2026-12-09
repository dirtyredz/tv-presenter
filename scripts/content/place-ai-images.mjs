// Converts generated PNGs to TV-friendly JPEGs (1280px wide) into lesson media folders.
// Usage: node scripts/content/place-ai-images.mjs <lesson-id> <mapping.md>   (lines: "media/x.jpg => C:\path\x.png")
// Needs ffmpeg on PATH. Ends with OK or FAILED.
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [lesson, mapping] = process.argv.slice(2);
if (!lesson || !mapping) { console.error('FAILED: usage: place-ai-images.mjs <lesson-id> <mapping.md>'); process.exit(1); }
try {
  const lines = readFileSync(mapping, 'utf8').split(/\r?\n/).filter((l) => l.includes('=>'));
  if (!lines.length) throw new Error('no mapping lines');
  for (const l of lines) {
    const [rel, src] = l.split('=>').map((s) => s.trim());
    const out = join(root, 'content', 'lessons', lesson, ...rel.split('/'));
    mkdirSync(dirname(out), { recursive: true });
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-vf', 'scale=1280:-2', '-q:v', '5', out]);
    console.log(rel + ' ' + Math.round(statSync(out).size / 1024) + ' KB');
  }
  console.log('OK');
} catch (e) { console.error('FAILED: ' + e.message); process.exit(1); }
