import type { CitizenAccount } from '../types';

const STORAGE_KEY = 'ruralcare-citizen-accounts';
const STORAGE_EVENT = 'citizen-accounts-updated';
const ACTIVE_CITIZEN_STORAGE_KEY = 'ruralcare-active-citizen';
const ACTIVE_CITIZEN_EVENT = 'active-citizen-updated';

const getWindow = () => (typeof window !== 'undefined' ? window : null);

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const readFromStorage = (): CitizenAccount[] => {
  const w = getWindow();
  if (!w) return [];
  const cached = w.localStorage.getItem(STORAGE_KEY);
  if (!cached) {
    w.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    return [];
  }
  try {
    const parsed = JSON.parse(cached) as CitizenAccount[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
};

const writeToStorage = (records: CitizenAccount[]) => {
  const w = getWindow();
  if (!w) return;
  w.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  w.dispatchEvent(new CustomEvent(STORAGE_EVENT));
};

const writeActiveCitizen = (record: CitizenAccount | null) => {
  const w = getWindow();
  if (!w) return;
  if (record) {
    w.localStorage.setItem(ACTIVE_CITIZEN_STORAGE_KEY, JSON.stringify(record));
  } else {
    w.localStorage.removeItem(ACTIVE_CITIZEN_STORAGE_KEY);
  }
  w.dispatchEvent(new CustomEvent(ACTIVE_CITIZEN_EVENT, { detail: record }));
};

export const getCitizenAccounts = (): CitizenAccount[] => readFromStorage();

export const findCitizenAccountByEmail = (email: string): CitizenAccount | undefined => {
  const normalized = normalizeEmail(email);
  return getCitizenAccounts().find((entry) => entry.email.toLowerCase() === normalized);
};

export const addCitizenAccount = (account: CitizenAccount): CitizenAccount => {
  const normalizedEmail = normalizeEmail(account.email);
  const existing = getCitizenAccounts();
  const existingMatch = existing.find((entry) => entry.email.toLowerCase() === normalizedEmail);
  const merged: CitizenAccount = {
    ...existingMatch,
    ...account,
    email: normalizedEmail,
  };
  const filtered = existing.filter((entry) => entry.email.toLowerCase() !== normalizedEmail);
  writeToStorage([merged, ...filtered]);
  return merged;
};

export const getActiveCitizenAccount = (): CitizenAccount | null => {
  const w = getWindow();
  if (!w) return null;
  const cached = w.localStorage.getItem(ACTIVE_CITIZEN_STORAGE_KEY);
  if (!cached) return null;
  try {
    return JSON.parse(cached) as CitizenAccount;
  } catch {
    return null;
  }
};

export const setActiveCitizenAccount = (account: CitizenAccount | null) => {
  writeActiveCitizen(account);
};

export const clearActiveCitizenAccount = () => {
  writeActiveCitizen(null);
};

export const subscribeToCitizenAccounts = (callback: () => void) => {
  const w = getWindow();
  if (!w) return () => void 0;
  const handleCustom = () => callback();
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };
  w.addEventListener(STORAGE_EVENT, handleCustom);
  w.addEventListener('storage', handleStorage);
  return () => {
    w.removeEventListener(STORAGE_EVENT, handleCustom);
    w.removeEventListener('storage', handleStorage);
  };
};

export const subscribeToActiveCitizen = (callback: (record: CitizenAccount | null) => void) => {
  const w = getWindow();
  if (!w) return () => void 0;
  const handleCustom = (event: Event) => {
    const detail = (event as CustomEvent<CitizenAccount | null>).detail;
    callback(detail ?? getActiveCitizenAccount());
  };
  const handleStorage = (event: StorageEvent) => {
    if (event.key === ACTIVE_CITIZEN_STORAGE_KEY) {
      if (event.newValue) {
        try {
          callback(JSON.parse(event.newValue) as CitizenAccount);
        } catch {
          callback(getActiveCitizenAccount());
        }
      } else {
        callback(null);
      }
    }
  };
  w.addEventListener(ACTIVE_CITIZEN_EVENT, handleCustom);
  w.addEventListener('storage', handleStorage);
  return () => {
    w.removeEventListener(ACTIVE_CITIZEN_EVENT, handleCustom);
    w.removeEventListener('storage', handleStorage);
  };
};
