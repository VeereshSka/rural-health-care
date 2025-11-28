// Utility functions for Electron integration

/**
 * Check if the app is running in Electron
 */
export const isElectron = (): boolean => {
  return !!(window as any).electronAPI?.isElectron;
};

/**
 * Get the Electron API (if available)
 */
export const getElectronAPI = () => {
  return (window as any).electronAPI;
};

/**
 * Get app version (Electron only)
 */
export const getAppVersion = async (): Promise<string | null> => {
  if (isElectron()) {
    return await getElectronAPI().getAppVersion();
  }
  return null;
};

/**
 * Get platform info (Electron only)
 */
export const getPlatform = async (): Promise<string | null> => {
  if (isElectron()) {
    return await getElectronAPI().getPlatform();
  }
  return navigator.platform;
};

/**
 * Check if app is packaged (Electron only)
 */
export const isPackaged = async (): Promise<boolean> => {
  if (isElectron()) {
    return await getElectronAPI().isPackaged();
  }
  return false;
};

/**
 * Restart the app (Electron only)
 */
export const restartApp = (): void => {
  if (isElectron()) {
    getElectronAPI().restartApp();
  } else {
    window.location.reload();
  }
};

/**
 * Get Node.js version (Electron only)
 */
export const getNodeVersion = (): string | null => {
  return (window as any).versions?.node?.() || null;
};

/**
 * Get Chrome version (Electron only)
 */
export const getChromeVersion = (): string | null => {
  return (window as any).versions?.chrome?.() || null;
};

/**
 * Get Electron version (Electron only)
 */
export const getElectronVersion = (): string | null => {
  return (window as any).versions?.electron?.() || null;
};
