<template>
  <form class="glass search-pill" role="search" @submit.prevent="submitSearch">
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
    <input
      ref="inputRef"
      v-model="query"
      type="search"
      aria-label="Search the web"
      placeholder="Search the web"
      class="search-input"
    />
    <kbd v-if="!query" aria-hidden="true" class="search-hint">/</kbd>
  </form>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useSearchStore } from '@/stores/search';
import type { SearchEngine } from '@/types/onboard';

const props = defineProps<{
  engine: SearchEngine;
}>();

const search = useSearchStore();
const query = computed({
  get: () => search.state.query,
  set: (value: string) => {
    search.state.query = value;
  },
});
const inputRef = ref<HTMLInputElement | null>(null);

const ENGINE_URLS: Record<SearchEngine, string> = {
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
};

function submitSearch() {
  const trimmed = query.value.trim();
  if (!trimmed) return;
  const base = ENGINE_URLS[props.engine] || ENGINE_URLS.google;
  window.open(`${base}${encodeURIComponent(trimmed)}`, '_blank', 'noopener,noreferrer');
}

function onDocumentKeyDown(e: KeyboardEvent) {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  ) {
    return;
  }
  e.preventDefault();
  inputRef.value?.focus();
}

onMounted(() => {
  document.addEventListener('keydown', onDocumentKeyDown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', onDocumentKeyDown);
});
</script>

<style scoped>
.search-pill {
  flex: 1 1 320px;
  max-width: 520px;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 46px;
  padding: 0 18px;
  border-radius: 23px;
}

.search-input {
  flex: 1;
  min-width: 0;
  background: none;
  border: 0;
  outline-offset: 6px;
  color: #fff;
  font-size: 15px;
}

.search-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
}

.search-hint {
  flex: none;
  font-family: var(--font-sans);
  font-size: 12px;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  color: rgba(255, 255, 255, 0.78);
}

@media (max-width: 720px) {
  .search-pill {
    order: 3;
    flex: 1 1 100%;
    max-width: none;
  }
  .search-hint {
    display: none;
  }
}
</style>
