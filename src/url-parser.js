const SEARCH_ENGINE_PREFIX = 'https://www.google.com/search?q=';

/**
 * Resolves user input from the search pill into a target destination URL.
 * Disallowed schemes (javascript:, file:, data:, about:) are treated as search queries.
 *
 * @param {string} rawInput
 * @returns {string|null} Fully-qualified http/https URL string or null if empty.
 */
function resolveUrl(rawInput) {
  if (typeof rawInput !== 'string') return null;
  const text = rawInput.trim();
  if (!text) return null;

  // Explicit http:// or https:// scheme
  if (/^https?:\/\//i.test(text)) {
    try {
      const parsed = new URL(text);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      return `${SEARCH_ENGINE_PREFIX}${encodeURIComponent(text)}`;
    }
  }

  // Disallowed explicit schemes (e.g. javascript:, file:, data:, chrome:, about:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//i.test(text) || /^(javascript|file|data|chrome|about):/i.test(text)) {
    return `${SEARCH_ENGINE_PREFIX}${encodeURIComponent(text)}`;
  }

  // Single token with no spaces
  if (!/\s/.test(text)) {
    const isLocalhost = /^localhost(:\d+)?(\/.*)?$/i.test(text);
    const isIpv4 = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?(\/.*)?$/.test(text);
    if (isLocalhost || isIpv4) {
      try {
        const parsed = new URL(`http://${text}`);
        return parsed.href;
      } catch {
        // Fall through
      }
    }

    if (text.includes('.') && !text.startsWith('.') && !text.endsWith('.')) {
      try {
        const parsed = new URL(`https://${text}`);
        if (parsed.hostname.includes('.')) {
          return parsed.href;
        }
      } catch {
        // Fall through
      }
    }
  }

  return `${SEARCH_ENGINE_PREFIX}${encodeURIComponent(text)}`;
}

/**
 * Formats a loaded URL for clean display in the search bar:
 * Shows host plus path, strips scheme and leading www.
 *
 * @param {string} rawUrl
 * @returns {string}
 */
function formatDisplayUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    let host = parsed.hostname.replace(/^www\./i, '');
    if (parsed.port) host += `:${parsed.port}`;
    let pathAndQuery = parsed.pathname + parsed.search;
    if (pathAndQuery === '/') pathAndQuery = '';
    return `${host}${pathAndQuery}`;
  } catch {
    return rawUrl || '';
  }
}

module.exports = {
  resolveUrl,
  resolveSearchOrUrl: resolveUrl,
  formatDisplayUrl,
  SEARCH_ENGINE_PREFIX
};
