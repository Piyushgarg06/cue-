const { contextBridge, ipcRenderer } = require('electron');

// Expose minimal IPC surface strictly for the local search bar page.
contextBridge.exposeInMainWorld('cue', {
  onThemeChange: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('theme-changed', (_event, theme) => callback(theme));
    }
  },
  onFocusInput: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('focus-input', () => callback());
    }
  },
  onClearInput: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('clear-input', () => callback());
    }
  },
  onUrlChange: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('url-changed', (_event, data) => callback(data));
    }
  },
  onLoadingState: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('loading-state', (_event, loading) => callback(loading));
    }
  },
  submit: (query) => {
    if (typeof query === 'string') {
      ipcRenderer.send('submit-query', query);
    }
  },
  cancel: () => {
    ipcRenderer.send('cancel-search');
  }
});
