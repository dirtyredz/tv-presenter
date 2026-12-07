// Writes content/lessons/alphabet and content/lessons/numbers (lesson.json + simple SVG pictures + covers).
// Deterministic. The generated files ARE the content: after running once they can be edited by hand.
// Run: node scripts/content/generate-abc-numbers.mjs [contentDir]   (default: <repo>/content)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const contentDir = process.argv[2] || join(root, 'content');

const W = 900;
const H = 500;
const BG = '#fff1cc';
const FONT = 'font-family="Arial, sans-serif" font-weight="700"';

function svg(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="40" fill="${BG}"/>${inner}</svg>\n`;
}
const st = (fill, stroke, w = 10) => `fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const eyes = (x1, x2, y, r = 14) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="#2b2d42"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#2b2d42"/>`;

// Pictures are drawn in a 400x400 box, placed in the middle of the 900x500 card.
const PICTURES = {
  a: ['Apple', 'A big red apple with a green leaf', `<rect x="190" y="50" width="20" height="70" rx="8" fill="#6f4518"/><ellipse cx="250" cy="90" rx="55" ry="26" transform="rotate(-25 250 90)" fill="#80ed99" stroke="#2d6a4f" stroke-width="8"/><path d="M200 110 C120 60 40 150 60 250 C80 350 160 380 200 350 C240 380 320 350 340 250 C360 150 280 60 200 110Z" ${st('#e63946', '#9d0208')}/>`],
  b: ['Ball', 'A red and blue beach ball', `<circle cx="200" cy="200" r="150" ${st('#4cc9f0', '#3a86ff')}/><path d="M200 50 C140 120 140 280 200 350 C260 280 260 120 200 50Z" fill="#ffd166" stroke="#e76f51" stroke-width="10"/><path d="M60 150 C140 190 260 190 340 150" fill="none" stroke="#e63946" stroke-width="14" stroke-linecap="round"/>`],
  c: ['Cat', 'A friendly gray cat face', `<polygon points="90,120 100,20 180,80" ${st('#adb5bd', '#495057')}/><polygon points="310,120 300,20 220,80" ${st('#adb5bd', '#495057')}/><circle cx="200" cy="220" r="145" ${st('#adb5bd', '#495057')}/>${eyes(150, 250, 190, 18)}<polygon points="185,235 215,235 200,255" fill="#ff8fa3"/><path d="M200 255 Q180 285 160 270 M200 255 Q220 285 240 270" fill="none" stroke="#495057" stroke-width="7" stroke-linecap="round"/><path d="M40 230 L120 240 M40 280 L120 260 M360 230 L280 240 M360 280 L280 260" stroke="#495057" stroke-width="6" stroke-linecap="round"/>`],
  d: ['Dog', 'A happy brown dog with floppy ears', `<ellipse cx="85" cy="190" rx="50" ry="105" transform="rotate(12 85 190)" ${st('#7f4f24', '#4a2c0f')}/><ellipse cx="315" cy="190" rx="50" ry="105" transform="rotate(-12 315 190)" ${st('#7f4f24', '#4a2c0f')}/><circle cx="200" cy="200" r="130" ${st('#c68b59', '#4a2c0f')}/>${eyes(155, 245, 170, 16)}<ellipse cx="200" cy="235" rx="32" ry="24" fill="#2b2d42"/><path d="M200 258 L200 285 M165 285 Q200 320 235 285" fill="none" stroke="#2b2d42" stroke-width="8" stroke-linecap="round"/><path d="M180 295 Q200 350 220 295Z" fill="#ff8fa3"/>`],
  e: ['Egg', 'A speckled egg', `<ellipse cx="200" cy="215" rx="115" ry="150" ${st('#fffcf2', '#bc8a5f')}/><circle cx="160" cy="150" r="14" fill="#e9c46a"/><circle cx="240" cy="210" r="18" fill="#e9c46a"/><circle cx="170" cy="280" r="16" fill="#e9c46a"/><circle cx="235" cy="120" r="10" fill="#e9c46a"/>`],
  f: ['Fish', 'An orange fish swimming', `<polygon points="290,200 390,110 390,290" ${st('#ff9f1c', '#e76f51')}/><ellipse cx="190" cy="200" rx="170" ry="105" ${st('#ffb703', '#e76f51')}/><circle cx="110" cy="170" r="20" fill="#fff" stroke="#2b2d42" stroke-width="6"/><circle cx="114" cy="170" r="8" fill="#2b2d42"/><path d="M60 220 Q80 245 100 225" fill="none" stroke="#2b2d42" stroke-width="7" stroke-linecap="round"/><path d="M200 120 Q230 200 200 285 M250 130 Q275 200 250 275" fill="none" stroke="#e76f51" stroke-width="7"/>`],
  g: ['Grapes', 'A bunch of purple grapes', `<rect x="192" y="30" width="16" height="70" rx="8" fill="#6f4518"/><ellipse cx="255" cy="70" rx="55" ry="24" transform="rotate(-20 255 70)" fill="#80ed99" stroke="#2d6a4f" stroke-width="8"/>${[[130, 140], [200, 140], [270, 140], [165, 205], [235, 205], [200, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="42" ${st('#9b5de5', '#5a189a', 8)}/>`).join('')}<circle cx="200" cy="345" r="42" ${st('#9b5de5', '#5a189a', 8)}/>`],
  h: ['Hat', 'A tall blue hat with a yellow band', `<rect x="110" y="40" width="180" height="230" rx="30" ${st('#3a86ff', '#1d3557')}/><rect x="110" y="205" width="180" height="50" fill="#ffd166" stroke="#1d3557" stroke-width="10"/><ellipse cx="200" cy="300" rx="190" ry="45" ${st('#3a86ff', '#1d3557')}/>`],
  i: ['Igloo', 'A white igloo made of ice blocks', `<path d="M30 340 A170 170 0 0 1 370 340Z" ${st('#e0f4ff', '#4895ef')}/><path d="M85 250 L315 250 M60 295 L340 295 M200 170 L200 250 M130 250 L130 295 M270 250 L270 295 M90 295 L90 340 M310 295 L310 340" fill="none" stroke="#4895ef" stroke-width="7"/><path d="M155 340 L155 290 A45 45 0 0 1 245 290 L245 340Z" ${st('#3a5a8c', '#1d3557', 8)}/>`],
  j: ['Jar', 'A jar full of red jam', `<rect x="110" y="40" width="180" height="55" rx="14" ${st('#ffd166', '#bc6c25')}/><rect x="80" y="95" width="240" height="270" rx="50" ${st('#e0f4ff', '#4895ef')}/><rect x="100" y="170" width="200" height="175" rx="35" fill="#e63946"/><rect x="130" y="205" width="140" height="80" rx="14" fill="#fff" stroke="#bc6c25" stroke-width="6"/><path d="M165 245 L235 245" stroke="#bc6c25" stroke-width="8" stroke-linecap="round"/>`],
  k: ['Kite', 'A diamond kite with a long tail', `<polygon points="200,20 320,150 200,280 80,150" ${st('#ef476f', '#9d0208')}/><path d="M200 20 L200 280 M80 150 L320 150" stroke="#fff" stroke-width="8"/><path d="M200 280 Q150 320 200 345 Q250 370 200 395" fill="none" stroke="#3a86ff" stroke-width="7"/><polygon points="170,325 200,345 170,365" fill="#ffd166"/><polygon points="230,355 200,375 230,395" fill="#80ed99"/>`],
  l: ['Lion', 'A lion with a big golden mane', `<circle cx="200" cy="205" r="185" ${st('#f4a261', '#bc6c25')}/><circle cx="200" cy="215" r="115" ${st('#ffd166', '#bc6c25')}/><circle cx="105" cy="115" r="30" ${st('#ffd166', '#bc6c25', 8)}/><circle cx="295" cy="115" r="30" ${st('#ffd166', '#bc6c25', 8)}/>${eyes(160, 240, 185, 14)}<polygon points="180,225 220,225 200,250" fill="#7f4f24"/><path d="M200 250 Q180 285 150 270 M200 250 Q220 285 250 270" fill="none" stroke="#7f4f24" stroke-width="7" stroke-linecap="round"/>`],
  m: ['Moon', 'A yellow crescent moon with stars', `<path d="M250 40 A170 170 0 1 0 250 360 A135 135 0 1 1 250 40Z" ${st('#ffd166', '#e9a000')}/><polygon points="320,100 330,130 362,130 336,150 346,182 320,162 294,182 304,150 278,130 310,130" fill="#ffd166"/><polygon points="355,250 361,268 380,268 365,279 371,298 355,287 339,298 345,279 330,268 349,268" fill="#ffd166"/>`],
  n: ['Nest', 'A nest of twigs with three eggs', `<ellipse cx="130" cy="190" rx="52" ry="68" ${st('#bde0fe', '#4895ef', 8)}/><ellipse cx="205" cy="175" rx="52" ry="68" ${st('#ffe5ec', '#ef476f', 8)}/><ellipse cx="275" cy="195" rx="52" ry="68" ${st('#d8f3dc', '#2d6a4f', 8)}/><path d="M30 230 Q200 420 370 230 Q200 290 30 230Z" ${st('#bc6c25', '#6f4518')}/><path d="M70 270 Q200 340 330 270 M110 300 Q200 350 290 300" fill="none" stroke="#6f4518" stroke-width="6"/>`],
  o: ['Orange', 'A round orange with a leaf', `<circle cx="200" cy="225" r="150" ${st('#ff9f1c', '#e76f51')}/><ellipse cx="235" cy="70" rx="55" ry="26" transform="rotate(-25 235 70)" fill="#80ed99" stroke="#2d6a4f" stroke-width="8"/><circle cx="200" cy="82" r="10" fill="#2d6a4f"/><path d="M130 190 Q150 160 180 175 M240 290 Q270 270 285 240" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.6"/>`],
  p: ['Pig', 'A pink pig with a round snout', `<polygon points="95,110 80,20 170,70" ${st('#ff8fa3', '#c9184a')}/><polygon points="305,110 320,20 230,70" ${st('#ff8fa3', '#c9184a')}/><circle cx="200" cy="215" r="150" ${st('#ffb3c1', '#c9184a')}/>${eyes(145, 255, 170, 16)}<ellipse cx="200" cy="255" rx="62" ry="45" ${st('#ff8fa3', '#c9184a', 8)}/><ellipse cx="180" cy="255" rx="9" ry="15" fill="#9d0208"/><ellipse cx="220" cy="255" rx="9" ry="15" fill="#9d0208"/>`],
  q: ['Queen', 'A golden queen crown with jewels', `<polygon points="40,320 40,120 120,210 200,60 280,210 360,120 360,320" ${st('#ffd166', '#bc6c25')}/><rect x="40" y="300" width="320" height="55" rx="12" ${st('#ffb703', '#bc6c25')}/><circle cx="40" cy="115" r="22" fill="#ef476f"/><circle cx="200" cy="55" r="26" fill="#3a86ff"/><circle cx="360" cy="115" r="22" fill="#ef476f"/><circle cx="120" cy="328" r="14" fill="#80ed99"/><circle cx="200" cy="328" r="14" fill="#ef476f"/><circle cx="280" cy="328" r="14" fill="#80ed99"/>`],
  r: ['Rainbow', 'A rainbow with seven colors', ['#e63946', '#ff9f1c', '#ffd166', '#80ed99', '#4cc9f0', '#9b5de5'].map((c, i) => `<path d="M${15 + i * 24} 330 A${185 - i * 24} ${185 - i * 24} 0 0 1 ${385 - i * 24} 330" fill="none" stroke="${c}" stroke-width="26"/>`).join('') + `<ellipse cx="45" cy="345" rx="55" ry="32" fill="#fff"/><ellipse cx="355" cy="345" rx="55" ry="32" fill="#fff"/>`],
  s: ['Sun', 'A smiling yellow sun', `${Array.from({ length: 12 }, (_, i) => `<line x1="200" y1="20" x2="200" y2="75" stroke="#ff9f1c" stroke-width="18" stroke-linecap="round" transform="rotate(${i * 30} 200 200)"/>`).join('')}<circle cx="200" cy="200" r="105" ${st('#ffd166', '#ff9f1c')}/>${eyes(165, 235, 180, 12)}<path d="M150 225 Q200 280 250 225" fill="none" stroke="#2b2d42" stroke-width="9" stroke-linecap="round"/>`],
  t: ['Tree', 'A big green tree with a brown trunk', `<rect x="165" y="200" width="70" height="170" rx="12" ${st('#9c6644', '#6f4518')}/><circle cx="200" cy="135" r="105" ${st('#52b788', '#2d6a4f')}/><circle cx="125" cy="190" r="70" ${st('#52b788', '#2d6a4f')}/><circle cx="275" cy="190" r="70" ${st('#52b788', '#2d6a4f')}/><circle cx="170" cy="130" r="14" fill="#e63946"/><circle cx="250" cy="170" r="14" fill="#e63946"/><circle cx="140" cy="200" r="14" fill="#e63946"/>`],
  u: ['Umbrella', 'A red and yellow umbrella', `<path d="M20 200 A180 160 0 0 1 380 200 Q340 170 300 200 Q250 165 200 200 Q150 165 100 200 Q60 170 20 200Z" ${st('#ef476f', '#9d0208')}/><path d="M200 40 Q150 100 200 200 M200 40 Q250 100 200 200" fill="none" stroke="#ffd166" stroke-width="12"/><path d="M200 200 L200 330 Q200 375 160 365" fill="none" stroke="#495057" stroke-width="14" stroke-linecap="round"/>`],
  v: ['Van', 'A small blue delivery van', `<path d="M20 310 L20 150 Q20 120 50 120 L250 120 L250 310Z" ${st('#4cc9f0', '#3a86ff')}/><path d="M250 190 L320 190 L380 250 L380 310 L250 310Z" ${st('#4cc9f0', '#3a86ff')}/><path d="M280 215 L320 215 L350 250 L280 250Z" fill="#fff" stroke="#3a86ff" stroke-width="6"/><rect x="60" y="160" width="150" height="80" rx="10" fill="#ffd166" stroke="#3a86ff" stroke-width="6"/><circle cx="110" cy="320" r="42" ${st('#2b2d42', '#2b2d42', 4)}/><circle cx="110" cy="320" r="16" fill="#adb5bd"/><circle cx="310" cy="320" r="42" ${st('#2b2d42', '#2b2d42', 4)}/><circle cx="310" cy="320" r="16" fill="#adb5bd"/>`],
  w: ['Whale', 'A blue whale spouting water', `<path d="M60 320 Q20 160 190 150 Q330 150 340 260 Q390 220 385 170 Q430 250 375 320 Q350 335 340 300 Q300 360 190 360 Q100 360 60 320Z" ${st('#4895ef', '#1d3557')}/><path d="M80 300 Q200 350 330 290" fill="none" stroke="#bde0fe" stroke-width="12" stroke-linecap="round"/><circle cx="130" cy="240" r="13" fill="#2b2d42"/><path d="M185 150 L185 85 M185 85 Q150 50 130 70 M185 85 Q220 50 240 70" fill="none" stroke="#4cc9f0" stroke-width="12" stroke-linecap="round"/>`],
  x: ['Xylophone', 'A rainbow xylophone with two mallets', `<polygon points="30,360 100,60 130,60 70,360" ${st('#9c6644', '#6f4518', 8)}/><polygon points="370,360 300,60 270,60 330,360" ${st('#9c6644', '#6f4518', 8)}/>${['#e63946', '#ff9f1c', '#ffd166', '#80ed99', '#4cc9f0', '#9b5de5'].map((c, i) => `<rect x="${72 + i * 42}" y="${80 + i * 8}" width="34" height="${230 - i * 16}" rx="10" fill="${c}" stroke="#2b2d42" stroke-width="5"/>`).join('')}`],
  y: ['Yo-yo', 'A red yo-yo on a string', `<path d="M200 10 L200 120" stroke="#2b2d42" stroke-width="8"/><circle cx="200" cy="235" r="130" ${st('#ef476f', '#9d0208')}/><circle cx="200" cy="235" r="85" ${st('#ffd166', '#bc6c25', 8)}/><circle cx="200" cy="235" r="30" ${st('#ef476f', '#9d0208', 8)}/>`],
  z: ['Zebra', 'A black and white striped zebra face', `<polygon points="120,110 110,15 175,75" ${st('#ffffff', '#2b2d42', 8)}/><polygon points="280,110 290,15 225,75" ${st('#ffffff', '#2b2d42', 8)}/><rect x="110" y="70" width="180" height="320" rx="80" ${st('#ffffff', '#2b2d42')}/>${[100, 140, 180].map((y) => `<path d="M112 ${y} L170 ${y + 14} M288 ${y} L230 ${y + 14}" stroke="#2b2d42" stroke-width="16" stroke-linecap="round"/>`).join('')}<path d="M200 70 L200 160" stroke="#2b2d42" stroke-width="16" stroke-linecap="round"/>${eyes(160, 240, 190, 13)}<rect x="125" y="280" width="150" height="100" rx="50" fill="#2b2d42"/><ellipse cx="170" cy="325" rx="11" ry="16" fill="#fff"/><ellipse cx="230" cy="325" rx="11" ry="16" fill="#fff"/>`]
};

// Counting objects, each drawn inside a 120x120 cell centred on (0,0).
const OBJECTS = [
  { name: 'star', plural: 'stars', draw: () => `<polygon points="0,-55 16,-18 56,-16 24,10 35,50 0,28 -35,50 -24,10 -56,-16 -16,-18" ${st('#ffd166', '#e9a000', 8)}/>` },
  { name: 'apple', plural: 'apples', draw: () => `<circle cx="0" cy="8" r="46" ${st('#e63946', '#9d0208', 8)}/><rect x="-4" y="-48" width="8" height="22" rx="4" fill="#6f4518"/><ellipse cx="18" cy="-38" rx="20" ry="9" transform="rotate(-25 18 -38)" fill="#80ed99"/>` },
  { name: 'ball', plural: 'balls', draw: () => `<circle cx="0" cy="0" r="48" ${st('#4cc9f0', '#3a86ff', 8)}/><path d="M-40 -20 Q0 10 40 -20" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>` },
  { name: 'fish', plural: 'fish', draw: () => `<polygon points="30,0 58,-26 58,26" ${st('#ff9f1c', '#e76f51', 7)}/><ellipse cx="0" cy="0" rx="42" ry="28" ${st('#ffb703', '#e76f51', 7)}/><circle cx="-18" cy="-6" r="6" fill="#2b2d42"/>` },
  { name: 'flower', plural: 'flowers', draw: () => `${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-30" r="20" fill="#ff8fa3" stroke="#c9184a" stroke-width="5" transform="rotate(${a})"/>`).join('')}<circle cx="0" cy="0" r="18" fill="#ffd166" stroke="#e9a000" stroke-width="5"/>` }
];
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

function countPicture(n, obj) {
  const rows = n <= 5 ? [n] : [5, n - 5];
  const gap = 150;
  let inner = '';
  rows.forEach((count, r) => {
    const y = rows.length === 1 ? 250 : 145 + r * 210;
    const x0 = W / 2 - ((count - 1) * gap) / 2;
    for (let i = 0; i < count; i++) inner += `<g transform="translate(${x0 + i * gap} ${y})">${obj.draw()}</g>`;
  });
  return svg(inner);
}

function coverAlphabet() {
  const colors = ['#e63946', '#3a86ff', '#2a9d8f'];
  return svg(['A', 'B', 'C'].map((l, i) => `<text x="${200 + i * 250}" y="320" text-anchor="middle" ${FONT} font-size="260" fill="${colors[i]}">${l}</text>`).join('') + `<text x="450" y="460" text-anchor="middle" ${FONT} font-size="60" fill="#e76f51">a b c</text>`);
}

function coverNumbers() {
  return svg(['1', '2', '3'].map((l, i) => `<text x="${200 + i * 250}" y="320" text-anchor="middle" ${FONT} font-size="260" fill="${['#e63946', '#3a86ff', '#2a9d8f'][i]}">${l}</text>`).join('') + `<g transform="translate(300 420) scale(0.5)">${OBJECTS[0].draw()}</g><g transform="translate(450 420) scale(0.5)">${OBJECTS[0].draw()}</g><g transform="translate(600 420) scale(0.5)">${OBJECTS[0].draw()}</g>`);
}

function write(lessonId, file, text) {
  const path = join(contentDir, 'lessons', lessonId, ...file.split('/'));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function lessonJson(lesson) {
  return JSON.stringify(lesson, null, 2) + '\n';
}

// ---- Alphabet ----
const letters = Object.keys(PICTURES);
const abcSlides = [{ type: 'text', title: 'The Alphabet', body: 'There are 26 letters.\nLet\'s say them together!' }];
for (const l of letters) {
  const [word, alt, art] = PICTURES[l];
  write('alphabet', `media/${l}.svg`, svg(`<g transform="translate(250 50)">${art}</g>`));
  const article = 'aeiou'.includes(l) ? 'An' : 'A';
  abcSlides.push({
    type: 'image',
    title: `${l.toUpperCase()} ${l}`,
    src: `media/${l}.svg`,
    alt,
    caption: `${l.toUpperCase()} is for ${word}.\n${article} ${word.toLowerCase()} starts with ${l.toUpperCase()}!`
  });
}
write('alphabet', 'media/cover.svg', coverAlphabet());
write('alphabet', 'lesson.json', lessonJson({ version: 1, id: 'alphabet', title: 'The Alphabet', ages: '4-6', slides: abcSlides }));

// ---- Numbers ----
const numSlides = [{ type: 'text', title: 'Numbers 1 to 10', body: 'Let\'s count from one to ten!' }];
for (let n = 1; n <= 10; n++) {
  const obj = OBJECTS[(n - 1) % OBJECTS.length];
  const counting = Array.from({ length: n }, (_, i) => i + 1).join(', ');
  write('numbers', `media/${n}.svg`, countPicture(n, obj));
  numSlides.push({
    type: 'image',
    title: `${n}  -  ${WORDS[n - 1]}`,
    src: `media/${n}.svg`,
    alt: `${n} ${n === 1 ? obj.name : obj.plural}`,
    caption: `Count with me: ${counting}!\n${WORDS[n - 1][0].toUpperCase() + WORDS[n - 1].slice(1)} ${n === 1 ? obj.name : obj.plural}.`
  });
}
write('numbers', 'media/cover.svg', coverNumbers());
write('numbers', 'lesson.json', lessonJson({ version: 1, id: 'numbers', title: 'Numbers 1 to 10', ages: '4-6', slides: numSlides }));

console.log('OK: wrote alphabet (26 letters) and numbers (1-10) under ' + join(contentDir, 'lessons'));
