const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cue', {
  onThemeChange: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('theme-changed', (_event, theme) => callback(theme));
    }
  },
  toggleTheme: () => {
    ipcRenderer.send('toggle-theme');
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
  },
  setInfoExpanded: (expanded) => {
    ipcRenderer.send('set-info-expanded', !!expanded);
  },
  setOnboardingExpanded: (expanded) => {
    ipcRenderer.send('set-onboarding-expanded', !!expanded);
  },
  onBrowserState: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('browser-state', (_event, state) => callback(state));
    }
  },
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (data) => ipcRenderer.invoke('save-config', data),
  onConfigUpdated: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('config-updated', (_event, cfg) => callback(cfg));
    }
  },
  onShowOnboarding: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('show-onboarding', () => callback());
    }
  },
  onSetProvider: (callback) => {
    if (typeof callback === 'function') {
      ipcRenderer.on('set-provider', (_event, providerId) => callback(providerId));
    }
  }
});
