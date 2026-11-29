const test = require('node:test');
const assert = require('node:assert/strict');
const { mapCursorTypeToTheme, THEME_LIGHT, THEME_DARK } = require('../src/pointer-theme');

test('maps white pointer (0, null, undefined) to light theme', () => {
  assert.equal(mapCursorTypeToTheme(0).name, 'light');
  assert.equal(mapCursorTypeToTheme(null).name, 'light');
  assert.equal(mapCursorTypeToTheme(undefined).name, 'light');
  assert.equal(mapCursorTypeToTheme(0).color, '#111111');
});

test('maps black pointer (1) to dark theme', () => {
  assert.equal(mapCursorTypeToTheme(1).name, 'dark');
  assert.equal(mapCursorTypeToTheme(1).color, '#eeeeee');
});

test('maps inverted pointer (2) to dark theme', () => {
  assert.equal(mapCursorTypeToTheme(2).name, 'dark');
  assert.equal(mapCursorTypeToTheme(2).color, '#eeeeee');
});

test('maps custom pointer (3) to dark theme', () => {
  assert.equal(mapCursorTypeToTheme(3).name, 'dark');
  assert.equal(mapCursorTypeToTheme(3).color, '#eeeeee');
});
