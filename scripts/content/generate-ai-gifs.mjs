// Writes the animated GIFs for the "AI for Teens" lessons into content/lessons/<id>/media/.
// Frames are hand-built SVGs, rasterised with headless Edge/Chrome and encoded with ffmpeg (both must be installed).
// The generated GIFs ARE the content; only re-run this to change them. Ends OK or FAILED.
// Run: node scripts/content/generate-ai-gifs.mjs [--dry-run]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dry = process.argv.includes('--dry-run');
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];

const F = 'font-family="Arial, Helvetica, sans-serif"';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const T = (x, y, size, weight, fill, lines, anchor = 'middle', lh = size + 8) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" ${F} font-size="${size}" font-weight="${weight}" fill="${fill}">` +
  lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('') + '</text>';
const INK = '#2b2d42';
const COL = ['#bde0fe', '#95d5b2', '#ffe066', '#ffadad'];
const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675"><rect width="1200" height="675" fill="#fffbeb"/>${inner}</svg>`;
const head = (t) => T(600, 90, 54, 700, INK, [t]);
const box = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="${fill}" stroke="${INK}" stroke-width="6" ${extra}/>`;

// A loop of boxes where one box at a time is lit (used for cycling diagrams).
function cycle(title, boxes) {
  return boxes.map((_, on) => {
    const n = boxes.length, gap = 60, w = (1100 - (n - 1) * gap) / n;
    let s = head(title);
    boxes.forEach((b, i) => {
      const x = 50 + i * (w + gap), cx = x + w / 2, lit = i === on;
      s += box(x, lit ? 140 : 170, w, lit ? 440 : 380, lit ? COL[i % 4] : '#e9ecef', lit ? '' : 'opacity="0.7"');
      s += T(cx, 250, 64, 700, INK, [String(i + 1)]) + T(cx, 340, 46, 700, INK, [b[0]]) + T(cx, 410, 36, 400, INK, b.slice(1), 'middle', 44);
      if (i < n - 1) s += `<path d="M${x + w + 12} 360 h36 m-18 -20 l20 20 l-20 20" stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    return svg(s + T(600, 630, 36, 400, '#5c5f7a', ['...and around again']));
  });
}

function nextWord() {
  const steps = [
    { s: 'The cat sat on the', c: null }, { s: 'The cat sat on the', c: [['mat', 560], ['couch', 330], ['roof', 150]] },
    { s: 'The cat sat on the mat', c: null }, { s: 'The cat sat on the mat and', c: [['purred', 560], ['slept', 380], ['sang', 90]] },
    { s: 'The cat sat on the mat and purred', c: null },
  ];
  return steps.map(({ s, c }) => {
    let o = head('Predicting the next word') + box(60, 140, 1080, 130, '#fff') + T(600, 225, 60, 700, INK, [s + (c || s.endsWith('purred') ? '' : ' ?')]);
    if (c) {
      c.forEach(([w, len], i) => { const y = 320 + i * 100; o += T(60, y + 52, 46, 700, INK, [w], 'start') + `<rect x="300" y="${y}" width="${len}" height="70" rx="16" fill="${COL[i]}" stroke="${INK}" stroke-width="5"/>`; });
      o += T(600, 640, 36, 400, '#5c5f7a', ['Longer bar = more likely. It picks one.']);
    } else o += T(600, 440, 44, 400, '#5c5f7a', ['One small guess at a time.']);
    return svg(o);
  });
}

function promptRefine() {
  const steps = [
    ['"Make a game"', 'Vague. The AI has to guess.', COL[3]],
    ['"Make a game"', 'Vague. The AI has to guess.', COL[3]],
    ['"Make a number guessing game"', 'Better. What should it look like?', COL[2]],
    ['"A number guessing game, one HTML file,', 'with a Reset button"', COL[1]],
  ];
  return steps.map(([a, b, f], i) => svg(head('Sharper prompts, better code') + box(60, 160, 1080, 250, f) +
    T(600, 260, 50, 700, INK, i === 3 ? [a, b] : [a]) + (i === 3 ? T(600, 520, 44, 400, INK, ['Clear goal. Context. Limits.']) : T(600, 520, 44, 400, INK, [b]))));
}

function guessGame() {
  const rows = [['50', 'Higher!'], ['75', 'Lower!'], ['63', 'Higher!'], ['68', 'You got it!']];
  return rows.map((_, n) => {
    let o = head('Our guessing game, in action') + box(150, 130, 900, 470, '#fff');
    o += T(600, 215, 44, 400, '#5c5f7a', ['I am thinking of a number, 1 to 100']);
    for (let i = 0; i <= n; i++) o += T(300, 310 + i * 80, 54, 700, INK, ['You: ' + rows[i][0]], 'start') + T(780, 310 + i * 80, 54, 700, i === 3 ? '#2d6a4f' : '#c1121f', [rows[i][1]], 'start');
    return svg(o);
  });
}

function growth(title, aLabel, bLabel, tail) {
  return [0, 1, 2, 3, 4, 5].map((n) => {
    const t = n / 5;
    let o = head(title) + `<path d="M150 560 H1100 M150 560 V150" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    const pa = `150,560 ${150 + 950 * t},${560 - 400 * t * t - 60 * t}`, pb = `150,560 ${150 + 950 * t},${560 - 120 * t}`;
    o += `<polyline points="${pa}" stroke="#2d6a4f" stroke-width="14" fill="none" stroke-linecap="round"/><polyline points="${pb}" stroke="#c1121f" stroke-width="14" fill="none" stroke-linecap="round"/>`;
    o += T(200, 170, 40, 700, '#2d6a4f', [aLabel], 'start') + T(200, 220, 40, 700, '#c1121f', [bLabel], 'start');
    return svg(o + (n === 5 ? T(700, 620, 40, 400, INK, [tail]) : ''));
  });
}

function scam() {
  const f = (banner, sub, bg) => svg(head('A scary urgent message') + box(300, 120, 600, 470, '#fff') +
    box(330, 160, 540, 130, bg) + T(600, 235, 46, 700, INK, [banner]) +
    T(600, 360, 40, 400, INK, ['"Mom? I\'m in trouble.', 'Send money now, don\'t tell anyone."']) + T(600, 520, 44, 700, INK, [sub]));
  return [f('Unknown number', 'Sounds like someone you know?', '#e9ecef'), f('URGENT!', 'Sounds like someone you know?', '#ffadad'), f('STOP', 'Pause. Call back on a known number.', '#ffe066'), f('SAFE', 'Use a family code word. Tell an adult.', '#95d5b2')];
}

function deepfake() {
  const face = (extra) => `<circle cx="300" cy="360" r="170" fill="#ffd9b3" stroke="${INK}" stroke-width="8"/><circle cx="240" cy="330" r="16" fill="${INK}"/><circle cx="360" cy="330" r="16" fill="${INK}"/><path d="M230 420 q70 50 140 0" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/>${extra}`;
  const clues = ['Odd hands or teeth', 'Blurry edges', 'Voice or lips off', 'Too shocking?'];
  const frames = [];
  for (let n = 0; n <= 4; n++) {
    let o = head('Real or fake?') + face(n ? '<path d="M120 300 l30 -20 M450 300 l-30 -20" stroke="#c1121f" stroke-width="10" stroke-linecap="round"/>' : '');
    for (let i = 0; i < n; i++) o += box(560, 150 + i * 105, 580, 85, COL[i], '') + T(850, 210 + i * 105, 42, 700, INK, [clues[i]]);
    if (!n) o += T(850, 340, 54, 700, INK, ['Is this person real?']);
    frames.push(svg(o + (n === 4 ? T(850, 620, 36, 400, INK, ['Clues fade. Always check the source.']) : '')));
  }
  return frames;
}

function portfolio() {
  const cards = [['Build', 'something small'], ['Write', 'what you learned'], ['Share', 'safely, no private info']];
  return [0, 1, 2, 3].map((n) => {
    let o = head('Make a portfolio piece');
    cards.forEach((c, i) => { if (i < n) o += box(50 + i * 380, 170, 340, 380, COL[i]) + T(220 + i * 380, 300, 54, 700, INK, [c[0]]) + T(220 + i * 380, 380, 36, 400, INK, [c[1]]); });
    return svg(o + (n === 3 ? T(600, 625, 40, 700, INK, ['Say where AI helped.']) : ''));
  });
}

const GIFS = [
  ['ai1-what-ai-is', 'next-word', 1.1, nextWord()],
  ['ai1-what-ai-is', 'check-loop', 1.2, cycle('Trust, but check', [['Ask', 'Get an', 'answer'], ['Doubt', 'Could it', 'be wrong?'], ['Verify', 'Real source']])],
  ['ai2-building-with-ai', 'dev-loop', 1.2, cycle('The developer loop', [['Plan', 'Decide what', 'to build'], ['Ask', 'Clear', 'prompt'], ['Read', 'Understand', 'the code'], ['Test', 'Run it,', 'break it']])],
  ['ai2-building-with-ai', 'prompt-refine', 0.9, promptRefine()],
  ['ai3-mini-project', 'project-loop', 1.2, cycle('The project loop', [['Idea', 'Small and', 'clear'], ['Prompt', 'Ask AI to', 'build it'], ['Run', 'Open in', 'browser'], ['Tweak', 'Change', 'one thing']])],
  ['ai3-mini-project', 'game-demo', 1, guessGame()],
  ['ai4-using-ai-honestly', 'learning-growth', 1, growth('What you keep over time', 'Try first, then ask', 'Copy the answer', 'An idea, not measured data')],
  ['ai4-using-ai-honestly', 'factcheck-loop', 1.2, cycle('A quick fact check', [['Spot', 'Pick the', 'key claim'], ['Find', 'A real', 'source'], ['Compare', 'Does it', 'match?']])],
  ['ai5-safety-privacy', 'scam-warning', 0.9, scam()],
  ['ai5-safety-privacy', 'deepfake-clues', 0.9, deepfake()],
  ['ai6-careers-and-future', 'skills-growth', 1, growth('Skills grow with practice', 'Keep practicing', 'Stop learning', 'An idea, not measured data')],
  ['ai6-careers-and-future', 'portfolio-build', 0.9, portfolio()],
];

if (dry) { console.log(`OK: dry run, ${GIFS.length} GIFs, ${GIFS.reduce((a, g) => a + g[3].length, 0)} frames`); process.exit(0); }
const browser = BROWSERS.find(existsSync);
if (!browser) { console.error('FAILED: no Edge or Chrome found'); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), 'aigif-'));
try {
  for (const [lesson, name, fps, frames] of GIFS) {
    const d = join(tmp, name); mkdirSync(d);
    const all = [...frames, frames[frames.length - 1]]; // hold the last frame one extra beat
    all.forEach((s, i) => {
      const n = String(i).padStart(2, '0');
      writeFileSync(join(d, `f${n}.svg`), s);
      execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(tmp, 'profile')}`, '--default-background-color=FFFBEBFF', `--window-size=1200,675`, `--screenshot=${join(d, `f${n}.png`)}`, pathToFileURL(join(d, `f${n}.svg`)).href], { stdio: 'ignore', timeout: 60000 });
    });
    const out = join(root, 'content', 'lessons', lesson, 'media', name + '.gif');
    const vf = 'scale=800:-1:flags=lanczos';
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(d, 'f%02d.png'), '-vf', `${vf},split[a][b];[a]palettegen=max_colors=32[p];[b][p]paletteuse=dither=none`, '-loop', '0', out], { stdio: 'inherit' });
    console.log(`${lesson}/${name}.gif ${Math.round(statSync(out).size / 1024)} KB`);
  }
  console.log('OK');
} catch (e) { console.error('FAILED: ' + e.message); process.exitCode = 1; } finally { rmSync(tmp, { recursive: true, force: true }); }
