const { BrowserWindow } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const { PILL_WIDTH, PILL_HEIGHT, PILL_RADIUS } = require('./constants');

function createOverlayWindow() {
  // Direct BrowserWindow loading avoids layer synchronization overhead and compositor artifacts on Windows.
  const win = new BrowserWindow({
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    useContentSize: true,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    focusable: false,
    show: false,
    backgroundColor: '#111418',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
      // No preload script is loaded because Cue does not inject scripts or expose IPC to loaded pages.
    }
  });

  win.setMenu(null);
  // 'screen-saver' level ensures the overlay stays above fullscreen-windowed applications.
  win.setAlwaysOnTop(true, 'screen-saver');
  // Pass all mouse events through to underlying windows.
  win.setIgnoreMouseEvents(true);

  // Deny all attempts to spawn popups or secondary windows.
  win.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });

  const rawUrl = process.env.CUE_URL ? process.env.CUE_URL.trim() : null;
  let targetUrl;
  let allowedOrigin = null;

  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      targetUrl = parsed.href;
      allowedOrigin = parsed.origin;
    } catch {
      // Fallback to local test page if CUE_URL is malformed.
      targetUrl = pathToFileURL(path.join(__dirname, 'test-page.html')).href;
    }
  } else {
    targetUrl = pathToFileURL(path.join(__dirname, 'test-page.html')).href;
  }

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
