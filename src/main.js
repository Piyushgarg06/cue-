const { app, globalShortcut, dialog, Tray, Menu, nativeImage, ipcMain, nativeTheme } = require('electron');
const path = require('path');
const { createOverlayWindow } = require('./window');
const {
  PILL_WIDTH,
  PILL_HEIGHT,
  BAR_HEIGHT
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
      const mode = getMode();
      if (mode === 'hidden') {
        setMode('following');
        const theme = getActiveTheme();
        if (windowManager?.barView?.webContents && !windowManager.barView.webContents.isDestroyed()) {
          windowManager.barView.webContents.send('theme-changed', theme);
        }

        const win = windowManager.win;
        win.show();
        win.focus();
        windowManager.barView.webContents.focus();
        windowManager.barView.webContents.send('focus-input');

        startAppearAnimation(() => {
          isToggling = false;
          // Ensure input remains focused after appear completes
          if (windowManager?.barView?.webContents && !windowManager.barView.webContents.isDestroyed()) {
            windowManager.barView.webContents.send('focus-input');
          }
        });
      } else {
        cancelAnimations();
        if (mode === 'browsing') {
          windowManager.detachPageView();
          windowManager.barView.webContents.send('clear-input');
        }
        setMode('hidden');
        startDisappearAnimation(() => {
          isToggling = false;
        });
      }
    } catch {
      isToggling = false;
    }
  }

  function handleKeyboardShortcut(event, input) {
    if (input.type !== 'keyDown') return;

    // Esc: collapse browsing or hide
    if (input.key === 'Escape') {
      event.preventDefault();
      const mode = getMode();
      if (mode === 'browsing') {
        setMode('following');
        startCollapseAnimation(() => {
          windowManager.detachPageView();
          windowManager.barView.webContents.send('clear-input');
          windowManager.barView.webContents.send('focus-input');
        });
      } else if (mode === 'engaged') {
        setMode('following');
      } else {
        toggleOverlay();
      }
      return;
    }

    // Browsing navigation shortcuts
    if (getMode() === 'browsing') {
      const pageView = windowManager.getPageView();

      // Ctrl+L: focus address bar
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

      // Ctrl+Shift+R: Reload ignoring cache
      if (input.control && input.shift && input.key.toLowerCase() === 'r' && pageView) {
        event.preventDefault();
        pageView.webContents.reloadIgnoringCache();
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
      return updated;
    });

    // Onboarding expand/collapse IPC
    ipcMain.on('set-onboarding-expanded', (_event, expanded) => {
      if (getMode() === 'browsing') return;
      const currentBounds = windowManager.win.getBounds();
      const targetW = expanded ? 420 : PILL_WIDTH;
      const targetH = expanded ? 480 : BAR_HEIGHT;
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

    // Submit query from search bar
    ipcMain.on('submit-query', (_event, query) => {
      const cfg = readConfig();
      const targetUrl = resolveUrl(query, cfg.defaultProvider);
      if (!targetUrl) return;

      const newMode = transition(getMode(), 'SUBMIT');
      setMode(newMode);

      startExpandAnimation(targetUrl, () => {
        const page = windowManager.getPageView();
        if (page) {
          page.webContents.setZoomFactor(0.85);
          page.webContents.on('before-input-event', (event, input) => {
            handleKeyboardShortcut(event, input);
          });
        }
      });
    });

    // Cancel / Esc from search bar
    ipcMain.on('cancel-search', () => {
      const mode = getMode();
      if (mode === 'browsing') {
        setMode('following');
        startCollapseAnimation(() => {
          windowManager.detachPageView();
          windowManager.barView.webContents.send('clear-input');
          windowManager.barView.webContents.send('focus-input');
        });
      } else if (mode === 'engaged') {
        setMode('following');
      } else {
        toggleOverlay();
      }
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
