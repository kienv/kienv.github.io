<template>
  <div
    class="app-shell"
    :class="{
      'intro-playing': introPlaying && !isReducedMotion,
      'intro-finished': introFinished,
    }"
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

    <div v-if="introPlaying && !isReducedMotion" class="intro-curtain" aria-hidden="true">
      <div class="intro-title">
        <span class="intro-title-dot" />
        <span>ONBOARD</span>
        <i />
      </div>
    </div>

    <div class="content-shell">
      <TopBar
        ref="topBarRef"
        :accent="palette.accent"
        :scene-selection="settings.state.sceneSelection"
        :search-engine="settings.state.searchEngine"
        :settings-open="settingsOpen"
        @select-scene="handleSceneSelect"
        @open-settings="settingsOpen = true"
        @replay-intro="replayIntro"
      />

      <RestReminderCountdown
        v-if="settings.state.breakReminderEnabled && settings.state.breakReminderNextAt !== null"
        :remaining-ms="breakReminderRemainingMs"
        @open-rest="openRestSettings"
      />

      <RestReminder
        :open="breakReminderOpen"
        :accent="palette.accent"
        @rested="completeBreak"
        @snooze="snoozeBreak"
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
            ref="focusCardRef"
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
            ref="sidePanelRef"
            :active-panel="settings.state.activePanel"
            :now="now"
            :accent="palette.accent"
            :reduced-motion="isReducedMotion"
          />
        </aside>
      </main>
    </div>

    <Dock
      ref="dockRef"
      :show-focus="settings.state.showFocus"
      :show-quote="settings.state.showQuote"
      :active-panel="settings.state.activePanel"
      :timer-running="timerStore.running"
      :timer-text="timerStore.formattedTime"
      :fireflies="settings.state.fireflies"
      :share-copied="shareCopied"
      :show-games="gamesOpen"
      @toggle-focus="settings.state.showFocus = !settings.state.showFocus"
      @toggle-quote="settings.state.showQuote = !settings.state.showQuote"
      @toggle-panel="settings.togglePanel($event)"
      @toggle-games="gamesOpen = !gamesOpen"
      @toggle-fireflies="settings.toggleFireflies()"
      @share="handleShare"
      @call-buddy="callBuddy"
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
      <span class="caption-sep" aria-hidden="true">·</span>
      <button type="button" class="caption-btn" @click="shortcutsOpen = true">About</button>
      <span class="caption-sep" aria-hidden="true">·</span>
      <a
        href="https://github.com/kienv/kienv.github.io"
        target="_blank"
        rel="noopener noreferrer"
        class="caption-link"
      >
        GitHub
      </a>
      <span class="caption-sep" aria-hidden="true">·</span>
      <a
        href="https://github.com/kienv/kienv.github.io/issues"
        target="_blank"
        rel="noopener noreferrer"
        class="caption-link"
      >
        Feedback
      </a>
    </footer>

    <SettingsDrawer
      :open="settingsOpen"
      :accent="palette.accent"
      @close="closeSettings"
      @refresh-photos="loadBackgroundPhotos(true)"
      @replay-intro="replayIntro(true)"
    />

    <OnboardingTour
      :open="tourOpen"
      :accent="palette.accent"
      @complete="finishOnboarding"
      @skip="finishOnboarding"
    />

    <ShortcutsModal :open="shortcutsOpen" @close="shortcutsOpen = false" />

    <GamesOverlay
      v-if="gamesOpen"
      :accent="palette.accent"
      :reduced-motion="isReducedMotion"
      @close="closeGames"
    />

    <Buddy
      v-if="settings.state.showBuddy"
      ref="buddyRef"
      :accent="palette.accent"
      :reduced-motion="isReducedMotion"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import Buddy from '@/components/Buddy.vue';
import Dock from '@/components/Dock.vue';
import FocusCard from '@/components/FocusCard.vue';
import Hero from '@/components/Hero.vue';
import OnboardingTour from '@/components/OnboardingTour.vue';
import QuoteCard from '@/components/QuoteCard.vue';
import RestReminder from '@/components/RestReminder.vue';
import RestReminderCountdown from '@/components/RestReminderCountdown.vue';
import SceneBackdrop from '@/components/scene/SceneBackdrop.vue';
import SettingsDrawer from '@/components/SettingsDrawer.vue';
import ShortcutsModal from '@/components/ShortcutsModal.vue';
import SidePanel from '@/components/SidePanel.vue';
import TopBar from '@/components/TopBar.vue';
import { useClock } from '@/composables/useClock';
import { formatGreetingForTime, useMood } from '@/composables/useMood';
import { useReducedMotion } from '@/composables/useReducedMotion';
import { hasCompletedOnboarding, markOnboardingCompleted } from '@/services/onboarding';
import { buildShareUrl, encodeShareHash, parseShareHash } from '@/services/shareLink';
import { useBackgroundStore } from '@/stores/background';
import { useSettingsStore } from '@/stores/settings';
import { useTimerStore } from '@/stores/timer';
import type { LegacyEffectType, SceneSelection } from '@/types/onboard';

const GamesOverlay = defineAsyncComponent(() => import('@/components/GamesOverlay.vue'));

const settings = useSettingsStore();
const timerStore = useTimerStore();
const backgroundStore = useBackgroundStore();
const { now } = useClock();

const { activeMoodId, palette, cssVars } = useMood(
  () => settings.state.sceneSelection,
  () => now.value,
);

const { isReducedMotion } = useReducedMotion(() => settings.state.motionPreference);

const firstVisit = !hasCompletedOnboarding();
const settingsOpen = ref(false);
const tourOpen = ref(false);
const shortcutsOpen = ref(false);
const gamesOpen = ref(false);
const shareCopied = ref(false);
const introPlaying = ref(firstVisit);
const introFinished = ref(!firstVisit);
const topBarRef = ref<InstanceType<typeof TopBar> | null>(null);
const dockRef = ref<InstanceType<typeof Dock> | null>(null);
const buddyRef = ref<InstanceType<typeof Buddy> | null>(null);
const focusCardRef = ref<InstanceType<typeof FocusCard> | null>(null);
const sidePanelRef = ref<InstanceType<typeof SidePanel> | null>(null);
const px = ref(0);
const py = ref(0);
let lastMoveAt = 0;
let introTimer: ReturnType<typeof setTimeout> | null = null;
let introRestartTimer: ReturnType<typeof setTimeout> | null = null;
let shareCopyTimer: ReturnType<typeof setTimeout> | null = null;
const breakReminderOpen = ref(false);
const breakReminderNow = ref(Date.now());
const notificationShownFor = ref<number | null>(null);
let breakReminderTimer: ReturnType<typeof setInterval> | null = null;

const greeting = computed(() => formatGreetingForTime(now.value, settings.state.userName));

const showPhotoMode = computed(
  () =>
    settings.state.backgroundMode === 'photos' &&
    Boolean(backgroundStore.loadedUrl) &&
    !backgroundStore.failed,
);

const breakReminderRemainingMs = computed(() => {
  const nextAt = settings.state.breakReminderNextAt;
  return nextAt === null ? 0 : Math.max(0, nextAt - breakReminderNow.value);
});

async function openRestSettings() {
  settings.state.activePanel = 'timer';
  await nextTick();
  await sidePanelRef.value?.focusRest();
}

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

function applyHashFromLocation() {
  if (typeof window === 'undefined') return;
  const parsed = parseShareHash(window.location.hash);
  if (parsed) {
    settings.applyShareConfig(parsed);
  }
}

applyHashFromLocation();

async function handleShare() {
  if (typeof window === 'undefined') return;
  const shareConfig = {
    sceneSelection: settings.state.sceneSelection,
    showFocus: settings.state.showFocus,
    showQuote: settings.state.showQuote,
    activePanel: settings.state.activePanel,
  };
  const hash = encodeShareHash(shareConfig);
  const url = buildShareUrl(shareConfig, window.location.href);
  try {
    window.history.replaceState(null, '', hash);
  } catch {
    // Ignore history errors in restricted contexts
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  } catch {
    // URL hash is still updated in the address bar if clipboard is blocked
  }
  shareCopied.value = true;
  if (shareCopyTimer !== null) clearTimeout(shareCopyTimer);
  shareCopyTimer = setTimeout(() => {
    shareCopied.value = false;
    shareCopyTimer = null;
  }, 2200);
}

function finishOnboarding() {
  markOnboardingCompleted();
  tourOpen.value = false;
}

async function callBuddy() {
  if (!settings.state.showBuddy) {
    settings.state.showBuddy = true;
    await nextTick();
  }
  buddyRef.value?.summon();
}

function closeSettings() {
  settingsOpen.value = false;
  topBarRef.value?.focusSettingsButton();
}

function closeGames() {
  gamesOpen.value = false;
  dockRef.value?.focusGamesButton();
}

function replayIntro(includeTour = false) {
  if (isReducedMotion.value) {
    if (includeTour) tourOpen.value = true;
    return;
  }
  introFinished.value = true;
  introPlaying.value = false;
  if (introTimer !== null) clearTimeout(introTimer);
  if (introRestartTimer !== null) clearTimeout(introRestartTimer);
  introRestartTimer = setTimeout(() => {
    introPlaying.value = true;
    introFinished.value = false;
    introRestartTimer = null;
    introTimer = setTimeout(() => {
      introPlaying.value = false;
      introFinished.value = true;
      introTimer = null;
      if (includeTour) {
        tourOpen.value = true;
      }
    }, 3600);
  }, 20);
}

async function onGlobalKeyDown(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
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
  if (settingsOpen.value || tourOpen.value || gamesOpen.value) return;

  if (e.key === '?') {
    e.preventDefault();
    shortcutsOpen.value = !shortcutsOpen.value;
    return;
  }
  if (shortcutsOpen.value) return;

  if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    settings.state.activePanel = 'notes';
    await nextTick();
    await sidePanelRef.value?.focusNotes();
  } else if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    settings.state.showFocus = true;
    await nextTick();
    await focusCardRef.value?.focusGoalInput();
  }
}

function checkBreakReminder() {
  const nextAt = settings.state.breakReminderNextAt;
  if (settings.state.breakReminderEnabled && nextAt !== null && Date.now() >= nextAt) {
    breakReminderOpen.value = true;
    if (
      document.visibilityState !== 'visible' &&
      settings.state.breakReminderNotifications &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted' &&
      notificationShownFor.value !== nextAt
    ) {
      notificationShownFor.value = nextAt;
      void showRestReminderNotification(nextAt);
    } else if (document.visibilityState === 'visible') {
      notificationShownFor.value = nextAt;
    }
  }
}

async function showRestReminderNotification(nextAt: number) {
  const title = 'Time to take a rest';
  const icon = new URL(`${import.meta.env.BASE_URL}icons/icon-192.png`, window.location.href).href;
  const options: NotificationOptions = {
    body: 'Step away, stretch, and give your eyes a break.',
    icon,
    badge: icon,
    tag: `onboard-rest-${nextAt}`,
    requireInteraction: true,
    data: { url: new URL(import.meta.env.BASE_URL, window.location.href).href },
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return;
      }
    }
    const notification = new Notification(title, options);
    notification.onclick = () => window.focus();
  } catch (error) {
    console.error('Unable to show the rest reminder notification.', error);
  }
}

function setupBreakReminderTimer() {
  if (breakReminderTimer !== null) {
    clearInterval(breakReminderTimer);
    breakReminderTimer = null;
  }
  if (!settings.state.breakReminderEnabled) {
    breakReminderOpen.value = false;
    return;
  }
  if (settings.state.breakReminderNextAt === null) {
    settings.scheduleBreakReminder(Date.now() + settings.state.breakReminderMinutes * 60 * 1000);
  }
  breakReminderNow.value = Date.now();
  checkBreakReminder();
  breakReminderTimer = setInterval(() => {
    breakReminderNow.value = Date.now();
    checkBreakReminder();
  }, 1000);
}

function completeBreak() {
  settings.scheduleBreakReminder(Date.now() + settings.state.breakReminderMinutes * 60 * 1000);
  breakReminderOpen.value = false;
}

function snoozeBreak() {
  settings.scheduleBreakReminder(Date.now() + 10 * 60 * 1000);
  breakReminderOpen.value = false;
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') {
    breakReminderNow.value = Date.now();
    checkBreakReminder();
  }
}

watch(
  () => [
    settings.state.breakReminderEnabled,
    settings.state.breakReminderMinutes,
    settings.state.breakReminderNextAt,
  ],
  setupBreakReminderTimer,
);

watch(isReducedMotion, (reduced) => {
  if (!reduced) return;
  introPlaying.value = false;
  introFinished.value = true;
  if (introTimer !== null) clearTimeout(introTimer);
  if (introRestartTimer !== null) clearTimeout(introRestartTimer);
  introTimer = null;
  introRestartTimer = null;
});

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
    autoBgTimer = setInterval(
      () => {
        backgroundStore.nextPhoto();
      },
      settings.state.autoBgMins * 60 * 1000,
    );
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
    autoEffectTimer = setInterval(
      () => {
        const idx = EFFECT_ORDER.indexOf(settings.state.effectType);
        settings.state.effectType = EFFECT_ORDER[(idx + 1) % EFFECT_ORDER.length];
      },
      settings.state.autoEffectMins * 60 * 1000,
    );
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
  document.addEventListener('visibilitychange', onVisibilityChange);
  document.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('hashchange', applyHashFromLocation);
  setupBreakReminderTimer();
  if (!firstVisit) {
    introPlaying.value = false;
    introFinished.value = true;
  } else if (isReducedMotion.value) {
    introPlaying.value = false;
    introFinished.value = true;
    tourOpen.value = true;
  } else {
    introTimer = setTimeout(() => {
      introPlaying.value = false;
      introFinished.value = true;
      introTimer = null;
      if (!hasCompletedOnboarding()) {
        tourOpen.value = true;
      }
    }, 3600);
  }
  loadBackgroundPhotos(false);
  setupBgTimers();
  setupEffectTimers();
});

onUnmounted(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange);
  document.removeEventListener('keydown', onGlobalKeyDown);
  window.removeEventListener('hashchange', applyHashFromLocation);
  if (introTimer !== null) clearTimeout(introTimer);
  if (introRestartTimer !== null) clearTimeout(introRestartTimer);
  if (shareCopyTimer !== null) clearTimeout(shareCopyTimer);
  if (autoBgTimer !== null) clearInterval(autoBgTimer);
  if (autoEffectTimer !== null) clearInterval(autoEffectTimer);
  if (breakReminderTimer !== null) clearInterval(breakReminderTimer);
  timerStore.stopInterval();
});
</script>

<style scoped>
.app-shell {
  position: relative;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: hidden;
  color: #fff;
}

.intro-curtain {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 48%, rgba(80, 80, 130, 0.24), transparent 42%), #050610;
  animation: intro-curtain-open 1.55s cubic-bezier(0.76, 0, 0.24, 1) both;
}

.intro-title {
  display: flex;
  align-items: center;
  gap: 12px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.32em;
  animation: intro-title-glow 1.15s ease-out both;
}

.intro-title-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 22px 6px color-mix(in srgb, var(--accent), transparent 30%);
}

.intro-title i {
  width: 42px;
  height: 1px;
  margin-left: 2px;
  background: linear-gradient(90deg, var(--accent), transparent);
  transform-origin: left;
  animation: intro-title-line 0.8s 0.25s ease-out both;
}

.content-shell {
  position: relative;
  z-index: 2;
  min-height: 100vh;
  min-height: 100dvh;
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

.caption-sep {
  margin: 0 6px;
  opacity: 0.7;
}

.caption-btn {
  border: 0;
  padding: 0;
  background: none;
  color: inherit;
  font-size: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .intro-curtain {
    display: none;
    animation: none;
  }
}

@media (max-width: 1040px) {
  .main-right {
    max-width: none;
    flex: 1 1 360px;
  }
}

@media (max-width: 640px) {
  .content-shell {
    padding: 20px 16px calc(116px + env(safe-area-inset-bottom));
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
    gap: 16px;
  }
  .scene-caption {
    display: none;
  }
}
</style>
