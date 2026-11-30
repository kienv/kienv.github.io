<template>
  <div class="rise clock-wrap" style="animation-delay: 0.12s">
    <button
      type="button"
      class="clock-btn"
      :aria-label="`Switch between 12-hour and 24-hour time (currently ${use24h ? '24-hour' : '12-hour'})`"
      @click="$emit('toggle-format')"
    >
      <span class="clock-digits">
        {{ parts.hh }}<span class="blink">:</span
        ><span class="clock-mm" :style="{ animation: tickAnim }">{{ parts.mm }}</span>
      </span>
      <span v-if="parts.ampm" class="clock-ampm">{{ parts.ampm }}</span>
    </button>

    <div aria-hidden="true" class="seconds-track">
      <div
        class="seconds-fill accent-transition"
        :style="{
          background: accent,
          width: `${((parts.sec + 1) / 60) * 100}%`,
          transition: parts.sec === 0 ? 'none' : 'width 1s linear, background 1s ease',
        }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatTimeParts } from '@/composables/useClock';

const props = defineProps<{
  now: Date;
  use24h: boolean;
  accent: string;
}>();

defineEmits<{
  'toggle-format': [];
}>();

const parts = computed(() => formatTimeParts(props.now, props.use24h));

const tickAnim = computed(() => {
  const parity = props.now.getMinutes() % 2;
  return `tick${parity} .45s cubic-bezier(.2,.8,.2,1)`;
});
</script>

<style scoped>
.clock-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: flex-start;
}

.clock-btn {
  display: flex;
  align-items: baseline;
  gap: 14px;
  background: none;
  border: 0;
  padding: 0;
  margin: 0;
  color: #fff;
  font-family: var(--font-serif);
  font-weight: 400;
  line-height: 0.92;
  text-align: left;
  text-shadow: 0 6px 50px rgba(0, 0, 0, 0.28);
}

.clock-digits {
  font-size: clamp(120px, 14.5vw, 208px);
  letter-spacing: -0.02em;
}

.clock-mm {
  display: inline-block;
}

.clock-ampm {
  font-size: clamp(26px, 2.8vw, 40px);
  font-style: italic;
  opacity: 0.9;
}

.seconds-track {
  height: 3px;
  width: 360px;
  max-width: 100%;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.2);
  overflow: hidden;
}

.seconds-fill {
  height: 100%;
  border-radius: 2px;
}

@media (max-width: 640px) {
  .clock-wrap {
    gap: 8px;
  }
  .clock-btn {
    gap: clamp(4px, 2vw, 10px);
    text-shadow: 0 6px 40px rgba(0, 0, 0, 0.28);
  }
  .clock-digits {
    font-size: clamp(72px, 24vw, 112px);
  }
  .clock-ampm {
    font-size: clamp(20px, 7vw, 28px);
  }
  .seconds-track {
    width: min(240px, 100%);
  }
}
</style>
