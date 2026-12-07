// Lesson and catalog validation shared by the build, the tests and the browser.
// Pure functions only (no fs, no DOM). ES2018 syntax (Tizen 2020 = Chromium 69).
// Lessons are data: text is rendered with textContent, media must be a relative path inside the lesson folder.

var ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
var SEGMENT_RE = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
var IMAGE_EXT = /\.(png|jpe?g|svg|webp|gif)$/i;
var VIDEO_EXT = /\.mp4$/i;

var SLIDE_KEYS = {
  text: { required: [], optional: ['title', 'body'] },
  image: { required: ['src', 'alt'], optional: ['title', 'caption'] },
  video: { required: ['src'], optional: ['title', 'caption'] }
};

// True for a plain relative path such as "media/circle.svg": no scheme, no leading slash,
// no backslash, no "." / ".." segments, no empty segments.
export function isSafeMediaPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 200) return false;
  var parts = path.split('/');
  for (var i = 0; i < parts.length; i++) {
    if (!SEGMENT_RE.test(parts[i]) || parts[i] === '.' || parts[i] === '..') return false;
  }
  return true;
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function checkSlide(slide, n, errors) {
  var where = 'slide ' + (n + 1);
  if (!slide || typeof slide !== 'object' || Array.isArray(slide)) {
    errors.push(where + ': must be an object');
    return;
  }
  var spec = SLIDE_KEYS[slide.type];
  if (!spec) {
    errors.push(where + ': type must be text, image or video');
    return;
  }
  Object.keys(slide).forEach(function (key) {
    if (key !== 'type' && spec.required.indexOf(key) < 0 && spec.optional.indexOf(key) < 0) {
      errors.push(where + ': unknown field "' + key + '"');
    }
  });
  spec.required.concat(spec.optional).forEach(function (key) {
    if (key in slide && !isText(slide[key])) errors.push(where + ': "' + key + '" must be non-empty text');
  });
  spec.required.forEach(function (key) {
    if (!(key in slide)) errors.push(where + ': missing "' + key + '"');
  });
  if (slide.type === 'text' && !isText(slide.title) && !isText(slide.body)) {
    errors.push(where + ': text slide needs a title or body');
  }
  if ('src' in slide && isText(slide.src)) {
    var ext = slide.type === 'video' ? VIDEO_EXT : IMAGE_EXT;
    if (!isSafeMediaPath(slide.src)) errors.push(where + ': src must be a relative path inside the lesson folder');
    else if (!ext.test(slide.src)) errors.push(where + ': src has the wrong file type for a ' + slide.type + ' slide');
  }
}

// Returns { ok, errors, media } where media lists the relative media paths the lesson uses.
export function validateLesson(lesson, expectedId) {
  var errors = [];
  if (!lesson || typeof lesson !== 'object' || Array.isArray(lesson)) {
    return { ok: false, errors: ['lesson must be a JSON object'], media: [] };
  }
  if (lesson.version !== 1) errors.push('version must be 1');
  if (typeof lesson.id !== 'string' || !ID_RE.test(lesson.id)) errors.push('id must be lowercase words joined by dashes');
  else if (expectedId && lesson.id !== expectedId) errors.push('id "' + lesson.id + '" does not match its folder "' + expectedId + '"');
  if (!isText(lesson.title)) errors.push('title must be non-empty text');
  if (!isText(lesson.ages)) errors.push('ages must be text such as "5-7"');
  if (!Array.isArray(lesson.slides) || lesson.slides.length === 0) {
    errors.push('slides must be a non-empty list');
  } else {
    lesson.slides.forEach(function (slide, n) { checkSlide(slide, n, errors); });
  }
  var media = [];
  if (Array.isArray(lesson.slides)) {
    lesson.slides.forEach(function (slide) {
      if (slide && isSafeMediaPath(slide.src) && media.indexOf(slide.src) < 0) media.push(slide.src);
    });
  }
  return { ok: errors.length === 0, errors: errors, media: media };
}

// Catalog v2: { version: 2, title, sections: [{ id, title, lessons: [{ id, title, ages, cover? }] }] }.
// v1 ({ version: 1, title, lessons }) is still accepted and treated as one section.
// Each lesson lives at lessons/<id>/lesson.json; lesson ids are unique across all sections.
export function sectionsOf(catalog) {
  if (catalog.version === 1) return [{ id: 'lessons', title: catalog.title, lessons: catalog.lessons }];
  return catalog.sections;
}

export function catalogLessons(catalog) {
  return sectionsOf(catalog).reduce(function (all, section) { return all.concat(section.lessons); }, []);
}

function checkEntries(lessons, where, seen, errors) {
  if (!Array.isArray(lessons) || lessons.length === 0) {
    errors.push(where + ': lessons must be a non-empty list');
    return;
  }
  lessons.forEach(function (entry, n) {
    var at = where + ' lesson ' + (n + 1);
    if (!entry || typeof entry.id !== 'string' || !ID_RE.test(entry.id)) {
      errors.push(at + ': id must be lowercase words joined by dashes');
      return;
    }
    if (seen[entry.id]) errors.push(at + ': duplicate id "' + entry.id + '"');
    seen[entry.id] = true;
    if (!isText(entry.title)) errors.push(at + ': title must be non-empty text');
    if (!isText(entry.ages)) errors.push(at + ': ages must be text');
    if ('cover' in entry && !(isSafeMediaPath(entry.cover) && IMAGE_EXT.test(entry.cover))) {
      errors.push(at + ': cover must be a relative image path inside the lesson folder');
    }
  });
}

export function validateCatalog(catalog) {
  var errors = [];
  if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
    return { ok: false, errors: ['catalog must be a JSON object'] };
  }
  if (catalog.version !== 1 && catalog.version !== 2) errors.push('catalog version must be 1 or 2');
  if (!isText(catalog.title)) errors.push('catalog title must be non-empty text');
  var seen = {};
  if (catalog.version === 1) {
    checkEntries(catalog.lessons, 'catalog', seen, errors);
  } else if (catalog.version === 2) {
    if (!Array.isArray(catalog.sections) || catalog.sections.length === 0) {
      errors.push('catalog sections must be a non-empty list');
    } else {
      var ids = {};
      catalog.sections.forEach(function (section, n) {
        var where = 'catalog section ' + (n + 1);
        if (!section || typeof section !== 'object') {
          errors.push(where + ': must be an object');
          return;
        }
        if (typeof section.id !== 'string' || !ID_RE.test(section.id)) errors.push(where + ': id must be lowercase words joined by dashes');
        else if (ids[section.id]) errors.push(where + ': duplicate id "' + section.id + '"');
        ids[section.id] = true;
        if (!isText(section.title)) errors.push(where + ': title must be non-empty text');
        checkEntries(section.lessons, where, seen, errors);
      });
    }
  }
  return { ok: errors.length === 0, errors: errors };
}

export function lessonPath(id) {
  return 'lessons/' + id + '/lesson.json';
}
