let nativeTheme = null;
try {
  const electron = require('electron');
  nativeTheme = electron.nativeTheme;
} catch {
  nativeTheme = null;
}

const THEME_DARK = {
  name: 'dark',
  bg: 'rgba(22, 24, 29, 0.82)',
  cardBg: 'rgba(18, 19, 23, 0.95)',
  border: 'rgba(255, 255, 255, 0.14)',
  color: '#f3f5f8',
  placeholder: 'rgba(240, 243, 248, 0.42)',
  highlight: 'rgba(255, 255, 255, 0.20)',
  btnHover: 'rgba(255, 255, 255, 0.10)',
  iconColor: 'rgba(240, 243, 248, 0.75)'
};

const THEME_LIGHT = {
  name: 'light',
  bg: 'rgba(248, 249, 252, 0.85)',
  cardBg: 'rgba(255, 255, 255, 0.96)',
  border: 'rgba(0, 0, 0, 0.10)',
  color: '#15171c',
  placeholder: 'rgba(21, 23, 28, 0.45)',
  highlight: 'rgba(255, 255, 255, 0.90)',
  btnHover: 'rgba(0, 0, 0, 0.06)',
  iconColor: 'rgba(21, 23, 28, 0.70)'
};

let userOverride = null; // 'dark' | 'light' | null (null = follow system)

function getSystemTheme() {
  if (nativeTheme && typeof nativeTheme.shouldUseDarkColors === 'boolean') {
    return nativeTheme.shouldUseDarkColors ? THEME_DARK : THEME_LIGHT;
  }
  return THEME_DARK;
}

function getActiveTheme() {
  if (userOverride === 'dark') return THEME_DARK;
  if (userOverride === 'light') return THEME_LIGHT;
  return getSystemTheme();
}

function toggleTheme() {
  const current = getActiveTheme();
  userOverride = current.name === 'dark' ? 'light' : 'dark';
  return getActiveTheme();
}

function setThemeMode(mode) {
  if (mode === 'dark' || mode === 'light') {
    userOverride = mode;
  } else {
    userOverride = null;
  }
  return getActiveTheme();
}

// Compatibility mappings for tests
function mapCursorTypeToTheme(cursorType) {
  if (cursorType === 0 || cursorType === null || cursorType === undefined) {
    return THEME_LIGHT;
  }
  return THEME_DARK;
}

function readPointerTheme() {
  return Promise.resolve(getActiveTheme());
}

function getCachedTheme() {
  return getActiveTheme();
}

module.exports = {
  THEME_DARK,
  THEME_LIGHT,
  getActiveTheme,
  toggleTheme,
  setThemeMode,
  mapCursorTypeToTheme,
  readPointerTheme,
  getCachedTheme
};
