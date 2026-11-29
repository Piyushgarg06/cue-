const { BrowserWindow } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const { PILL_WIDTH, PILL_HEIGHT, PILL_RADIUS } = require('./constants');

function createOverlayWindow() {
  const rawUrl = process.env.CUE_URL ? process.env.CUE_URL.trim() : null;
  const isCustomUrl = Boolean(rawUrl);

  let targetUrl;
  let allowedOrigin = null;

  if (isCustomUrl) {
    try {
      const parsed = new URL(rawUrl);
      targetUrl = parsed.href;
      allowedOrigin = parsed.origin;
    } catch {
      targetUrl = pathToFileURL(path.join(__dirname, 'bar.html')).href;
    }
  } else {
    targetUrl = pathToFileURL(path.join(__dirname, 'bar.html')).href;
  }

  // Preload is strictly scoped to the local bar.html search interface. Never attach to CUE_URL.
  const preloadPath = isCustomUrl ? undefined : path.join(__dirname, 'preload.js');

  const win = new BrowserWindow({
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    useContentSize: true,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    focusable: false,
    show: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      preload: preloadPath
    }
  });

  win.setMenu(null);
  // 'screen-saver' level ensures the overlay stays above fullscreen-windowed applications.
  win.setAlwaysOnTop(true, 'screen-saver');
  // Pass mouse events through by default until hold-Ctrl engages.
  win.setIgnoreMouseEvents(true);

  // Deny all attempts to spawn popups or secondary windows.
  win.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });

  // Prevent navigation away from the loaded origin.
  win.webContents.on('will-navigate', (event, navigationUrl) => {
    try {
      const navUrl = new URL(navigationUrl);
      if (!allowedOrigin || navUrl.origin !== allowedOrigin) {
        event.preventDefault();
      }
    } catch {
      event.preventDefault();
    }
  });

  win.loadURL(targetUrl);

  return win;
}

module.exports = {
  createOverlayWindow,
  PILL_WIDTH,
  PILL_HEIGHT,
  PILL_RADIUS
};
