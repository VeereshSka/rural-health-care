// Type definitions for Electron API exposed via preload
interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  getPlatform: () => Promise<string>;
  isPackaged: () => Promise<boolean>;
  restartApp: () => void;
  isElectron: boolean;
}

interface Versions {
  node: () => string;
  chrome: () => string;
  electron: () => string;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
    versions?: Versions;
  }
}

export {};
