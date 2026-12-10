<template>
  <div class="rise2 timer-panel">
    <section class="timer-section" aria-labelledby="focus-timer-title">
      <div class="timer-header">
      <span id="focus-timer-title" class="timer-title">Focus timer</span>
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
          @click="selectPreset(mins)"
        >
          {{ mins }} min
        </button>
      </div>
    </div>

    <form class="custom-timer-form" @submit.prevent="applyCustomDuration">
      <label for="custom-timer-minutes" class="custom-timer-label">Custom (min)</label>
      <input
        id="custom-timer-minutes"
        v-model="customMinutesInput"
        type="number"
        min="1"
        max="180"
        step="1"
        inputmode="numeric"
        placeholder="e.g. 40"
        class="custom-timer-input"
        @input="customError = ''"
      />
      <button type="submit" class="press custom-timer-btn">Set</button>
    </form>
    <p v-if="customError" class="timer-error" role="alert">{{ customError }}</p>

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
    </section>

    <section ref="restSectionRef" class="timer-section rest-section" aria-labelledby="next-rest-title">
      <div class="rest-title-row">
        <span id="next-rest-title" class="timer-title">Next rest</span>
        <label class="rest-toggle">
          <input
            type="checkbox"
            :checked="settings.state.breakReminderEnabled"
            @change="setRestEnabled"
          />
          <span>{{ settings.state.breakReminderEnabled ? 'On' : 'Off' }}</span>
        </label>
      </div>

      <template v-if="settings.state.breakReminderEnabled">
        <div class="rest-controls">
          <label class="rest-field">
            <span>Repeat every</span>
            <span class="rest-input-group">
              <input
                v-model.number="restMinutesInput"
                type="number"
                min="1"
                max="1440"
                step="1"
                @change="applyRestInterval"
              />
              <span>min</span>
            </span>
          </label>
          <label class="rest-field">
            <span>Next rest at</span>
            <input
              v-model="nextRestInput"
              type="datetime-local"
              class="rest-date-input"
              @change="applyNextRest"
            />
          </label>
        </div>
        <div class="rest-live" role="timer" aria-label="Next rest countdown">
          <span>Next rest in</span>
          <strong>{{ restCountdown }}</strong>
        </div>
        <p v-if="restError" class="timer-error" role="alert">{{ restError }}</p>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { TIMER_PRESETS, useTimerStore } from '@/stores/timer';
import { useSettingsStore } from '@/stores/settings';

defineProps<{
  accent: string;
}>();

const timerStore = useTimerStore();
const settings = useSettingsStore();
const customMinutesInput = ref('');
const customError = ref('');
const restSectionRef = ref<HTMLElement | null>(null);
const restMinutesInput = ref<number | string>(settings.state.breakReminderMinutes);
const nextRestInput = ref(formatDateTimeLocal(settings.state.breakReminderNextAt));
const restError = ref('');
const restNow = ref(Date.now());
let restTimer: ReturnType<typeof setInterval> | null = null;

const restCountdown = computed(() => {
  const nextAt = settings.state.breakReminderNextAt;
  if (!nextAt) return '00:00';
  const totalSeconds = Math.ceil(Math.max(0, nextAt - restNow.value) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
});

function formatDateTimeLocal(timestamp: number | null): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function setRestEnabled(event: Event) {
  settings.setBreakReminderEnabled((event.currentTarget as HTMLInputElement).checked);
  nextRestInput.value = formatDateTimeLocal(settings.state.breakReminderNextAt);
}

function applyRestInterval() {
  const minutes = Number(restMinutesInput.value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    restError.value = 'Enter a whole number between 1 and 1440 minutes.';
    return;
  }
  restError.value = '';
  settings.setBreakReminderMinutes(minutes);
  nextRestInput.value = formatDateTimeLocal(settings.state.breakReminderNextAt);
  restNow.value = Date.now();
}

function applyNextRest() {
  if (!nextRestInput.value) {
    restError.value = 'Choose a next rest time.';
    return;
  }
  const timestamp = new Date(nextRestInput.value).getTime();
  if (!Number.isFinite(timestamp)) {
    restError.value = 'Choose a valid next rest time.';
    return;
  }
  restError.value = '';
  settings.scheduleBreakReminder(timestamp);
  restNow.value = Date.now();
}

async function focusRest() {
  await nextTick();
  restSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  restSectionRef.value?.querySelector<HTMLInputElement>('input')?.focus();
}

defineExpose({ focusRest });

function selectPreset(mins: (typeof TIMER_PRESETS)[number]) {
  customError.value = '';
  timerStore.setPresetMinutes(mins);
}

function applyCustomDuration() {
  const parsed = Number(customMinutesInput.value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 180) {
    customError.value = 'Enter a whole number from 1 to 180 minutes.';
    return;
  }
  customError.value = '';
  timerStore.setDurationMinutes(parsed);
  customMinutesInput.value = '';
}

onMounted(() => {
  restTimer = setInterval(() => {
    restNow.value = Date.now();
  }, 1000);
});

onUnmounted(() => {
  if (restTimer) clearInterval(restTimer);
});
</script>

<style scoped>
.timer-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.timer-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rest-section {
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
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
  flex-wrap: wrap;
  gap: 4px;
}

.custom-timer-form {
  display: flex;
  align-items: center;
  gap: 8px;
}

.custom-timer-label {
  font-size: 13px;
  opacity: 0.9;
  white-space: nowrap;
}

.custom-timer-input {
  flex: 1;
  min-width: 0;
  height: 44px;
  border: 0;
  border-radius: 22px;
  padding: 0 14px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 15px;
}

.custom-timer-btn {
  min-width: 56px;
  height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
}

.timer-error {
  margin: 0;
  font-size: 13px;
  color: #ffd1d1;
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

.rest-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.rest-toggle {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.rest-toggle input {
  width: 18px;
  height: 18px;
}

.rest-controls {
  display: grid;
  grid-template-columns: minmax(0, 0.75fr) minmax(0, 1.25fr);
  gap: 8px;
}

.rest-field {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}

.rest-input-group {
  height: 44px;
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 22px;
  padding: 0 10px 0 12px;
  background: rgba(255, 255, 255, 0.12);
}

.rest-input-group input,
.rest-date-input {
  min-width: 0;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  padding: 0 10px;
  font-size: 14px;
}

.rest-input-group input {
  width: 64px;
  background: transparent;
}

.rest-live {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 22px;
  padding: 0 14px;
  background: rgba(183, 244, 208, 0.1);
  color: #b7f4d0;
  font-size: 14px;
}

.rest-live strong {
  font-size: 18px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 420px) {
  .rest-controls {
    grid-template-columns: 1fr;
  }

  .timer-body {
    gap: 12px;
  }
}
</style>
