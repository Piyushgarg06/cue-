const { BrowserWindow, WebContentsView } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const {
  PILL_WIDTH,
  PILL_HEIGHT,
  PILL_RADIUS,
  BAR_HEIGHT,
  PANEL_WIDTH,
  PANEL_HEIGHT
} = require('./constants');
const { formatDisplayUrl } = require('./url-parser');

function createOverlayWindow() {
  const win = new BrowserWindow({
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    useContentSize: true,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    focusable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  win.setMenu(null);
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true);

  if (win.contentView && typeof win.contentView.setBackgroundColor === 'function') {
    win.contentView.setBackgroundColor('#00000000');
  }

  // Bar View: hosts the search and address bar pill
  const isCustomUrl = !!(process.env.CUE_URL && process.env.CUE_URL.trim());
  const barView = new WebContentsView({
    webPreferences: {
      preload: isCustomUrl ? undefined : path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  // Explicit transparent background prevents Chromium from painting an opaque white rectangle
  barView.setBackgroundColor('#00000000');

  // Native capsule clipping for the pill shape
  if (typeof barView.setBorderRadius === 'function') {
    barView.setBorderRadius(PILL_RADIUS);
  }

  win.contentView.addChildView(barView);
  barView.setBounds({ x: 0, y: 0, width: PILL_WIDTH, height: BAR_HEIGHT });

  // Deny new windows from the bar
  barView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  const barUrl = isCustomUrl
    ? process.env.CUE_URL.trim()
    : pathToFileURL(path.join(__dirname, 'bar.html')).href;

  barView.webContents.loadURL(barUrl);

  let pageView = null;

  function attachPageView(targetUrl) {
    detachPageView();

    pageView = new WebContentsView({
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true,
        partition: 'persist:cue-browser',
        devTools: false
      }
    });

    // Solid background prevents transparent web pages from showing through to the desktop
    pageView.setBackgroundColor('#ffffff');

    win.contentView.addChildView(pageView);
    pageView.setBounds({
      x: 0,
      y: BAR_HEIGHT,
      width: PANEL_WIDTH,
      height: PANEL_HEIGHT - BAR_HEIGHT
    });

    const web = pageView.webContents;

    // Strict protocol whitelist: allow only http: and https:
    web.on('will-navigate', (event, navUrl) => {
      try {
        const parsed = new URL(navUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          event.preventDefault();
        }
      } catch {
        event.preventDefault();
      }
    });

    web.on('will-redirect', (event, navUrl) => {
      try {
        const parsed = new URL(navUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          event.preventDefault();
        }
      } catch {
        event.preventDefault();
      }
    });

    // Single view navigation: open links with target=_blank in the same view
    web.setWindowOpenHandler(({ url }) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          web.loadURL(url);
        }
      } catch {
        // Disallowed
      }
      return { action: 'deny' };
    });

    // Deny all permission requests (camera, geolocation, notifications, etc.)
    web.session.setPermissionRequestHandler((webContents, permission, callback) => {
      callback(false);
    });

    web.session.setPermissionCheckHandler(() => false);

    // Cancel all downloads
    web.session.on('will-download', (event, item) => {
      item.cancel();
    });

    // Synchronize address bar with navigations
    const notifyUrlChange = (url) => {
      if (!barView.webContents.isDestroyed()) {
        barView.webContents.send('url-changed', {
          fullUrl: url,
          displayUrl: formatDisplayUrl(url)
        });
      }
    };

    web.on('did-navigate', (_e, url) => notifyUrlChange(url));
    web.on('did-navigate-in-page', (_e, url) => notifyUrlChange(url));

    web.on('did-start-loading', () => {
      if (!barView.webContents.isDestroyed()) {
        barView.webContents.send('loading-state', true);
      }
    });

    web.on('did-stop-loading', () => {
      if (!barView.webContents.isDestroyed()) {
        barView.webContents.send('loading-state', false);
      }
    });

    web.loadURL(targetUrl);
    return pageView;
  }

  function detachPageView() {
    if (pageView) {
      try {
        win.contentView.removeChildView(pageView);
        pageView.webContents.close();
      } catch {
        // View was already destroyed
      }
      pageView = null;
    }
  }

  function updateViewBounds(width, height) {
    barView.setBounds({ x: 0, y: 0, width, height: BAR_HEIGHT });
    if (pageView) {
      pageView.setBounds({
        x: 0,
        y: BAR_HEIGHT,
        width,
        height: Math.max(0, height - BAR_HEIGHT)
      });
    }
  }

  return {
    win,
    barView,
    getPageView: () => pageView,
    attachPageView,
    detachPageView,
    updateViewBounds
  };
}

module.exports = {
  createOverlayWindow
};
