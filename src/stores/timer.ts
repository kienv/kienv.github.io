import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsStore } from '@/stores/settings';

export const TIMER_PRESETS = [15, 25, 50] as const;

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function playCompletionChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.7);
    });
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export const useTimerStore = defineStore('timer', () => {
  const settings = useSettingsStore();
  const totalSeconds = ref(settings.state.timerDefaultMins * 60);
  const remainingSeconds = ref(settings.state.timerDefaultMins * 60);
  const running = ref(false);
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const formattedTime = computed(() => formatTimerSeconds(remainingSeconds.value));
  const ringOffset = computed(() =>
    (326.7 * (1 - remainingSeconds.value / Math.max(1, totalSeconds.value))).toFixed(1),
  );

  const buttonLabel = computed(() => {
    if (running.value) return 'Pause';
    if (remainingSeconds.value === 0) return 'Restart';
    if (remainingSeconds.value < totalSeconds.value) return 'Resume';
    return 'Start';
  });

  const statusNote = computed(() => {
    if (running.value) return 'Stay with one thing until the ring closes.';
    if (remainingSeconds.value === 0) return 'Session complete. Take a short break.';
    if (remainingSeconds.value < totalSeconds.value) return 'Paused.';
    return 'Pick a length, then press start.';
  });

  function stopInterval() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function startInterval() {
    stopInterval();
    intervalId = setInterval(() => {
      if (remainingSeconds.value > 1) {
        remainingSeconds.value -= 1;
      } else {
        remainingSeconds.value = 0;
        running.value = false;
        stopInterval();
        if (settings.state.timerChime) {
          playCompletionChime();
        }
      }
    }, 1000);
  }

  function setDurationMinutes(mins: number): boolean {
    if (!Number.isInteger(mins) || mins < 1 || mins > 180) {
      return false;
    }
    stopInterval();
    running.value = false;
    totalSeconds.value = mins * 60;
    remainingSeconds.value = mins * 60;
    return true;
  }

  function setPresetMinutes(mins: 15 | 25 | 50) {
    setDurationMinutes(mins);
  }

  function toggleStartPause() {
    if (running.value) {
      running.value = false;
      stopInterval();
      return;
    }
    if (remainingSeconds.value === 0) {
      remainingSeconds.value = totalSeconds.value;
    }
    running.value = true;
    startInterval();
  }

  function reset() {
    stopInterval();
    running.value = false;
    remainingSeconds.value = totalSeconds.value;
  }

  return {
    totalSeconds,
    remainingSeconds,
    running,
    formattedTime,
    ringOffset,
    buttonLabel,
    statusNote,
    setPresetMinutes,
    setDurationMinutes,
    toggleStartPause,
    reset,
    stopInterval,
  };
});
