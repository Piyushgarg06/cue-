const { app } = require('electron');

app.whenReady().then(() => {
  // Scaffold milestone: main process ready.
});

app.on('window-all-closed', (e) => {
  // Prevent default quit on window close because Cue runs in the background.
  e.preventDefault();
});
