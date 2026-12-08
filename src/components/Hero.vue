<template>
  <div class="hero-block">
    <div class="rise greeting" style="animation-delay: 0.05s">{{ greeting }}</div>

    <ClockDisplay
      :now="now"
      :use24h="use24h"
      :accent="accent"
      @toggle-format="$emit('toggle-format')"
    />

    <p class="tagline">Your calm start to the day — focus, notes and time in one place.</p>

    <InfoChips
      :now="now"
      :unit="tempUnit"
      :accent="accent"
      @toggle-unit="$emit('toggle-unit')"
    />
  </div>
</template>

<script setup lang="ts">
import type { TempUnit } from '@/types/onboard';
import ClockDisplay from './ClockDisplay.vue';
import InfoChips from './InfoChips.vue';

defineProps<{
  greeting: string;
  now: Date;
  use24h: boolean;
  tempUnit: TempUnit;
  accent: string;
}>();

defineEmits<{
  'toggle-format': [];
  'toggle-unit': [];
}>();
</script>

<style scoped>
.hero-block {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.greeting {
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  text-shadow: 0 1px 12px rgba(0, 0, 0, 0.35);
}

.tagline {
  margin: 0;
  max-width: 46ch;
  font-size: 15px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 10px rgba(0, 0, 0, 0.35);
}

@media (max-width: 640px) {
  .hero-block {
    gap: 8px;
    margin-top: 4px;
  }
  .greeting {
    font-size: 13px;
    letter-spacing: 0.18em;
    text-shadow: 0 1px 10px rgba(0, 0, 0, 0.4);
  }
  .tagline {
    font-size: 14px;
  }
}
</style>
