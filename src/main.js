const { app, globalShortcut, dialog, Tray, Menu, nativeImage, ipcMain, shell } = require('electron');
const path = require('path');
const { createOverlayWindow } = require('./window');
const {
  startFollowing,
  stopFollowing,
  disengagePill,
  setupDisplayListeners
} = require('./follower');
const { readPointerTheme, getCachedTheme } = require('./pointer-theme');
const { resolveSearchOrUrl } = require('./url-parser');

// Enforce single instance lock to prevent duplicate background instances.
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  let overlayWindow = null;
  let tray = null;
  let isToggling = false;

  function sendTheme(theme) {
    if (overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.webContents) {
      overlayWindow.webContents.send('theme-changed', theme);
    }
  }

  function toggleOverlay() {
    if (isToggling || !overlayWindow || overlayWindow.isDestroyed()) return;
    isToggling = true;
    try {
      if (overlayWindow.isVisible()) {
        stopFollowing(overlayWindow);
        overlayWindow.hide();
      } else {
        // Read theme asynchronously before grow animation starts, falling back to cached value if >100ms.
        sendTheme(getCachedTheme());
        readPointerTheme((freshTheme) => {
          sendTheme(freshTheme);
        });

        overlayWindow.showInactive();
        startFollowing(overlayWindow);
      }
    } finally {
      isToggling = false;
    }
  }

  app.on('second-instance', () => {
    toggleOverlay();
  });

  app.whenReady().then(() => {
    overlayWindow = createOverlayWindow();
    setupDisplayListeners(overlayWindow);

    overlayWindow.webContents.on('did-finish-load', () => {
      sendTheme(getCachedTheme());
    });

    // Handle search query submission from the search bar
    ipcMain.on('submit-query', async (_event, rawText) => {
      const targetUrl = resolveSearchOrUrl(rawText);
      disengagePill(overlayWindow, true);

      if (targetUrl) {
        try {
          const parsed = new URL(targetUrl);
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            await shell.openExternal(targetUrl);
          }
        } catch {
          // Discard invalid protocol submissions.
        }
      }
    });

    // Handle cancellation (Esc key) from search bar
    ipcMain.on('cancel-search', () => {
      disengagePill(overlayWindow, true);
    });

    const iconPath = path.join(__dirname, 'icon.png');
    const trayIcon = nativeImage.createFromPath(iconPath);
    tray = new Tray(trayIcon);
    tray.setToolTip('Cue');

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Toggle Pill (Alt+C)',
        click: () => toggleOverlay()
      },
      { type: 'separator' },
      {
        label: 'Quit Cue',
        click: () => {
          app.quit();
        }
      }
    ]);

    tray.setContextMenu(contextMenu);
    tray.on('click', () => toggleOverlay());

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
    stopFollowing(overlayWindow);
    globalShortcut.unregisterAll();
    if (tray && !tray.isDestroyed()) {
      tray.destroy();
    }
  });

  app.on('window-all-closed', (event) => {
    // Prevent default quit on window close because Cue runs in the background.
    event.preventDefault();
  });
}
