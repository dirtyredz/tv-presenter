// Remote-control semantics shared by the hosted presenter and the tests.
// Pure functions only: no DOM, no Tizen. ES2018 syntax (Tizen 2020 = Chromium 69).

export var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, RETURN: 10009, ESCAPE: 27 };

var KEY_TO_COMMAND = {
  37: 'left',
  38: 'up',
  39: 'right',
  40: 'down',
  13: 'ok',
  10009: 'back',
  27: 'back'
};

export function keyToCommand(keyCode) {
  return KEY_TO_COMMAND[keyCode] || null;
}

// Picker: sections are rows of lesson cards, followed by one last row holding Exit.
// state = { row, col, rows } where rows lists each row's length (Exit row = 1, last).
// Up/Down change row (column clamped to the new row), Left/Right move within a row; nothing wraps.
// Returns { row, col, action } where action is null | { type: 'open', row, col } | { type: 'exit' }.
// Return at the picker stays put (never exits the app).
export function pickerStep(state, command) {
  var rows = state.rows;
  var row = state.row;
  var col = state.col;
  var exitRow = rows.length - 1;
  if (command === 'ok') {
    return { row: row, col: col, action: row === exitRow ? { type: 'exit' } : { type: 'open', row: row, col: col } };
  }
  if (command === 'left') col = Math.max(col - 1, 0);
  else if (command === 'right') col = Math.min(col + 1, rows[row] - 1);
  else if (command === 'up') row = Math.max(row - 1, 0);
  else if (command === 'down') row = Math.min(row + 1, exitRow);
  col = Math.min(col, rows[row] - 1);
  return { row: row, col: col, action: null };
}

// Lesson: index over `count` slides (the last one is the generated "The End" slide).
// Right/Down/OK advance, Left/Up/Return go back. Return on the first slide -> picker.
// OK on the end slide -> picker; Right/Down there stay. On a video slide OK toggles playback.
// Returns { index, action } where action is null | { type: 'picker' } | { type: 'toggleVideo' }.
export function lessonStep(state, command) {
  var index = state.index;
  var last = state.count - 1;
  if (command === 'ok' && state.isVideo) return { index: index, action: { type: 'toggleVideo' } };
  if (command === 'ok' && index === last) return { index: index, action: { type: 'picker' } };
  if (command === 'right' || command === 'down' || command === 'ok') {
    return { index: Math.min(index + 1, last), action: null };
  }
  if (command === 'back' && index === 0) return { index: 0, action: { type: 'picker' } };
  if (command === 'left' || command === 'up' || command === 'back') {
    return { index: Math.max(index - 1, 0), action: null };
  }
  return { index: index, action: null };
}

// Drops key repeat: a key held down (no keyup yet) is accepted again only after holdMs,
// and any second press of the same key within bounceMs is dropped.
export function createRepeatFilter(options) {
  var holdMs = (options && options.holdMs) || 500;
  var bounceMs = (options && options.bounceMs) || 120;
  var down = {};
  var lastAt = {};
  return {
    accept: function (keyCode, now, isRepeat) {
      var prev = lastAt[keyCode];
      if (prev !== undefined && now - prev < bounceMs) return false;
      if ((isRepeat || down[keyCode]) && prev !== undefined && now - prev < holdMs) return false;
      down[keyCode] = true;
      lastAt[keyCode] = now;
      return true;
    },
    release: function (keyCode) {
      down[keyCode] = false;
    }
  };
}
