// Node-side content check: validates catalog.json and every lesson it lists, and confirms each
// referenced media file exists inside its lesson folder. Used by the build and the tests.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { validateCatalog, validateLesson, lessonPath, catalogLessons } from './lesson.js';

function readJson(file, errors, label) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    errors.push(label + ': ' + (existsSync(file) ? 'invalid JSON (' + e.message + ')' : 'file not found'));
    return null;
  }
}

function checkFile(lessonDir, rel, errors, label) {
  const file = join(lessonDir, ...rel.split('/'));
  if (!existsSync(file) || !statSync(file).isFile()) errors.push(label + ': media "' + rel + '" not found');
}

// Returns { ok, errors, files } where files lists content paths (relative to contentDir) to publish.
export function checkContent(contentDir) {
  const errors = [];
  const files = ['catalog.json'];
  const catalog = readJson(join(contentDir, 'catalog.json'), errors, 'catalog.json');
  if (!catalog) return { ok: false, errors, files };
  const cat = validateCatalog(catalog);
  errors.push(...cat.errors);
  if (!cat.ok) return { ok: false, errors, files };

  for (const entry of catalogLessons(catalog)) {
    const rel = lessonPath(entry.id);
    const lessonDir = join(contentDir, 'lessons', entry.id);
    const lesson = readJson(join(contentDir, ...rel.split('/')), errors, rel);
    if (!lesson) continue;
    const result = validateLesson(lesson, entry.id);
    errors.push(...result.errors.map((e) => rel + ': ' + e));
    files.push(rel);
    for (const media of result.media) {
      checkFile(lessonDir, media, errors, rel);
      files.push('lessons/' + entry.id + '/' + media);
    }
    if (entry.cover) {
      checkFile(lessonDir, entry.cover, errors, 'catalog.json (' + entry.id + ' cover)');
      files.push('lessons/' + entry.id + '/' + entry.cover);
    }
  }
  return { ok: errors.length === 0, errors, files: [...new Set(files)] };
}
