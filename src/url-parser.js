/**
 * Resolves user input from the search pill into a target destination URL.
 * Placeholder implementation until multi-provider routing is added.
 *
 * @param {string} rawInput
 * @returns {string|null} Fully-qualified http/https URL string or null if empty.
 */
function resolveSearchOrUrl(rawInput) {
  if (typeof rawInput !== 'string') return null;
  const text = rawInput.trim();
  if (!text) return null;

  // 1. Explicit http:// or https:// scheme
  if (/^https?:\/\//i.test(text)) {
    try {
      const parsed = new URL(text);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      // Invalid URL syntax, fall through to search engine query.
    }
  }

  // 2. Single token containing a dot with no spaces (e.g. example.com or news.ycombinator.com)
  if (!/\s/.test(text) && text.includes('.') && !text.startsWith('.') && !text.endsWith('.')) {
    try {
      const parsed = new URL('https://' + text);
      if (parsed.protocol === 'https:' && parsed.hostname.includes('.')) {
        return parsed.href;
      }
    } catch {
      // Fall through to search engine query.
    }
  }

  // 3. Fallback to Google search
  return `https://www.google.com/search?q=${encodeURIComponent(text)}`;
}

module.exports = {
  resolveSearchOrUrl
};
