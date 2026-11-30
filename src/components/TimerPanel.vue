<template>
  <div class="rise2 timer-panel">
    <div class="timer-header">
      <span class="timer-title">Focus timer</span>
      <div role="group" aria-label="Session length" class="timer-presets">
        <button
          v-for="mins in TIMER_PRESETS"
          :key="mins"
          type="button"
          class="press preset-btn"
          :aria-pressed="timerStore.totalSeconds === mins * 60"
          :style="
            timerStore.totalSeconds === mins * 60
              ? { background: accent, color: '#14122b', borderColor: accent }
              : { background: 'transparent' }
          "
          @click="timerStore.setPresetMinutes(mins)"
        >
          {{ mins }} min
        </button>
      </div>
    </div>

    <div class="timer-body">
      <div class="timer-ring-wrap">
        <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true" class="timer-svg">
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="rgba(255,255,255,.22)"
            stroke-width="8"
          />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke-width="8"
            stroke-linecap="round"
            class="timer-ring-progress"
            :style="{
              stroke: accent,
              strokeDasharray: '326.7',
              strokeDashoffset: timerStore.ringOffset,
            }"
          />
        </svg>
        <div role="timer" aria-live="off" class="timer-readout">{{ timerStore.formattedTime }}</div>
      </div>

      <div class="timer-controls">
        <button
          type="button"
          class="timer-primary-btn accent-transition"
          :style="{ background: accent }"
          @click="timerStore.toggleStartPause()"
        >
          {{ timerStore.buttonLabel }}
        </button>
        <button type="button" class="press timer-reset-btn" @click="timerStore.reset()">
          Reset
        </button>
      </div>
    </div>

    <div class="timer-note">{{ timerStore.statusNote }}</div>
  </div>
</template>

<script setup lang="ts">
import { TIMER_PRESETS, useTimerStore } from '@/stores/timer';

defineProps<{
  accent: string;
}>();

const timerStore = useTimerStore();
</script>

<style scoped>
.timer-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.timer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.timer-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.timer-presets {
  display: flex;
  gap: 4px;
}

.preset-btn {
  min-width: 56px;
  height: 44px;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  transition:
    background 0.25s ease,
    border-color 0.25s ease,
    color 0.25s ease;
}

.timer-body {
  display: flex;
  align-items: center;
  gap: 22px;
}

.timer-ring-wrap {
  position: relative;
  width: 120px;
  height: 120px;
  flex: none;
}

.timer-svg {
  transform: rotate(-90deg);
}

.timer-ring-progress {
  transition:
    stroke-dashoffset 1s linear,
    stroke 1s ease;
}

.timer-readout {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 38px;
}

.timer-controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.timer-primary-btn {
  height: 48px;
  border: 0;
  border-radius: 24px;
  color: #14122b;
  font-size: 16px;
  font-weight: 700;
}

.timer-reset-btn {
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 15px;
  font-weight: 500;
}

.timer-note {
  font-size: 14px;
  opacity: 0.92;
}
</style>
