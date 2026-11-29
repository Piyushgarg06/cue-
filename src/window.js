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
    focusable: true,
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
  win.setIgnoreMouseEvents(false);

  if (win.contentView && typeof win.contentView.setBackgroundColor === 'function') {
    win.contentView.setBackgroundColor('#00000000');
  }

  // Bar View: hosts the search bar, theme toggle, and info buttons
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

  barView.setBackgroundColor('#00000000');
  if (typeof barView.setBorderRadius === 'function') {
    barView.setBorderRadius(PILL_RADIUS);
  }

  win.contentView.addChildView(barView);
  barView.setBounds({ x: 0, y: 0, width: PILL_WIDTH, height: BAR_HEIGHT });

  // Deny popup windows from bar
  barView.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  const barUrl = isCustomUrl
    ? process.env.CUE_URL.trim()
    : pathToFileURL(path.join(__dirname, 'bar.html')).href;

  barView.webContents.loadURL(barUrl);

  let pageView = null;

  function attachPageView(targetUrl) {
    if (!pageView) {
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

      pageView.setBackgroundColor('#181a1f');

      win.contentView.addChildView(pageView);
      const currentBounds = win.getBounds();
      updateViewBounds(currentBounds.width, currentBounds.height);

      const web = pageView.webContents;

      // Restrict navigation strictly to http and https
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

      // Keep target=_blank links in the same view
      web.setWindowOpenHandler(({ url }) => {
        try {
          const parsed = new URL(url);
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            web.loadURL(url);
          }
        } catch {
          // Block invalid schemes
        }
        return { action: 'deny' };
      });

      // Deny background permission prompts
      web.session.setPermissionRequestHandler((webContents, permission, callback) => {
        callback(false);
      });
      web.session.setPermissionCheckHandler(() => false);

      // Cancel downloads
      web.session.on('will-download', (event, item) => {
        item.cancel();
      });

      // Reflect address changes into the bar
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
        web.setZoomFactor(0.85);
        if (!barView.webContents.isDestroyed()) {
          barView.webContents.send('loading-state', false);
        }
      });
    }

    if (targetUrl) {
      pageView.webContents.loadURL(targetUrl);
    }
    return pageView;
  }

  function detachPageView() {
    if (pageView) {
      try {
        win.contentView.removeChildView(pageView);
        pageView.webContents.close();
      } catch {
        // Ignored
      }
      pageView = null;
      const currentBounds = win.getBounds();
      updateViewBounds(currentBounds.width, currentBounds.height);
    }
  }

  function updateViewBounds(width, height) {
    if (pageView) {
      barView.setBounds({ x: 0, y: 0, width, height: BAR_HEIGHT });
      if (typeof barView.setBorderRadius === 'function') {
        barView.setBorderRadius(0);
      }
      const pageHeight = Math.max(0, height - BAR_HEIGHT);
      pageView.setBounds({
        x: 0,
        y: BAR_HEIGHT,
        width,
        height: pageHeight
      });
    } else {
      // Full view for barView (covers full window in onboarding or pill mode)
      barView.setBounds({ x: 0, y: 0, width, height });
      if (typeof barView.setBorderRadius === 'function') {
        barView.setBorderRadius(height > BAR_HEIGHT ? 18 : PILL_RADIUS);
      }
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
