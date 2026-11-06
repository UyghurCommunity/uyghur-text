import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkbenchState } from '../workbench-state.js';

test('preview does not edit text; explicit apply supports multi-step undo and original restore', () => {
  const original = ' \ufeffئ\u200b\u200f\u200c ';
  const model = createWorkbenchState(original);
  model.preview({ removeDirectionalControls: true });
  assert.equal(model.snapshot().text, original);
  assert.equal(model.snapshot().canUndo, false);
  model.apply({ removeDirectionalControls: true });
  const step1 = ' \ufeffئ\u200b\u200c ';
  assert.equal(model.snapshot().text, step1);
  model.apply({ removeZeroWidthSpace: true });
  assert.equal(model.snapshot().text, ' \ufeffئ\u200c ');
  assert.equal(model.snapshot().original, original);
  assert.equal(model.undo().text, step1);
  assert.equal(model.undo().text, original);
  assert.equal(model.snapshot().canUndo, false);
  model.apply({ trim: true });
  assert.equal(model.restoreOriginal().text, original);
  assert.equal(model.snapshot().canRestore, false);
  assert.equal(model.snapshot().historyDepth, 0);
});

test('manual edits establish a new original and invalidate stale cleanup history', () => {
  const model = createWorkbenchState('ئ\u200b');
  model.apply({ removeZeroWidthSpace: true });
  model.replace('new 👨‍👩‍👧‍👦\u200f');
  assert.equal(model.snapshot().original, 'new 👨‍👩‍👧‍👦\u200f');
  assert.equal(model.snapshot().canUndo, false);
  assert.equal(model.undo().text, 'new 👨‍👩‍👧‍👦\u200f');
  model.apply({ removeDirectionalControls: true });
  assert.equal(model.restoreOriginal().text, 'new 👨‍👩‍👧‍👦\u200f');
});

test('no-op/failed cleanup does not create undo entries or corrupt the session', () => {
  const model = createWorkbenchState('ئ\u200c');
  model.apply();
  assert.equal(model.snapshot().historyDepth, 0);
  assert.throws(() => model.apply({ normalization: 'bad' }), TypeError);
  assert.throws(() => model.replace(null), TypeError);
  assert.equal(model.snapshot().text, 'ئ\u200c');
  assert.equal(model.snapshot().original, 'ئ\u200c');
  assert.equal(model.snapshot().historyDepth, 0);
  const snapshot = model.snapshot(); snapshot.text = 'corrupt';
  assert.equal(model.snapshot().text, 'ئ\u200c');
});
