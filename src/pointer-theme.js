const { execFile } = require('child_process');

/**
 * Windows Registry Pointer Theme Reader
 *
 * Windows Accessibility Registry Mapping:
 * Location: HKCU\Software\Microsoft\Accessibility
 * Value: CursorType (REG_DWORD)
 *   0x0 (0) = White pointer (default)
 *   0x1 (1) = Black pointer
 *   0x2 (2) = Inverted pointer
 *   0x3 (3) = Custom color pointer (color stored in CursorColor REG_DWORD)
 * If the CursorType registry value is missing, Windows defaults to 0 (White pointer).
 */

const THEME_LIGHT = {
  name: 'light',
  bg: 'rgba(255, 255, 255, 0.45)',
  border: 'rgba(255, 255, 255, 0.60)',
  color: '#111111',
  placeholder: 'rgba(0, 0, 0, 0.45)',
  highlight: 'rgba(255, 255, 255, 0.75)'
};

const THEME_DARK = {
  name: 'dark',
  bg: 'rgba(18, 18, 18, 0.55)',
  border: 'rgba(255, 255, 255, 0.18)',
  color: '#eeeeee',
  placeholder: 'rgba(255, 255, 255, 0.45)',
  highlight: 'rgba(255, 255, 255, 0.25)'
};

let cachedTheme = THEME_LIGHT;

/**
 * Pure function mapping registry CursorType to theme definition.
 *
 * @param {number|null|undefined} cursorType
 * @returns {typeof THEME_LIGHT}
 */
function mapCursorTypeToTheme(cursorType) {
  // 0 or missing is White pointer -> light translucent tint with dark text
  if (cursorType === 0 || cursorType === null || cursorType === undefined) {
    return THEME_LIGHT;
  }
  // 1 (Black), 2 (Inverted), 3 (Custom) -> dark translucent tint with light text
  return THEME_DARK;
}

/**
 * Reads Windows pointer setting from registry asynchronously.
 * Returns within 100ms timeout or falls back to cached value.
 *
 * @param {Function} [onUpdated] Optional callback if read finishes after initial return.
 * @returns {Promise<typeof THEME_LIGHT>}
 */
function readPointerTheme(onUpdated) {
  return new Promise((resolve) => {
    let resolved = false;

    // Timeout fallback after 100ms
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(cachedTheme);
      }
    }, 100);

    execFile('reg', ['query', 'HKCU\\Software\\Microsoft\\Accessibility', '/v', 'CursorType'], (err, stdout) => {
      clearTimeout(timer);
      let cursorType = 0; // Default white

      if (!err && stdout) {
        const match = stdout.match(/CursorType\s+REG_DWORD\s+0x([0-9a-fA-F]+)/i);
        if (match) {
          cursorType = parseInt(match[1], 16);
        }
      }

      const freshTheme = mapCursorTypeToTheme(cursorType);
      const changed = freshTheme.name !== cachedTheme.name;
      cachedTheme = freshTheme;

      if (!resolved) {
        resolved = true;
        resolve(freshTheme);
      } else if (changed && typeof onUpdated === 'function') {
        onUpdated(freshTheme);
      }
    });
  });
}

function getCachedTheme() {
  return cachedTheme;
}

module.exports = {
  THEME_LIGHT,
  THEME_DARK,
  mapCursorTypeToTheme,
  readPointerTheme,
  getCachedTheme
};
