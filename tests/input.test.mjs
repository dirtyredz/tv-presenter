import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyToCommand, pickerStep, lessonStep, createRepeatFilter, KEY } from '../src/input/commands.js';

test('remote keys map to commands; Return and Escape both mean back', () => {
  assert.equal(keyToCommand(KEY.LEFT), 'left');
  assert.equal(keyToCommand(KEY.UP), 'up');
  assert.equal(keyToCommand(KEY.RIGHT), 'right');
  assert.equal(keyToCommand(KEY.DOWN), 'down');
  assert.equal(keyToCommand(KEY.OK), 'ok');
  assert.equal(keyToCommand(KEY.RETURN), 'back');
  assert.equal(keyToCommand(KEY.ESCAPE), 'back');
  assert.equal(keyToCommand(65), null);
});

// Two sections (3 and 1 lessons) + Exit row: rows = [3, 1, 1]
const picker = (row, col, cmd) => pickerStep({ row, col, rows: [3, 1, 1] }, cmd);

test('picker Left/Right move within a section and stop at the ends', () => {
  assert.deepEqual(picker(0, 0, 'right'), { row: 0, col: 1, action: null });
  assert.deepEqual(picker(0, 2, 'right'), { row: 0, col: 2, action: null });
  assert.deepEqual(picker(0, 0, 'left'), { row: 0, col: 0, action: null });
  assert.deepEqual(picker(1, 0, 'right'), { row: 1, col: 0, action: null }, 'one-card section');
});

test('picker Up/Down move between sections, clamp the column, and stop at the ends', () => {
  assert.deepEqual(picker(0, 2, 'down'), { row: 1, col: 0, action: null });
  assert.deepEqual(picker(1, 0, 'down'), { row: 2, col: 0, action: null }, 'down reaches Exit');
  assert.deepEqual(picker(2, 0, 'down'), { row: 2, col: 0, action: null });
  assert.deepEqual(picker(2, 0, 'up'), { row: 1, col: 0, action: null });
  assert.deepEqual(picker(0, 1, 'up'), { row: 0, col: 1, action: null });
});

test('picker OK opens the focused lesson or exits from Exit; Return stays', () => {
  assert.deepEqual(picker(0, 1, 'ok').action, { type: 'open', row: 0, col: 1 });
  assert.deepEqual(picker(1, 0, 'ok').action, { type: 'open', row: 1, col: 0 });
  assert.deepEqual(picker(2, 0, 'ok').action, { type: 'exit' });
  assert.deepEqual(picker(0, 2, 'back'), { row: 0, col: 2, action: null });
  assert.deepEqual(pickerStep({ row: 0, col: 0, rows: [1] }, 'back'), { row: 0, col: 0, action: null }, 'Exit-only picker still ignores Return');
});

const lesson = (index, cmd, isVideo) => lessonStep({ index, count: 5, isVideo: !!isVideo }, cmd);

test('lesson Right/Down/OK advance and Left/Up/Return go back', () => {
  for (const cmd of ['right', 'down', 'ok']) assert.deepEqual(lesson(1, cmd), { index: 2, action: null }, cmd);
  for (const cmd of ['left', 'up', 'back']) assert.deepEqual(lesson(2, cmd), { index: 1, action: null }, cmd);
});

test('lesson boundaries: Return on the first slide goes to the picker, Left there stays', () => {
  assert.deepEqual(lesson(0, 'back'), { index: 0, action: { type: 'picker' } });
  assert.deepEqual(lesson(0, 'left'), { index: 0, action: null });
  assert.deepEqual(lesson(0, 'up'), { index: 0, action: null });
});

test('lesson end slide stays on Right/Down and OK returns to the picker', () => {
  assert.deepEqual(lesson(4, 'right'), { index: 4, action: null });
  assert.deepEqual(lesson(4, 'down'), { index: 4, action: null });
  assert.deepEqual(lesson(4, 'ok'), { index: 4, action: { type: 'picker' } });
  assert.deepEqual(lesson(4, 'back'), { index: 3, action: null });
});

test('OK on a video slide toggles playback instead of advancing', () => {
  assert.deepEqual(lesson(2, 'ok', true), { index: 2, action: { type: 'toggleVideo' } });
  assert.deepEqual(lesson(2, 'right', true), { index: 3, action: null });
});

test('repeat filter drops held-key repeats and bounces but accepts fresh presses', () => {
  const f = createRepeatFilter({ holdMs: 500, bounceMs: 120 });
  assert.equal(f.accept(39, 0, false), true);
  assert.equal(f.accept(39, 50, true), false, 'auto-repeat');
  assert.equal(f.accept(39, 300, false), false, 'still held, no keyup yet');
  assert.equal(f.accept(39, 600, true), true, 'held past holdMs moves on slowly');
  f.release(39);
  assert.equal(f.accept(39, 650, false), false, 'bounce within 120 ms');
  assert.equal(f.accept(39, 800, false), true, 'fresh press after release');
  assert.equal(f.accept(37, 810, false), true, 'other keys are independent');
});
