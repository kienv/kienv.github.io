<template>
  <div
    class="app-shell"
    :style="cssVars"
    :data-reduced-motion="isReducedMotion ? 'true' : 'false'"
    @mousemove="onPointerMove"
    @mouseleave="onPointerLeave"
  >
    <SceneBackdrop
      :active-mood-id="activeMoodId"
      :palette="palette"
      :px="px"
      :py="py"
      :fireflies="settings.state.fireflies"
      :parallax-enabled="settings.state.parallax"
      :reduced-motion="isReducedMotion"
      :show-photo-mode="showPhotoMode"
      :photo-url="backgroundStore.loadedUrl"
      :show-effects="settings.state.showEffects"
      :effect-type="settings.state.effectType"
    />

    <div class="content-shell">
      <TopBar
        ref="topBarRef"
        :accent="palette.accent"
        :scene-selection="settings.state.sceneSelection"
        :search-engine="settings.state.searchEngine"
        :settings-open="settingsOpen"
        @select-scene="handleSceneSelect"
        @open-settings="settingsOpen = true"
      />

      <main class="dashboard-main">
        <section class="main-left" aria-label="Clock and focus">
          <Hero
            :greeting="greeting"
            :now="now"
            :use24h="settings.state.use24h"
            :temp-unit="settings.state.tempUnit"
            :accent="palette.accent"
            @toggle-format="settings.toggleClockFormat()"
            @toggle-unit="settings.toggleTempUnit()"
          />

          <FocusCard
            v-if="settings.state.showFocus"
            :accent="palette.accent"
            :reduced-motion="isReducedMotion"
          />
        </section>

        <aside class="main-right" aria-label="Inspiration and tools">
          <QuoteCard
            v-if="settings.state.showQuote"
            :accent="palette.accent"
            :auto-rotate-mins="settings.state.autoQuotesMins"
          />

          <SidePanel
            :active-panel="settings.state.activePanel"
            :now="now"
            :accent="palette.accent"
            :reduced-motion="isReducedMotion"
          />
        </aside>
      </main>
    </div>

    <Dock
      :show-focus="settings.state.showFocus"
      :show-quote="settings.state.showQuote"
      :active-panel="settings.state.activePanel"
      :timer-running="timerStore.running"
      :timer-text="timerStore.formattedTime"
      :fireflies="settings.state.fireflies"
      @toggle-focus="settings.state.showFocus = !settings.state.showFocus"
      @toggle-quote="settings.state.showQuote = !settings.state.showQuote"
      @toggle-panel="settings.togglePanel($event)"
      @toggle-fireflies="settings.toggleFireflies()"
      @cycle-scene="cycleSceneMood"
    />

    <footer class="scene-caption">
      <template v-if="showPhotoMode && backgroundStore.currentPhoto">
        <span v-if="backgroundStore.currentPhoto.location?.name">
          {{ backgroundStore.currentPhoto.location.name }} ·
        </span>
        <template v-if="backgroundStore.currentPhoto.source === 'unsplash'">
          <a
            v-if="backgroundStore.currentPhoto.link"
            :href="backgroundStore.currentPhoto.link"
            target="_blank"
            rel="noopener noreferrer"
            class="caption-link"
          >
            Photo
          </a>
          <span v-else>Photo</span>
          by
          <a
            v-if="backgroundStore.currentPhoto.username"
            :href="`https://unsplash.com/@${backgroundStore.currentPhoto.username}?utm_source=onboard&utm_medium=referral`"
            target="_blank"
            rel="noopener noreferrer"
            class="caption-link"
          >
            {{ backgroundStore.currentPhoto.author || 'Unknown' }}
          </a>
          <span v-else>{{ backgroundStore.currentPhoto.author || 'Unknown' }}</span>
          on
          <a
            href="https://unsplash.com/?utm_source=onboard&utm_medium=referral"
            target="_blank"
            rel="noopener noreferrer"
            class="caption-link"
          >
            Unsplash
          </a>
        </template>
        <template v-else-if="backgroundStore.currentPhoto.source === 'nasa'">
          {{ backgroundStore.currentPhoto.description || 'NASA APOD' }} ·
          {{ backgroundStore.currentPhoto.author || 'NASA' }}
        </template>
        <template v-else>
          Photo by {{ backgroundStore.currentPhoto.author || 'Curated collection' }}
        </template>
      </template>
      <template v-else>
        {{ palette.label }} scene<span v-if="settings.state.parallax && !isReducedMotion">
          · move your pointer to look around</span
        >
      </template>
    </footer>

    <SettingsDrawer
      :open="settingsOpen"
      :accent="palette.accent"
      @close="closeSettings"
      @refresh-photos="loadBackgroundPhotos(true)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import Dock from '@/components/Dock.vue';
import FocusCard from '@/components/FocusCard.vue';
import Hero from '@/components/Hero.vue';
import QuoteCard from '@/components/QuoteCard.vue';
import SceneBackdrop from '@/components/scene/SceneBackdrop.vue';
import SettingsDrawer from '@/components/SettingsDrawer.vue';
import SidePanel from '@/components/SidePanel.vue';
import TopBar from '@/components/TopBar.vue';
import { useClock } from '@/composables/useClock';
import { formatGreeting, MOOD_ORDER, useMood } from '@/composables/useMood';
import { useReducedMotion } from '@/composables/useReducedMotion';
import { useBackgroundStore } from '@/stores/background';
import { useSettingsStore } from '@/stores/settings';
import { useTimerStore } from '@/stores/timer';
import type { LegacyEffectType, SceneSelection } from '@/types/onboard';

const settings = useSettingsStore();
const timerStore = useTimerStore();
const backgroundStore = useBackgroundStore();
const { now } = useClock();

const { activeMoodId, palette, cssVars } = useMood(
  () => settings.state.sceneSelection,
  () => now.value,
);

const { isReducedMotion } = useReducedMotion(() => settings.state.motionPreference);

const settingsOpen = ref(false);
const topBarRef = ref<InstanceType<typeof TopBar> | null>(null);
const px = ref(0);
const py = ref(0);
let lastMoveAt = 0;

const greeting = computed(() => formatGreeting(activeMoodId.value, settings.state.userName));

const showPhotoMode = computed(
  () =>
    settings.state.backgroundMode === 'photos' &&
    Boolean(backgroundStore.loadedUrl) &&
    !backgroundStore.failed,
);

function onPointerMove(e: MouseEvent) {
  if (!settings.state.parallax || isReducedMotion.value) return;
  const ts = Date.now();
  if (ts - lastMoveAt < 40) return;
  lastMoveAt = ts;
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  px.value = Math.max(-1, Math.min(1, nx));
  py.value = Math.max(-1, Math.min(1, ny));
}

function onPointerLeave() {
  px.value = 0;
  py.value = 0;
}

function handleSceneSelect(selection: SceneSelection) {
  settings.setSceneSelection(selection);
  if (settings.state.backgroundMode === 'photos') {
    settings.state.backgroundMode = 'scenes';
  }
}

function cycleSceneMood() {
  if (settings.state.backgroundMode === 'photos') {
    backgroundStore.nextPhoto();
    return;
  }
  const idx = MOOD_ORDER.indexOf(activeMoodId.value);
  const nextMood = MOOD_ORDER[(idx + 1) % MOOD_ORDER.length];
  settings.setSceneSelection(nextMood);
}

function closeSettings() {
  settingsOpen.value = false;
  topBarRef.value?.focusSettingsButton();
}

let autoBgTimer: ReturnType<typeof setInterval> | null = null;
let autoEffectTimer: ReturnType<typeof setInterval> | null = null;
const EFFECT_ORDER: LegacyEffectType[] = ['Firefly', 'Particle', 'Star', 'Bar', 'Box'];

async function loadBackgroundPhotos(force = false) {
  if (settings.state.backgroundMode !== 'photos') return;
  await backgroundStore.loadPhotos({
    source: settings.state.photoSource,
    query: settings.state.photoQuery,
    nasaApiKey: settings.state.nasaApiKey,
    unsplashApiKey: settings.state.unsplashApiKey,
    force,
  });
}

function setupBgTimers() {
  if (autoBgTimer !== null) {
    clearInterval(autoBgTimer);
    autoBgTimer = null;
  }
  if (settings.state.backgroundMode === 'photos' && settings.state.autoBgMins > 0) {
    autoBgTimer = setInterval(() => {
      backgroundStore.nextPhoto();
    }, settings.state.autoBgMins * 60 * 1000);
  }
}

function setupEffectTimers() {
  if (autoEffectTimer !== null) {
    clearInterval(autoEffectTimer);
    autoEffectTimer = null;
  }
  if (
    settings.state.backgroundMode === 'photos' &&
    settings.state.showEffects &&
    settings.state.autoEffectMins > 0 &&
    !isReducedMotion.value
  ) {
    autoEffectTimer = setInterval(() => {
      const idx = EFFECT_ORDER.indexOf(settings.state.effectType);
      settings.state.effectType = EFFECT_ORDER[(idx + 1) % EFFECT_ORDER.length];
    }, settings.state.autoEffectMins * 60 * 1000);
  }
}

watch(
  () => [
    settings.state.backgroundMode,
    settings.state.photoSource,
    settings.state.photoQuery,
    settings.state.nasaApiKey,
    settings.state.unsplashApiKey,
  ],
  () => {
    loadBackgroundPhotos(false);
    setupBgTimers();
  },
);

watch(() => settings.state.autoBgMins, setupBgTimers);
watch(
  () => [
    settings.state.backgroundMode,
    settings.state.showEffects,
    settings.state.autoEffectMins,
    isReducedMotion.value,
  ],
  setupEffectTimers,
);

onMounted(() => {
  loadBackgroundPhotos(false);
  setupBgTimers();
  setupEffectTimers();
});

onUnmounted(() => {
  if (autoBgTimer !== null) clearInterval(autoBgTimer);
  if (autoEffectTimer !== null) clearInterval(autoEffectTimer);
  timerStore.stopInterval();
});
</script>

<style scoped>
.app-shell {
  position: relative;
  width: 100%;
  min-height: 100vh;
  overflow-x: hidden;
  color: #fff;
}

.content-shell {
  position: relative;
  z-index: 2;
  min-height: 100vh;
  padding: 28px 44px 140px;
  display: flex;
  flex-direction: column;
  gap: 34px;
}

.dashboard-main {
  display: flex;
  flex-wrap: wrap;
  gap: 36px;
  align-items: flex-start;
}

.main-left {
  flex: 1 1 560px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.main-right {
  flex: 0 1 420px;
  min-width: 0;
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.scene-caption {
  position: fixed;
  z-index: 3;
  left: 44px;
  bottom: 30px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.5);
}

.caption-link {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
}

@media (max-width: 1040px) {
  .main-right {
    max-width: none;
    flex: 1 1 360px;
  }
}

@media (max-width: 640px) {
  .content-shell {
    padding: 24px 20px 104px;
    gap: 16px;
  }
  .dashboard-main {
    gap: 16px;
  }
  .main-left {
    flex: 1 1 100%;
    gap: 14px;
  }
  .main-right {
    flex: 1 1 100%;
  }
  .scene-caption {
    display: none;
  }
}
</style>
