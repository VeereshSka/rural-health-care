const getWindow = () => (typeof window !== 'undefined' ? window : null);

export const MANUAL_LOCATION_STORAGE_KEY = 'userManualLocation';
export const LOCATION_SYNC_EVENT = 'ruralcare-location-change';

export interface StoredManualLocation {
  latitude: number;
  longitude: number;
  name: string;
  isManual?: boolean;
  ownerId?: string;
}

export const getManualLocation = (ownerId?: string): StoredManualLocation | null => {
  const w = getWindow();
  if (!w) return null;
  try {
    const cached = w.localStorage.getItem(MANUAL_LOCATION_STORAGE_KEY);
    if (!cached) return null;
    const parsed = JSON.parse(cached) as StoredManualLocation;
    if (ownerId) {
      if (!parsed.ownerId) return null;
      if (parsed.ownerId !== ownerId) return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const emitLocationChange = () => {
  const w = getWindow();
  if (!w) return;
  w.dispatchEvent(new CustomEvent(LOCATION_SYNC_EVENT));
};

export const saveManualLocation = (payload: StoredManualLocation) => {
  const w = getWindow();
  if (!w) return;
  w.localStorage.setItem(MANUAL_LOCATION_STORAGE_KEY, JSON.stringify(payload));
  emitLocationChange();
};

export const clearManualLocation = () => {
  const w = getWindow();
  if (!w) return;
  w.localStorage.removeItem(MANUAL_LOCATION_STORAGE_KEY);
  emitLocationChange();
};

export const subscribeToLocationChanges = (callback: () => void) => {
  const w = getWindow();
  if (!w) return () => void 0;
  const handleCustom = () => callback();
  const handleStorage = (event: StorageEvent) => {
    if (event.key === MANUAL_LOCATION_STORAGE_KEY) {
      callback();
    }
  };
  w.addEventListener(LOCATION_SYNC_EVENT, handleCustom);
  w.addEventListener('storage', handleStorage);
  return () => {
    w.removeEventListener(LOCATION_SYNC_EVENT, handleCustom);
    w.removeEventListener('storage', handleStorage);
  };
};
