<template>
  <div class="rise2 breathe-panel">
    <div class="breathe-header">
      <span class="breathe-title">Breathe</span>
      <div class="breathe-controls">
        <button
          type="button"
          class="breathe-btn accent-transition"
          :style="running ? undefined : { background: accent, color: '#14122b', borderColor: accent }"
          @click="toggleRunning"
        >
          {{ buttonLabel }}
        </button>
        <button
          v-if="!running && elapsedSeconds > 0"
          type="button"
          class="press breathe-reset-btn"
          @click="resetSession"
        >
          Reset
        </button>
      </div>
    </div>

    <div class="breathe-stage">
      <div aria-hidden="true" class="breathe-outer-ring" />
      <div
        aria-hidden="true"
        class="breath breathe-inner-orb"
        :style="{
          borderColor: accent,
          boxShadow: `0 0 36px 4px ${accent}`,
          transform: reducedMotion || !running ? 'scale(1)' : `scale(${inhale ? 1.45 : 1})`,
        }"
      />
      <div class="breathe-cue">{{ cueText }}</div>
    </div>

    <div class="breathe-caption">Four seconds in, four seconds out.</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';

defineProps<{
  now: Date;
  accent: string;
  reducedMotion: boolean;
}>();

const running = ref(false);
const elapsedSeconds = ref(0);
let timerId: ReturnType<typeof setInterval> | null = null;

const inhale = computed(() => Math.floor(elapsedSeconds.value / 4) % 2 === 0);

const cueText = computed(() => {
  if (!running.value && elapsedSeconds.value === 0) return 'Press Start';
  if (!running.value) return 'Paused';
  return inhale.value ? 'Breathe in' : 'Breathe out';
});

const buttonLabel = computed(() => {
  if (running.value) return 'Pause';
  return elapsedSeconds.value > 0 ? 'Resume' : 'Start';
});

function stopTicker() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function toggleRunning() {
  if (running.value) {
    running.value = false;
    stopTicker();
    return;
  }
  running.value = true;
  stopTicker();
  timerId = setInterval(() => {
    elapsedSeconds.value += 1;
  }, 1000);
}

function resetSession() {
  running.value = false;
  stopTicker();
  elapsedSeconds.value = 0;
}

onUnmounted(stopTicker);
</script>

<style scoped>
.breathe-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breathe-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.breathe-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.breathe-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.breathe-btn,
.breathe-reset-btn {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}

.breathe-stage {
  position: relative;
  align-self: center;
  width: 210px;
  height: 210px;
  display: grid;
  place-items: center;
}

.breathe-outer-ring {
  position: absolute;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.breathe-inner-orb {
  position: absolute;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  border: 2px solid;
  transition: transform 4s ease-in-out;
}

.breathe-cue {
  position: relative;
  font-size: 17px;
  font-weight: 500;
}

.breathe-caption {
  text-align: center;
  font-size: 14px;
  opacity: 0.92;
}
</style>
