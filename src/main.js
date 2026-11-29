const { app, globalShortcut, dialog, Tray, Menu, nativeImage, ipcMain, nativeTheme, screen } = require('electron');
const path = require('path');
const { createOverlayWindow } = require('./window');
const { computePosition } = require('./position');
const {
  PILL_WIDTH,
  PILL_HEIGHT,
  BAR_HEIGHT,
  PANEL_WIDTH,
  PANEL_HEIGHT
} = require('./constants');
const {
  setWindowManager,
  getMode,
  setMode,
  startAppearAnimation,
  startDisappearAnimation,
  startExpandAnimation,
  startCollapseAnimation,
  cancelAnimations,
  stopTimer,
  setupDisplayListeners
} = require('./follower');
const { transition } = require('./state');
const { resolveUrl } = require('./url-parser');
const { getActiveTheme, toggleTheme } = require('./pointer-theme');
const { readConfig, writeConfig, PROVIDERS } = require('./config');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  let windowManager = null;
  let tray = null;
  let isToggling = false;

  function toggleOverlay() {
    if (isToggling || !windowManager) return;
    isToggling = true;

    try {
      const win = windowManager.win;
      const cfg = readConfig();
      const isOnboarded = cfg.user && cfg.user.signedIn;

      if (win.isVisible()) {
        win.hide();
        setMode('hidden');
        isToggling = false;
        return;
      }

      const cursor = screen.getCursorScreenPoint();
      const display = screen.getDisplayNearestPoint(cursor);
      const theme = getActiveTheme();

      if (windowManager?.barView?.webContents && !windowManager.barView.webContents.isDestroyed()) {
        windowManager.barView.webContents.send('theme-changed', theme);
      }

      if (!isOnboarded) {
        // First-time onboarding: prompt user for signup & provider selection
        setMode('engaged');
        const pos = computePosition({
          cursor,
          size: { width: 440, height: 520 },
          workArea: display.workArea,
          offset: 16
        });
        win.setBounds({ x: pos.x, y: pos.y, width: 440, height: 520 });
        windowManager.updateViewBounds(440, 520);
        win.setIgnoreMouseEvents(false);
        win.show();
        win.focus();
        windowManager.barView.webContents.focus();
        windowManager.barView.webContents.send('show-onboarding');
      } else {
        // Onboarded: open the provider AI window directly with prompt bar focused
        setMode('browsing');
        const provider = PROVIDERS[cfg.defaultProvider] || PROVIDERS.chatgpt;
        if (!windowManager.getPageView()) {
          windowManager.attachPageView(provider.homeUrl);
        }

        const pos = computePosition({
          cursor,
          size: { width: PANEL_WIDTH, height: PANEL_HEIGHT },
          workArea: display.workArea,
          offset: 16
        });
        win.setBounds({ x: pos.x, y: pos.y, width: PANEL_WIDTH, height: PANEL_HEIGHT });
        windowManager.updateViewBounds(PANEL_WIDTH, PANEL_HEIGHT);
        win.setIgnoreMouseEvents(false);
        win.show();
        win.focus();
        windowManager.barView.webContents.focus();
        windowManager.barView.webContents.send('browser-state', 'expanded');
        windowManager.barView.webContents.send('set-provider', cfg.defaultProvider);
        windowManager.barView.webContents.send('focus-input');
      }

      isToggling = false;
    } catch {
      isToggling = false;
    }
  }

  function handleKeyboardShortcut(event, input) {
    if (input.type !== 'keyDown') return;

    // Esc: hide window
    if (input.key === 'Escape') {
      event.preventDefault();
      toggleOverlay();
      return;
    }

    // Browsing navigation shortcuts
    if (getMode() === 'browsing') {
      const pageView = windowManager.getPageView();

      // Ctrl+L: focus prompt bar
      if (input.control && input.key.toLowerCase() === 'l') {
        event.preventDefault();
        windowManager.win.focus();
        windowManager.barView.webContents.focus();
        windowManager.barView.webContents.send('focus-input');
        return;
      }

      // Alt+Left: Back
      if (input.alt && input.key === 'ArrowLeft' && pageView) {
        event.preventDefault();
        if (pageView.webContents.canGoBack()) pageView.webContents.goBack();
        return;
      }

      // Alt+Right: Forward
      if (input.alt && input.key === 'ArrowRight' && pageView) {
        event.preventDefault();
        if (pageView.webContents.canGoForward()) pageView.webContents.goForward();
        return;
      }

      // F5 or Ctrl+R: Reload
      if ((input.key === 'F5' || (input.control && !input.shift && input.key.toLowerCase() === 'r')) && pageView) {
        event.preventDefault();
        pageView.webContents.reload();
        return;
      }
    }
  }

  app.on('second-instance', () => {
    toggleOverlay();
  });

  app.whenReady().then(() => {
    windowManager = createOverlayWindow();
    setWindowManager(windowManager);
    setupDisplayListeners();

    // Check user onboarding state
    const initialCfg = readConfig();
    const isOnboarded = initialCfg.user && initialCfg.user.signedIn;

    if (!isOnboarded) {
      // First-time launch: immediately display onboarding window at screen center
      setMode('engaged');
      const primaryDisplay = screen.getPrimaryDisplay();
      const workArea = primaryDisplay.workArea;
      const x = Math.round(workArea.x + (workArea.width - 440) / 2);
      const y = Math.round(workArea.y + (workArea.height - 520) / 2);

      windowManager.win.setBounds({ x, y, width: 440, height: 520 });
      windowManager.updateViewBounds(440, 520);
      windowManager.win.setIgnoreMouseEvents(false);
      windowManager.win.show();
      windowManager.win.focus();

      windowManager.barView.webContents.once('did-finish-load', () => {
        windowManager.barView.webContents.focus();
        windowManager.barView.webContents.send('show-onboarding');
      });
    } else {
      // Preload default provider in background if already signed in
      const provider = PROVIDERS[initialCfg.defaultProvider] || PROVIDERS.chatgpt;
      windowManager.attachPageView(provider.homeUrl);
    }

    // Listen to OS system theme changes
    nativeTheme.on('updated', () => {
      const currentTheme = getActiveTheme();
      if (windowManager?.barView?.webContents && !windowManager.barView.webContents.isDestroyed()) {
        windowManager.barView.webContents.send('theme-changed', currentTheme);
      }
    });

    // Theme toggle IPC
    ipcMain.on('toggle-theme', () => {
      const updatedTheme = toggleTheme();
      if (windowManager?.barView?.webContents && !windowManager.barView.webContents.isDestroyed()) {
        windowManager.barView.webContents.send('theme-changed', updatedTheme);
      }
    });

    // Config IPC
    ipcMain.handle('get-config', () => readConfig());
    ipcMain.handle('save-config', (_event, data) => {
      const updated = writeConfig(data);
      if (windowManager?.barView?.webContents && !windowManager.barView.webContents.isDestroyed()) {
        windowManager.barView.webContents.send('config-updated', updated);
      }
      if (updated.user && updated.user.signedIn && updated.defaultProvider) {
        const provider = PROVIDERS[updated.defaultProvider] || PROVIDERS.chatgpt;
        windowManager.attachPageView(provider.homeUrl);
        const win = windowManager.win;
        const currentBounds = win.getBounds();
        win.setBounds({
          x: currentBounds.x,
          y: currentBounds.y,
          width: PANEL_WIDTH,
          height: PANEL_HEIGHT
        });
        windowManager.updateViewBounds(PANEL_WIDTH, PANEL_HEIGHT);
        setMode('browsing');
        windowManager.barView.webContents.send('browser-state', 'expanded');
        windowManager.barView.webContents.send('set-provider', updated.defaultProvider);
        windowManager.barView.webContents.send('focus-input');
      }
      return updated;
    });

    // Onboarding expand/collapse IPC
    ipcMain.on('set-onboarding-expanded', (_event, expanded) => {
      if (getMode() === 'browsing') return;
      const currentBounds = windowManager.win.getBounds();
      const targetW = expanded ? 440 : PILL_WIDTH;
      const targetH = expanded ? 520 : BAR_HEIGHT;
      windowManager.win.setBounds({
        x: currentBounds.x,
        y: currentBounds.y,
        width: targetW,
        height: targetH
      });
      windowManager.updateViewBounds(targetW, targetH);
    });

    // Info popover expand/collapse IPC
    ipcMain.on('set-info-expanded', (_event, expanded) => {
      if (getMode() === 'browsing') return;
      const currentBounds = windowManager.win.getBounds();
      const targetH = expanded ? BAR_HEIGHT + 230 : BAR_HEIGHT;
      windowManager.win.setBounds({
        x: currentBounds.x,
        y: currentBounds.y,
        width: currentBounds.width,
        height: targetH
      });
      windowManager.updateViewBounds(currentBounds.width, targetH);
    });

    // Keyboard shortcuts on bar
    windowManager.barView.webContents.on('before-input-event', (event, input) => {
      handleKeyboardShortcut(event, input);
    });

    // Submit query from prompt bar directly to chosen LLM provider
    ipcMain.on('submit-query', (_event, query) => {
      const cfg = readConfig();
      const provider = PROVIDERS[cfg.defaultProvider] || PROVIDERS.chatgpt;
      const targetUrl = resolveUrl(query, cfg.defaultProvider);
      if (!targetUrl) return;

      const page = windowManager.getPageView() || windowManager.attachPageView(provider.homeUrl);
      page.webContents.loadURL(targetUrl);
      windowManager.barView.webContents.send('clear-input');
    });

    // Cancel / Esc
    ipcMain.on('cancel-search', () => {
      toggleOverlay();
    });

    // Tray Setup
    const iconPath = path.join(__dirname, 'icon.png');
    const trayIcon = nativeImage.createFromPath(iconPath);
    tray = new Tray(trayIcon);
    tray.setToolTip('Cue');

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Toggle Cue (Alt+C)',
        click: () => toggleOverlay()
      },
      { type: 'separator' },
      {
        label: 'Quit Cue',
        click: () => app.quit()
      }
    ]);

    tray.setContextMenu(contextMenu);
    tray.on('click', () => toggleOverlay());

    // Register Alt+C global shortcut
    const registered = globalShortcut.register('Alt+C', () => {
      toggleOverlay();
    });

    if (!registered) {
      dialog.showErrorBox(
        'Cue - Shortcut Conflict',
        'Could not register global shortcut Alt+C. Another application is already using this shortcut.'
      );
    }
  });

  app.on('will-quit', () => {
    stopTimer();
    globalShortcut.unregisterAll();
    if (tray && !tray.isDestroyed()) {
      tray.destroy();
    }
  });

  app.on('window-all-closed', (event) => {
    event.preventDefault();
  });
}
