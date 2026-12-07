import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateLesson, validateCatalog, isSafeMediaPath, catalogLessons } from '../src/content/lesson.js';
import { checkContent } from '../src/content/check-content.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function lesson(slides) {
  return { version: 1, id: 'demo', title: 'Demo', ages: '5-7', slides };
}

function fixture(lessonData, files) {
  const dir = mkdtempSync(join(tmpdir(), 'tvp-content-'));
  const catalog = { version: 1, title: 'Lessons', lessons: [{ id: 'demo', title: 'Demo', ages: '5-7' }] };
  writeFileSync(join(dir, 'catalog.json'), JSON.stringify(catalog));
  mkdirSync(join(dir, 'lessons', 'demo', 'media'), { recursive: true });
  writeFileSync(join(dir, 'lessons', 'demo', 'lesson.json'), JSON.stringify(lessonData));
  for (const f of files) writeFileSync(join(dir, 'lessons', 'demo', ...f.split('/')), 'x');
  return dir;
}

test('the shipped content is valid and every media file exists', () => {
  const result = checkContent(join(root, 'content'));
  assert.deepEqual(result.errors, []);
  assert.ok(result.files.includes('lessons/counting-and-shapes/lesson.json'));
  assert.ok(result.files.includes('lessons/counting-and-shapes/media/count-along.mp4'));
  for (const id of ['alphabet', 'numbers']) assert.ok(result.files.includes('lessons/' + id + '/lesson.json'), id);
});

test('a valid lesson passes and lists its media', () => {
  const r = validateLesson(lesson([
    { type: 'text', title: 'Hi' },
    { type: 'image', src: 'media/a.svg', alt: 'A' },
    { type: 'video', src: 'media/b.mp4' }
  ]), 'demo');
  assert.equal(r.ok, true, r.errors.join('; '));
  assert.deepEqual(r.media, ['media/a.svg', 'media/b.mp4']);
});

test('malformed lessons are rejected', () => {
  assert.equal(validateLesson(null).ok, false);
  assert.equal(validateLesson({ ...lesson([{ type: 'text', title: 'x' }]), version: 2 }).ok, false);
  assert.equal(validateLesson(lesson([])).ok, false);
  assert.equal(validateLesson(lesson([{ type: 'html', body: '<b>x</b>' }])).ok, false);
  assert.equal(validateLesson(lesson([{ type: 'text' }])).ok, false);
  assert.equal(validateLesson(lesson([{ type: 'text', title: 'x', html: '<script>' }])).ok, false);
  assert.equal(validateLesson(lesson([{ type: 'image', src: 'media/a.svg' }])).ok, false, 'alt required');
  assert.equal(validateLesson(lesson([{ type: 'video', src: 'media/a.webm' }])).ok, false, 'mp4 only');
  assert.equal(validateLesson(lesson([{ type: 'text', title: 'x' }]), 'other').ok, false, 'id must match folder');
});

test('external URLs, absolute paths and traversal are rejected', () => {
  for (const bad of ['https://example.com/a.png', '//cdn/a.png', '/media/a.png', '../a.png',
    'media/../../a.png', 'media\\a.png', 'C:/a.png', 'media//a.png', 'javascript:alert(1)', './a.png']) {
    assert.equal(isSafeMediaPath(bad), false, bad);
    assert.equal(validateLesson(lesson([{ type: 'image', src: bad, alt: 'x' }])).ok, false, bad);
  }
  assert.equal(isSafeMediaPath('media/circle.svg'), true);
});

test('catalog rejects duplicate ids and unsafe covers', () => {
  const entry = { id: 'a', title: 'A', ages: '5-7' };
  assert.equal(validateCatalog({ version: 1, title: 'L', lessons: [entry] }).ok, true);
  assert.equal(validateCatalog({ version: 1, title: 'L', lessons: [entry, entry] }).ok, false);
  assert.equal(validateCatalog({ version: 1, title: 'L', lessons: [{ ...entry, cover: '../x.png' }] }).ok, false);
});

test('missing media is reported', () => {
  const dir = fixture(lesson([{ type: 'image', src: 'media/gone.svg', alt: 'x' }]), []);
  try {
    const r = checkContent(dir);
    assert.equal(r.ok, false);
    assert.match(r.errors.join('\n'), /media "media\/gone.svg" not found/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a lesson with its media present passes the content check', () => {
  const dir = fixture(lesson([{ type: 'image', src: 'media/here.svg', alt: 'x' }]), ['media/here.svg']);
  try {
    assert.deepEqual(checkContent(dir).errors, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const entry = (id) => ({ id, title: id, ages: '5-7' });
const v2 = (sections) => ({ version: 2, title: 'Learn', sections });
const section = (id, ...ids) => ({ id, title: id, lessons: ids.map(entry) });

test('catalog v2 sections are valid and flatten in file order; v1 still works as one section', () => {
  const cat = v2([section('first', 'a', 'b'), section('second', 'c')]);
  assert.equal(validateCatalog(cat).ok, true);
  assert.deepEqual(catalogLessons(cat).map((e) => e.id), ['a', 'b', 'c']);
  const old = { version: 1, title: 'L', lessons: [entry('a')] };
  assert.equal(validateCatalog(old).ok, true);
  assert.deepEqual(catalogLessons(old).map((e) => e.id), ['a']);
});

test('catalog v2 rejects empty sections, duplicate ids and bad section fields', () => {
  assert.equal(validateCatalog(v2([])).ok, false, 'no sections');
  assert.equal(validateCatalog(v2([{ id: 'x', title: 'X', lessons: [] }])).ok, false, 'section with no lessons');
  assert.equal(validateCatalog(v2([section('s', 'a'), section('t', 'a')])).ok, false, 'lesson id repeated across sections');
  assert.equal(validateCatalog(v2([section('s', 'a'), section('s', 'b')])).ok, false, 'section id repeated');
  assert.equal(validateCatalog(v2([{ id: 's', lessons: [entry('a')] }])).ok, false, 'section title missing');
  assert.equal(validateCatalog({ version: 3, title: 'L', sections: [] }).ok, false);
});

test('a v2 catalog with a missing lesson folder or cover is reported', () => {
  const dir = fixture(lesson([{ type: 'text', title: 'Hi' }]), []);
  try {
    const cat = v2([section('s', 'demo'), section('t', 'ghost')]);
    cat.sections[0].lessons[0].cover = 'media/cover.svg';
    writeFileSync(join(dir, 'catalog.json'), JSON.stringify(cat));
    const r = checkContent(dir);
    assert.equal(r.ok, false);
    const text = r.errors.join('\n');
    assert.match(text, /demo cover.*not found/);
    assert.match(text, /lessons\/ghost\/lesson\.json: file not found/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
