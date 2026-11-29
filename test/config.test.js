const test = require('node:test');
const assert = require('node:assert/strict');
const { readConfig, writeConfig, PROVIDERS } = require('../src/config');
const { resolveUrl } = require('../src/url-parser');

test('config provides 4 core LLM providers', () => {
  assert.ok(PROVIDERS.chatgpt);
  assert.ok(PROVIDERS.gemini);
  assert.ok(PROVIDERS.claude);
  assert.ok(PROVIDERS.qwen);
});

test('resolveUrl routes queries to selected LLM provider', () => {
  const chatgptUrl = resolveUrl('how to make pasta', 'chatgpt');
  assert.match(chatgptUrl, /chatgpt\.com/);
  assert.match(chatgptUrl, /pasta/);

  const claudeUrl = resolveUrl('explain quantum physics', 'claude');
  assert.match(claudeUrl, /claude\.ai/);

  const geminiUrl = resolveUrl('latest space news', 'gemini');
  assert.match(geminiUrl, /gemini\.google\.com/);

  const qwenUrl = resolveUrl('code review tips', 'qwen');
  assert.match(qwenUrl, /chat\.qwen\.ai/);
});

test('resolveUrl preserves direct http and domain navigation regardless of provider', () => {
  assert.equal(resolveUrl('https://github.com', 'chatgpt'), 'https://github.com/');
  assert.equal(resolveUrl('news.ycombinator.com', 'gemini'), 'https://news.ycombinator.com/');
});

test('readConfig returns default configuration when no config exists', () => {
  const cfg = readConfig();
  assert.equal(typeof cfg, 'object');
  assert.ok(cfg.defaultProvider);
});

test('writeConfig persists updates and returns merged configuration', () => {
  const updated = writeConfig({
    user: { name: 'TestUser', signedIn: true },
    defaultProvider: 'claude'
  });
  assert.equal(updated.user.name, 'TestUser');
  assert.equal(updated.user.signedIn, true);
  assert.equal(updated.defaultProvider, 'claude');
});
