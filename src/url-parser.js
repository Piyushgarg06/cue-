const { PROVIDERS } = require('./config');

const SEARCH_ENGINE_PREFIX = 'https://www.google.com/search?q=';

/**
 * Resolves user input into a target URL.
 * If user entered an explicit URL or domain, opens it directly.
 * Otherwise, routes to the user's chosen LLM provider prompt endpoint.
 *
 * @param {string} rawInput
 * @param {string} [providerId] 'chatgpt' | 'gemini' | 'claude' | 'qwen'
 * @returns {string|null}
 */
function resolveUrl(rawInput, providerId) {
  if (typeof rawInput !== 'string') return null;
  const text = rawInput.trim();
  if (!text) return null;

  const provider = (providerId && PROVIDERS[providerId]) ? PROVIDERS[providerId] : null;
  const queryFallback = provider
    ? provider.queryUrl(text)
    : `${SEARCH_ENGINE_PREFIX}${encodeURIComponent(text)}`;

  // Explicit http:// or https:// scheme
  if (/^https?:\/\//i.test(text)) {
    try {
      const parsed = new URL(text);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      return queryFallback;
    }
  }

  // Disallowed explicit schemes
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//i.test(text) || /^(javascript|file|data|chrome|about):/i.test(text)) {
    return queryFallback;
  }

  // Single token with no spaces (domain / localhost / IP)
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

  return queryFallback;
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
