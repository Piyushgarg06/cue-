const { execFile } = require('child_process');

/**
 * Windows Accessibility pointer settings mapping:
 * HKCU\Software\Microsoft\Accessibility -> CursorType (REG_DWORD):
 *   0x0 (0) = White pointer (default Windows pointer)
 *   0x1 (1) = Black pointer
 *   0x2 (2) = Inverted pointer
 *   0x3 (3) = Custom color pointer (CursorColor REG_DWORD specifies ARGB/ABGR)
 * If the key or value is missing, Windows defaults to 0 (White).
 */

const THEMES = {
  white: {
    name: 'white',
    bg: 'rgba(245, 245, 248, 0.78)',
    border: 'rgba(0, 0, 0, 0.12)',
    color: '#111215',
    placeholder: 'rgba(0, 0, 0, 0.45)',
    highlight: 'rgba(255, 255, 255, 0.85)'
  },
  // Translucent dark glass (not pitch black)
  dark: {
    name: 'dark',
    bg: 'rgba(20, 21, 26, 0.78)',
    border: 'rgba(255, 255, 255, 0.16)',
    color: '#f3f5f8',
    placeholder: 'rgba(240, 243, 248, 0.45)',
    highlight: 'rgba(255, 255, 255, 0.22)'
  }
};

let cachedTheme = THEMES.dark; // Default to dark translucent glass per user request

/**
 * Maps CursorType integer to theme object.
 * @param {number} cursorType
 * @returns {object}
 */
function mapCursorTypeToTheme(cursorType) {
  if (cursorType === 0) {
    // White pointer -> white theme
    return THEMES.white;
  }
  // Black (1), Inverted (2), Custom (3) -> translucent dark theme
  return THEMES.dark;
}

/**
 * Queries Windows registry for cursor type asynchronously.
 * Times out after 100 ms to avoid delaying window appearance.
 * @returns {Promise<object>}
 */
function readPointerTheme() {
  return new Promise((resolve) => {
    let resolved = false;

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(cachedTheme);
      }
    }, 100);

    execFile('reg', ['query', 'HKCU\\Software\\Microsoft\\Accessibility', '/v', 'CursorType'], (err, stdout) => {
      if (resolved) return;
      clearTimeout(timer);
      resolved = true;

      if (err || !stdout) {
        // Missing key defaults to dark per current preference or cached
        resolve(cachedTheme);
        return;
      }

      const match = stdout.match(/CursorType\s+REG_DWORD\s+0x([0-9a-fA-F]+)/);
      if (match) {
        const typeVal = parseInt(match[1], 16);
        cachedTheme = mapCursorTypeToTheme(typeVal);
      }
      resolve(cachedTheme);
    });
  });
}

function getCachedTheme() {
  return cachedTheme;
}

module.exports = {
  readPointerTheme,
  getCachedTheme,
  mapCursorTypeToTheme,
  THEMES
};
