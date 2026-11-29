const fs = require('fs');
const path = require('path');

const PROVIDERS = {
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT',
    homeUrl: 'https://chatgpt.com',
    queryUrl: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    homeUrl: 'https://gemini.google.com/app',
    queryUrl: (q) => `https://gemini.google.com/app`
  },
  claude: {
    id: 'claude',
    name: 'Claude',
    homeUrl: 'https://claude.ai/new',
    queryUrl: (q) => `https://claude.ai/new`
  },
  qwen: {
    id: 'qwen',
    name: 'Qwen',
    homeUrl: 'https://chat.qwen.ai',
    queryUrl: (q) => `https://chat.qwen.ai`
  }
};

let configFilePath = null;

function getConfigPath() {
  if (configFilePath) return configFilePath;
  try {
    const { app } = require('electron');
    if (app && typeof app.getPath === 'function') {
      configFilePath = path.join(app.getPath('userData'), 'cue-config.json');
      return configFilePath;
    }
  } catch {
    // In test environment or before app is ready
  }
  configFilePath = path.join(__dirname, '..', '.cue-config.json');
  return configFilePath;
}

const DEFAULT_CONFIG = {
  user: null, // { name: string, email: string, signedIn: boolean }
  defaultProvider: 'chatgpt' // 'chatgpt' | 'gemini' | 'claude' | 'qwen'
};

function readConfig() {
  try {
    const p = getConfigPath();
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, 'utf8');
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // Return default on error
  }
  return { ...DEFAULT_CONFIG };
}

function writeConfig(data) {
  try {
    const p = getConfigPath();
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const current = readConfig();
    const updated = { ...current, ...data };
    fs.writeFileSync(p, JSON.stringify(updated, null, 2), 'utf8');
    return updated;
  } catch {
    return data;
  }
}

module.exports = {
  PROVIDERS,
  readConfig,
  writeConfig,
  getConfigPath
};
