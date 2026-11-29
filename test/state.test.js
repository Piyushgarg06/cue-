const test = require('node:test');
const assert = require('node:assert/strict');
const { transition } = require('../src/state');

test('state transitions: ALT_C toggles between hidden and following', () => {
  assert.equal(transition('hidden', 'ALT_C'), 'following');
  assert.equal(transition('following', 'ALT_C'), 'hidden');
  assert.equal(transition('engaged', 'ALT_C'), 'hidden');
  assert.equal(transition('browsing', 'ALT_C'), 'hidden');
});

test('state transitions: CTRL_HOLD engages from following', () => {
  assert.equal(transition('following', 'CTRL_HOLD'), 'engaged');
  assert.equal(transition('hidden', 'CTRL_HOLD'), 'hidden');
  assert.equal(transition('browsing', 'CTRL_HOLD'), 'browsing'); // Ignored in browsing
});

test('state transitions: disengage returns to following', () => {
  assert.equal(transition('engaged', 'ESC'), 'following');
  assert.equal(transition('engaged', 'CTRL_RELEASE_OUTSIDE'), 'following');
  assert.equal(transition('engaged', 'DISENGAGE'), 'following');
});

test('state transitions: SUBMIT enters browsing from engaged', () => {
  assert.equal(transition('engaged', 'SUBMIT'), 'browsing');
  assert.equal(transition('browsing', 'ESC'), 'following');
});
