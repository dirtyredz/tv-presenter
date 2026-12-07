// Entry: loads the catalog, owns all remote input, and switches between the picker and a lesson.
import { keyToCommand, lessonStep, createRepeatFilter } from './shared/commands.js';
import { validateCatalog, validateLesson, lessonPath } from './shared/lesson.js';
import { createPicker } from './picker.js';
import { openLesson } from './presenter.js';

var pickerEl = document.getElementById('picker');
var lessonEl = document.getElementById('lesson');
var repeat = createRepeatFilter();
var mode = 'picker';
var lesson = null;
var lessonId = 'none';
var beacons = 0;
var beaconTimer = null;

// One-shot rendering facts for the server access log (the TV has no console); at most 3 per page load.
function beacon() {
  if (beacons >= 3) return;
  beacons++;
  var fs = parseFloat(getComputedStyle(document.body).fontSize);
  var q = { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio, fs: fs, sw: screen.width, sh: screen.height,
    lesson: lesson ? lessonId : 'none', slide: lesson ? lesson.index() : 0, fit: lesson ? lesson.fit() : 1 };
  new Image().src = '/beacon.gif?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
}

var picker = createPicker(pickerEl, { onOpen: startLesson, onExit: exitApp });

function getJson(path) {
  return fetch(path, { cache: 'no-cache' }).then(function (res) {
    if (!res.ok) throw new Error(path + ' returned ' + res.status);
    return res.json();
  });
}

function exitApp() {
  try {
    if (typeof tizen !== 'undefined' && tizen.application) {
      tizen.application.getCurrentApplication().exit();
      return;
    }
  } catch (e) {
    // fall through to window.close
  }
  window.close();
  picker.showMessage('Use the Home button to leave.');
}

function scaleStage() {
  var scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  pickerEl.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
}

function showPicker() {
  if (lesson) lesson.destroy();
  lesson = null;
  mode = 'picker';
  pickerEl.hidden = false;
  picker.show();
}

function startLesson(entry) {
  mode = 'loading';
  picker.showMessage('Opening ' + entry.title + '...');
  getJson(lessonPath(entry.id)).then(function (data) {
    var check = validateLesson(data, entry.id);
    if (!check.ok) throw new Error(check.errors[0]);
    pickerEl.hidden = true;
    return openLesson(lessonEl, data, 'lessons/' + entry.id + '/');
  }).then(function (presenter) {
    lesson = presenter;
    lessonId = entry.id;
    mode = 'lesson';
    picker.showMessage('');
    beacon();
  }).catch(function (err) {
    showPicker();
    picker.showMessage("Sorry, that lesson can't open: " + err.message);
  });
}

function lessonCommand(cmd) {
  var result = lessonStep({ index: lesson.index(), count: lesson.count, isVideo: lesson.isVideo() }, cmd);
  if (result.action && result.action.type === 'picker') showPicker();
  else if (result.action && result.action.type === 'toggleVideo') lesson.toggleVideo();
  else lesson.go(result.index);
}

window.addEventListener('keydown', function (e) {
  var cmd = keyToCommand(e.keyCode);
  if (!cmd) return;
  e.preventDefault();
  e.stopPropagation();
  if (!repeat.accept(e.keyCode, Date.now(), e.repeat)) return;
  if (mode === 'picker') picker.command(cmd);
  else if (mode === 'lesson') lessonCommand(cmd);
}, true);

window.addEventListener('keyup', function (e) { repeat.release(e.keyCode); }, true);
window.addEventListener('resize', function () {
  scaleStage();
  clearTimeout(beaconTimer);
  beaconTimer = setTimeout(beacon, 1000);
});
scaleStage();
beacon();

getJson('catalog.json').then(function (catalog) {
  var check = validateCatalog(catalog);
  if (!check.ok) throw new Error(check.errors[0]);
  picker.setCatalog(catalog);
}).catch(function (err) {
  picker.showMessage("Can't load the lessons: " + err.message);
});
