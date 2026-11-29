const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveSearchOrUrl } = require('../src/url-parser');

test('returns null for empty or non-string inputs', () => {
  assert.equal(resolveSearchOrUrl(''), null);
  assert.equal(resolveSearchOrUrl('   '), null);
  assert.equal(resolveSearchOrUrl(null), null);
  assert.equal(resolveSearchOrUrl(undefined), null);
});

test('handles explicit http and https schemes', () => {
  assert.equal(resolveSearchOrUrl('https://example.com'), 'https://example.com/');
  assert.equal(resolveSearchOrUrl('http://localhost:3000/path'), 'http://localhost:3000/path');
  assert.equal(resolveSearchOrUrl('https://sub.domain.org/query?a=1'), 'https://sub.domain.org/query?a=1');
});

test('prefixes https:// for single domain token with dot and no spaces', () => {
  assert.equal(resolveSearchOrUrl('example.com'), 'https://example.com/');
  assert.equal(resolveSearchOrUrl('news.ycombinator.com'), 'https://news.ycombinator.com/');
  assert.equal(resolveSearchOrUrl('github.com/Piyushgarg06'), 'https://github.com/Piyushgarg06');
});

test('formats search query when spaces exist or not a domain', () => {
  assert.equal(
    resolveSearchOrUrl('electron desktop app'),
    'https://www.google.com/search?q=electron%20desktop%20app'
  );
  assert.equal(
    resolveSearchOrUrl('what is 2 + 2?'),
    'https://www.google.com/search?q=what%20is%202%20%2B%202%3F'
  );
  assert.equal(
    resolveSearchOrUrl('not a domain'),
    'https://www.google.com/search?q=not%20a%20domain'
  );
});
