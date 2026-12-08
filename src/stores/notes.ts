import { computed } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, useLocalStorage } from '@/composables/useLocalStorage';
import {
  sanitizeRichHtml,
  STORAGE_KEYS,
  stripHtmlToPlainText,
} from '@/migrations/legacyStorage';

export interface NotesState {
  text: string;
  richHtml: string;
  mode: 'plain' | 'rich';
}

export function createDefaultNotesState(): NotesState {
  return {
    text: '',
    richHtml: '',
    mode: 'plain',
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plainTextToHtml(text: string): string {
  if (!text.trim()) return '<p></p>';
  return text
    .split(/\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

export const useNotesStore = defineStore('notes', () => {
  const { state, flush } = useLocalStorage<NotesState>(
    STORAGE_KEYS.notes,
    createDefaultNotesState(),
    { debounceMs: 300, version: 2 },
  );

  const wordCount = computed(() => {
    const source =
      state.value.mode === 'rich' ? stripHtmlToPlainText(state.value.richHtml) : state.value.text;
    const matches = source.trim().match(/\S+/g);
    return matches ? matches.length : 0;
  });

  function setText(text: string) {
    state.value.text = text;
  }

  function setRichHtml(html: string) {
    const clean = sanitizeRichHtml(html);
    state.value.richHtml = clean;
    state.value.text = stripHtmlToPlainText(clean);
  }

  function setMode(nextMode: 'plain' | 'rich') {
    if (state.value.mode === nextMode) return;
    if (nextMode === 'rich') {
      state.value.richHtml = sanitizeRichHtml(plainTextToHtml(state.value.text));
    } else {
      state.value.text = stripHtmlToPlainText(state.value.richHtml);
    }
    state.value.mode = nextMode;
  }

  function reloadFromStorage() {
    const loaded = readStorage(STORAGE_KEYS.notes, createDefaultNotesState(), 2);
    loaded.richHtml = sanitizeRichHtml(loaded.richHtml);
    state.value = loaded;
  }

  function resetToDefaults() {
    state.value = createDefaultNotesState();
    flush();
  }

  return {
    state,
    flush,
    wordCount,
    setText,
    setRichHtml,
    setMode,
    reloadFromStorage,
    resetToDefaults,
  };
});
