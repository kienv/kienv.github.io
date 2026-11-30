import { ref, watch, type Ref } from 'vue';

export interface StorageEnvelope<T> {
  version: number;
  data: T;
}

export function readStorage<T>(key: string, fallback: T, expectedVersion = 2): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return cloneValue(fallback);
    const parsed = JSON.parse(raw) as Partial<StorageEnvelope<T>> | T;
    if (
      parsed &&
      typeof parsed === 'object' &&
      'version' in parsed &&
      'data' in parsed &&
      typeof parsed.version === 'number'
    ) {
      if (parsed.version === expectedVersion && parsed.data !== undefined) {
        return mergeWithFallback(fallback, parsed.data);
      }
    }
    return mergeWithFallback(fallback, parsed as T);
  } catch {
    return cloneValue(fallback);
  }
}

export function writeStorage<T>(key: string, value: T, version = 2): void {
  try {
    const payload: StorageEnvelope<T> = { version, data: value };
    const raw = JSON.stringify(payload);
    window.localStorage.setItem(key, raw);
    window.dispatchEvent(new CustomEvent('onboard:storage-change', { detail: { key, raw } }));
  } catch {
    // Ignore quota or storage errors silently so UI never crashes
  }
}

export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  options: { debounceMs?: number; version?: number } = {},
): { state: Ref<T>; flush: () => void } {
  const version = options.version ?? 2;
  const debounceMs = options.debounceMs ?? 250;
  const state = ref<T>(readStorage(key, defaultValue, version)) as Ref<T>;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    writeStorage(key, state.value, version);
  };

  watch(
    state,
    () => {
      if (debounceMs <= 0) {
        writeStorage(key, state.value, version);
        return;
      }
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        writeStorage(key, state.value, version);
      }, debounceMs);
    },
    { deep: true },
  );

  return { state, flush };
}

function cloneValue<T>(val: T): T {
  if (val === null || typeof val !== 'object') return val;
  return JSON.parse(JSON.stringify(val)) as T;
}

function mergeWithFallback<T>(fallback: T, incoming: unknown): T {
  if (
    fallback !== null &&
    typeof fallback === 'object' &&
    !Array.isArray(fallback) &&
    incoming !== null &&
    typeof incoming === 'object' &&
    !Array.isArray(incoming)
  ) {
    return { ...cloneValue(fallback), ...(incoming as Record<string, unknown>) } as T;
  }
  if (incoming === undefined) return cloneValue(fallback);
  return incoming as T;
}
