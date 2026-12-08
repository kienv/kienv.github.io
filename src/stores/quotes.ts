import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, useLocalStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { FALLBACK_QUOTES, loadQuoteChunk, loadQuoteIndex } from '@/services/quotes';
import type { QuoteItem } from '@/types/onboard';

export interface QuotesPersistedState {
  favorites: Record<string, QuoteItem>;
}

export function createDefaultQuotesPersisted(): QuotesPersistedState {
  return {
    favorites: {},
  };
}

function quoteKey(q: QuoteItem): string {
  return `${q.author}::${q.text}`.toLowerCase();
}

export const useQuotesStore = defineStore('quotes', () => {
  const { state: persisted, flush } = useLocalStorage<QuotesPersistedState>(
    STORAGE_KEYS.quotes,
    createDefaultQuotesPersisted(),
    { debounceMs: 250, version: 2 },
  );

  const pool = ref<QuoteItem[]>([...FALLBACK_QUOTES]);
  const currentQuote = ref<QuoteItem>(FALLBACK_QUOTES[0]);
  const transitionCount = ref(0);
  const chunkFiles = ref<string[]>([]);
  const loadedChunks = new Set<string>();

  const isLiked = computed(() => Boolean(persisted.value.favorites[quoteKey(currentQuote.value)]));
  const favoriteList = computed(() => Object.values(persisted.value.favorites));

  async function init() {
    const index = await loadQuoteIndex();
    chunkFiles.value = index.chunks;
    if (index.chunks.length > 0) {
      const firstChunk = index.chunks[Math.floor(Math.random() * index.chunks.length)];
      await ensureChunkLoaded(firstChunk);
      pickRandomQuote();
    }
  }

  async function ensureChunkLoaded(chunkFile: string) {
    if (loadedChunks.has(chunkFile)) return;
    loadedChunks.add(chunkFile);
    const items = await loadQuoteChunk(chunkFile);
    if (items.length > 0) {
      pool.value = pool.value.concat(items);
    }
  }

  function pickRandomQuote() {
    if (pool.value.length <= 1) return;
    const currentText = currentQuote.value.text;
    let candidate = pool.value[Math.floor(Math.random() * pool.value.length)];
    for (let i = 0; i < 4 && candidate.text === currentText; i += 1) {
      candidate = pool.value[Math.floor(Math.random() * pool.value.length)];
    }
    currentQuote.value = candidate;
    transitionCount.value += 1;
  }

  async function nextQuote() {
    if (chunkFiles.value.length > loadedChunks.size && Math.random() < 0.35) {
      const remaining = chunkFiles.value.filter((c) => !loadedChunks.has(c));
      if (remaining.length > 0) {
        const nextFile = remaining[Math.floor(Math.random() * remaining.length)];
        await ensureChunkLoaded(nextFile);
      }
    }
    pickRandomQuote();
  }

  function toggleFavorite() {
    const key = quoteKey(currentQuote.value);
    const copy = { ...persisted.value.favorites };
    if (copy[key]) {
      delete copy[key];
    } else {
      copy[key] = { ...currentQuote.value };
    }
    persisted.value.favorites = copy;
  }

  function reloadFromStorage() {
    persisted.value = readStorage(STORAGE_KEYS.quotes, createDefaultQuotesPersisted(), 2);
  }

  function resetToDefaults() {
    persisted.value = createDefaultQuotesPersisted();
    flush();
  }

  return {
    persisted,
    currentQuote,
    transitionCount,
    isLiked,
    favoriteList,
    init,
    nextQuote,
    toggleFavorite,
    reloadFromStorage,
    resetToDefaults,
  };
});
