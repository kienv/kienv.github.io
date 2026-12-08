import { defineStore } from 'pinia';
import { readStorage, useLocalStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';

export interface SearchState {
  query: string;
}

export function createDefaultSearchState(): SearchState {
  return { query: '' };
}

export const useSearchStore = defineStore('search', () => {
  const { state, flush } = useLocalStorage<SearchState>(
    STORAGE_KEYS.search,
    createDefaultSearchState(),
    { debounceMs: 250, version: 2 },
  );

  function reloadFromStorage() {
    state.value = readStorage(STORAGE_KEYS.search, createDefaultSearchState(), 2);
  }

  function resetToDefaults() {
    state.value = createDefaultSearchState();
    flush();
  }

  return { state, flush, reloadFromStorage, resetToDefaults };
});
