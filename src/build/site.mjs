// Generates dist/site (the hosted presenter): web app, shared modules, pinned reveal.js, validated content.
// Fails when content is invalid or when any shipped script is not ES2018 (Tizen 2020 = Chromium 69).
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parse } from 'acorn';
import { checkContent } from '../content/check-content.mjs';

const require = createRequire(import.meta.url);

function copy(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

function assertEs2018(file) {
  const text = readFileSync(file, 'utf8');
  parse(text, { ecmaVersion: 2018, sourceType: 'module' });
}

export function buildSite(root) {
  const out = join(root, 'dist', 'site');
  const content = checkContent(join(root, 'content'));
  if (!content.ok) throw new Error('content is invalid:\n  ' + content.errors.join('\n  '));

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const web = join(root, 'src', 'web');
  for (const name of readdirSync(web)) copy(join(web, name), join(out, name));
  copy(join(root, 'src', 'input', 'commands.js'), join(out, 'shared', 'commands.js'));
  copy(join(root, 'src', 'content', 'lesson.js'), join(out, 'shared', 'lesson.js'));

  const revealDist = dirname(require.resolve('reveal.js/reveal.css'));
  copy(join(revealDist, 'reveal.mjs'), join(out, 'vendor', 'reveal', 'reveal.mjs'));
  copy(join(revealDist, 'reveal.css'), join(out, 'vendor', 'reveal', 'reveal.css'));
  copy(join(root, 'node_modules', 'reveal.js', 'LICENSE'), join(out, 'vendor', 'reveal', 'LICENSE'));

  for (const rel of content.files) copy(join(root, 'content', ...rel.split('/')), join(out, ...rel.split('/')));
  writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

  const scripts = readdirSync(out, { recursive: true }).filter((f) => /\.m?js$/.test(f));
  for (const rel of scripts) {
    try {
      assertEs2018(join(out, rel));
    } catch (e) {
      throw new Error(`${rel} is not ES2018: ${e.message}`);
    }
  }
  console.log(`OK site -> ${out} (${content.files.length} content files, ${scripts.length} scripts ES2018-clean)`);
}
