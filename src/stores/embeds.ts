import { computed } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, useLocalStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import type { EmbedItem } from '@/types/onboard';

export interface EmbedsState {
  items: EmbedItem[];
  activeIndex: number;
}

export function createDefaultEmbedsState(): EmbedsState {
  return {
    items: [],
    activeIndex: 0,
  };
}

function makeEmbedId(): string {
  return `emb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useEmbedsStore = defineStore('embeds', () => {
  const { state, flush } = useLocalStorage<EmbedsState>(
    STORAGE_KEYS.embeds,
    createDefaultEmbedsState(),
    { debounceMs: 250, version: 2 },
  );

  const activeEmbed = computed<EmbedItem | null>(() => {
    const list = state.value.items;
    if (!list.length) return null;
    const idx = ((state.value.activeIndex % list.length) + list.length) % list.length;
    return list[idx] ?? null;
  });

  function mountedEmbeds(isPanelOpen: boolean): EmbedItem[] {
    const active = activeEmbed.value;
    return state.value.items.filter((item) => {
      if (isPanelOpen && active?.id === item.id) return true;
      return item.keepRunning;
    });
  }

  function addEmbed(
    name: string,
    html: string,
    keepRunning: boolean,
    type: 'html' | 'youtube' = 'html',
    youtubeId?: string,
  ) {
    const trimmedName = name.trim();
    const trimmedHtml = html.trim();
    if (!trimmedName || !trimmedHtml) return;
    state.value.items.push({
      id: makeEmbedId(),
      name: trimmedName,
      html: trimmedHtml,
      keepRunning,
      type,
      ...(youtubeId ? { youtubeId } : {}),
    });
    state.value.activeIndex = state.value.items.length - 1;
  }

  function updateEmbed(
    id: string,
    name: string,
    html: string,
    keepRunning: boolean,
    type: 'html' | 'youtube' = 'html',
    youtubeId?: string,
  ) {
    const trimmedName = name.trim();
    const trimmedHtml = html.trim();
    if (!trimmedName || !trimmedHtml) return;
    state.value.items = state.value.items.map((item) =>
      item.id === id
        ? {
            ...item,
            name: trimmedName,
            html: trimmedHtml,
            keepRunning,
            type,
            youtubeId,
          }
        : item,
    );
  }

  function deleteEmbed(id: string) {
    const idx = state.value.items.findIndex((item) => item.id === id);
    if (idx === -1) return;
    state.value.items = state.value.items.filter((item) => item.id !== id);
    if (state.value.items.length === 0) {
      state.value.activeIndex = 0;
    } else if (state.value.activeIndex >= state.value.items.length) {
      state.value.activeIndex = state.value.items.length - 1;
    }
  }

  function nextEmbed() {
    const len = state.value.items.length;
    if (len === 0) return;
    state.value.activeIndex = (state.value.activeIndex + 1) % len;
  }

  function prevEmbed() {
    const len = state.value.items.length;
    if (len === 0) return;
    state.value.activeIndex = (state.value.activeIndex - 1 + len) % len;
  }

  function reloadFromStorage() {
    state.value = readStorage(STORAGE_KEYS.embeds, createDefaultEmbedsState(), 2);
  }

  function resetToDefaults() {
    state.value = createDefaultEmbedsState();
    flush();
  }

  return {
    state,
    flush,
    activeEmbed,
    mountedEmbeds,
    addEmbed,
    updateEmbed,
    deleteEmbed,
    nextEmbed,
    prevEmbed,
    reloadFromStorage,
    resetToDefaults,
  };
});
