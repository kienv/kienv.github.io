import { STORAGE_KEYS } from '@/migrations/legacyStorage';

export const MATCH3_RESET_EVENT = 'onboard:match3-reset';
export const MATCH3_IMPORT_EVENT = 'onboard:match3-import';

export function clearAllGameSaves(storage?: Storage): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    target?.removeItem(STORAGE_KEYS.match3);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MATCH3_RESET_EVENT));
    }
  } catch {
    // Ignore storage errors
  }
}

export function notifyGameSavesImported(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MATCH3_IMPORT_EVENT));
  }
}
