const test = require('node:test');
const assert = require('node:assert/strict');
const { transition } = require('../src/state');

test('state transitions: ALT_C toggles between hidden and following', () => {
  assert.equal(transition('hidden', 'ALT_C'), 'following');
  assert.equal(transition('following', 'ALT_C'), 'hidden');
  assert.equal(transition('engaged', 'ALT_C'), 'hidden');
  assert.equal(transition('answering', 'ALT_C'), 'hidden');
});

test('state transitions: CTRL_HOLD engages from following', () => {
  assert.equal(transition('following', 'CTRL_HOLD'), 'engaged');
  assert.equal(transition('hidden', 'CTRL_HOLD'), 'hidden');
  assert.equal(transition('answering', 'CTRL_HOLD'), 'answering'); // Ignored in answering
});

test('state transitions: disengage returns to following', () => {
  assert.equal(transition('engaged', 'ESC'), 'following');
  assert.equal(transition('engaged', 'CTRL_RELEASE_OUTSIDE'), 'following');
  assert.equal(transition('engaged', 'DISENGAGE'), 'following');
});

test('state transitions: SUBMIT enters answering from engaged', () => {
  assert.equal(transition('engaged', 'SUBMIT'), 'answering');
  assert.equal(transition('answering', 'ESC'), 'following');
});
