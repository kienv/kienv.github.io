<template>
  <header class="rise topbar">
    <div class="brand">
      <span
        aria-hidden="true"
        class="orb-breathe brand-dot accent-transition"
        :style="{ background: accent, boxShadow: `0 0 14px 3px ${accent}` }"
      />
      <h1 class="sr-only">Onboard</h1>
      <span class="brand-name" aria-hidden="true">Onboard</span>
    </div>

    <SearchBar :engine="searchEngine" />

    <div class="topbar-actions">
      <SceneSwitch
        :selection="sceneSelection"
        :accent="accent"
        @select="$emit('select-scene', $event)"
      />
      <button
        type="button"
        class="glass press replay-btn"
        aria-label="Replay app intro animation"
        title="Replay intro"
        @click="$emit('replay-intro')"
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 11a9 9 0 1 1 2.6 6.4" />
          <path d="M3 4v7h7" />
        </svg>
      </button>
      <button
        ref="settingsBtnRef"
        type="button"
        class="glass press settings-btn"
        aria-label="Open settings"
        :aria-expanded="settingsOpen"
        @click="$emit('open-settings')"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
          />
        </svg>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { SceneSelection, SearchEngine } from '@/types/onboard';
import SceneSwitch from './SceneSwitch.vue';
import SearchBar from './SearchBar.vue';

defineProps<{
  accent: string;
  sceneSelection: SceneSelection;
  searchEngine: SearchEngine;
  settingsOpen: boolean;
}>();

defineEmits<{
  'select-scene': [selection: SceneSelection];
  'open-settings': [];
  'replay-intro': [];
}>();

const settingsBtnRef = ref<HTMLButtonElement | null>(null);

defineExpose({
  focusSettingsButton: () => settingsBtnRef.value?.focus(),
});
</script>

<style scoped>
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.brand-name {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.settings-btn {
  width: 44px;
  height: 44px;
  border-radius: 22px;
  color: #fff;
  display: grid;
  place-items: center;
}

.replay-btn {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  color: #fff;
  display: grid;
  place-items: center;
}

@media (max-width: 640px) {
  .brand {
    gap: 8px;
  }
  .brand-dot {
    width: 10px;
    height: 10px;
  }
  .brand-name {
    font-size: 12px;
    letter-spacing: 0.16em;
  }
  .topbar-actions {
    gap: 6px;
    max-width: 100%;
  }
}
</style>
