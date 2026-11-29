const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveUrl, formatDisplayUrl, SEARCH_ENGINE_PREFIX } = require('../src/url-parser');

test('resolveUrl: explicit http and https schemes', () => {
  assert.equal(resolveUrl('https://example.com/test'), 'https://example.com/test');
  assert.equal(resolveUrl('http://insecure.site'), 'http://insecure.site/');
});

test('resolveUrl: domains without scheme prefix https', () => {
  assert.equal(resolveUrl('github.com'), 'https://github.com/');
  assert.equal(resolveUrl('news.ycombinator.com/news'), 'https://news.ycombinator.com/news');
});

test('resolveUrl: localhost and IPv4 prefix http', () => {
  assert.equal(resolveUrl('localhost:3000'), 'http://localhost:3000/');
  assert.equal(resolveUrl('127.0.0.1:8080'), 'http://127.0.0.1:8080/');
});

test('resolveUrl: search query fallback for freeform text', () => {
  assert.equal(resolveUrl('electron desktop app tutorial'), `${SEARCH_ENGINE_PREFIX}electron%20desktop%20app%20tutorial`);
  assert.equal(resolveUrl('hello world'), `${SEARCH_ENGINE_PREFIX}hello%20world`);
});

test('resolveUrl: disallowed schemes treated as search queries', () => {
  assert.equal(resolveUrl('javascript:alert(1)'), `${SEARCH_ENGINE_PREFIX}javascript%3Aalert(1)`);
  assert.equal(resolveUrl('file:///C:/secret.txt'), `${SEARCH_ENGINE_PREFIX}file%3A%2F%2F%2FC%3A%2Fsecret.txt`);
  assert.equal(resolveUrl('data:text/html,<h1>hi</h1>'), `${SEARCH_ENGINE_PREFIX}data%3Atext%2Fhtml%2C%3Ch1%3Ehi%3C%2Fh1%3E`);
});

test('formatDisplayUrl: strips scheme and leading www', () => {
  assert.equal(formatDisplayUrl('https://www.google.com/search?q=test'), 'google.com/search?q=test');
  assert.equal(formatDisplayUrl('https://github.com/Piyushgarg06/cue-'), 'github.com/Piyushgarg06/cue-');
  assert.equal(formatDisplayUrl('http://localhost:3000/'), 'localhost:3000');
});
