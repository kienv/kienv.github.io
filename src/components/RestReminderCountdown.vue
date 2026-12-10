<template>
  <button
    type="button"
    class="rest-countdown"
    :data-tone="tone"
    :aria-label="`Next rest in ${timeLeft}`"
    @click="$emit('open-rest')"
  >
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
    <span
      >Next rest in <strong>{{ timeLeft }}</strong></span
    >
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  remainingMs: number;
}>();

defineEmits<{
  'open-rest': [];
}>();

const timeLeft = computed(() => {
  const totalSeconds = Math.ceil(Math.max(0, props.remainingMs) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${twoDigits(minutes)}:${twoDigits(seconds)}`;
});

const tone = computed(() => {
  if (props.remainingMs <= 5 * 60 * 1000) return 'urgent';
  if (props.remainingMs <= 15 * 60 * 1000) return 'soon';
  return 'calm';
});
</script>

<style scoped>
.rest-countdown {
  position: relative;
  align-self: flex-end;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  margin-top: -22px;
  padding: 0 15px;
  border: 1px solid currentColor;
  border-radius: 22px;
  background: rgba(8, 10, 26, 0.48);
  font-size: 14px;
  backdrop-filter: blur(12px);
  transition:
    color 250ms ease,
    background-color 250ms ease,
    border-color 250ms ease;
}

.rest-countdown::after {
  position: absolute;
  inset: -3px;
  border: 1px solid currentColor;
  border-radius: inherit;
  content: '';
  opacity: 0;
  pointer-events: none;
  animation: rest-countdown-pulse 2.4s ease-out infinite;
}

.rest-countdown[data-tone='soon']::after {
  animation-duration: 1.6s;
}

.rest-countdown[data-tone='urgent']::after {
  animation-duration: 0.9s;
}

.rest-countdown strong {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.rest-countdown[data-tone='calm'] {
  color: #b7f4d0;
  background-color: rgba(14, 90, 62, 0.42);
}

.rest-countdown[data-tone='soon'] {
  color: #ffe09a;
  background-color: rgba(112, 78, 16, 0.48);
}

.rest-countdown[data-tone='urgent'] {
  color: #ffc0c0;
  background-color: rgba(124, 35, 44, 0.52);
}

@keyframes rest-countdown-pulse {
  0% {
    transform: scale(1);
    opacity: 0.55;
  }
  100% {
    transform: scale(1.12);
    opacity: 0;
  }
}

@media (max-width: 640px) {
  .rest-countdown {
    margin-top: -8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rest-countdown {
    transition: none;
  }

  .rest-countdown::after {
    animation: none;
  }
}
</style>
