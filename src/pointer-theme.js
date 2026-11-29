const { execFile } = require('child_process');

/**
 * Windows Accessibility Registry Mapping:
 * Location: HKCU\Software\Microsoft\Accessibility
 * Value: CursorType (REG_DWORD)
 *   0x0 (0) = White pointer (default)
 *   0x1 (1) = Black pointer
 *   0x2 (2) = Inverted pointer
 *   0x3 (3) = Custom color pointer (color stored in CursorColor REG_DWORD)
 *
 * Both themes are styled as translucent dark glass (not pitch black) per explicit design requirements.
 */

const THEME_LIGHT = {
  name: 'light',
  bg: 'rgba(28, 30, 36, 0.82)', // Translucent charcoal glass, not pitch black
  border: 'rgba(255, 255, 255, 0.20)',
  color: '#f3f5f8',
  placeholder: 'rgba(240, 243, 248, 0.45)',
  highlight: 'rgba(255, 255, 255, 0.25)'
};

const THEME_DARK = {
  name: 'dark',
  bg: 'rgba(20, 21, 26, 0.82)', // Translucent deep charcoal glass, not pitch black
  border: 'rgba(255, 255, 255, 0.18)',
  color: '#f3f5f8',
  placeholder: 'rgba(240, 243, 248, 0.45)',
  highlight: 'rgba(255, 255, 255, 0.22)'
};

let cachedTheme = THEME_DARK;

/**
 * Pure function mapping registry CursorType to theme definition.
 *
 * @param {number|null|undefined} cursorType
 * @returns {typeof THEME_DARK}
 */
function mapCursorTypeToTheme(cursorType) {
  if (cursorType === 0 || cursorType === null || cursorType === undefined) {
    return THEME_LIGHT;
  }
  return THEME_DARK;
}

/**
 * Reads Windows pointer setting asynchronously with a 100ms timeout.
 *
 * @returns {Promise<typeof THEME_DARK>}
 */
function readPointerTheme() {
  return new Promise((resolve) => {
    let settled = false;

    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(cachedTheme);
      }
    }, 100);

    execFile('reg', ['query', 'HKCU\\Software\\Microsoft\\Accessibility', '/v', 'CursorType'], (error, stdout) => {
      if (settled) return;
      clearTimeout(timeout);
      settled = true;

      if (error || !stdout) {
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
  THEME_LIGHT,
  THEME_DARK,
  mapCursorTypeToTheme,
  readPointerTheme,
  getCachedTheme
};
