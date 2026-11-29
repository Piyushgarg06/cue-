const { app, globalShortcut, dialog, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const { createOverlayWindow } = require('./window');

// Enforce single instance lock to prevent duplicate background instances.
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  let overlayWindow = null;
  let tray = null;
  let isToggling = false;

  function toggleOverlay() {
    if (isToggling || !overlayWindow || overlayWindow.isDestroyed()) return;
    isToggling = true;
    try {
      if (overlayWindow.isVisible()) {
        overlayWindow.hide();
      } else {
        overlayWindow.showInactive();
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

    const iconPath = path.join(__dirname, 'icon.png');
    const trayIcon = nativeImage.createFromPath(iconPath);
    tray = new Tray(trayIcon);
    tray.setToolTip('Cue');

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Toggle Overlay (Alt+C)',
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
