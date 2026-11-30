<template>
  <div
    v-if="enabled"
    aria-hidden="true"
    class="parx fireflies-layer"
    :style="{ transform: fliesTransform }"
  >
    <span
      v-for="(fly, idx) in flies"
      :key="idx"
      class="fly"
      :style="{
        left: fly.x,
        top: fly.y,
        animationDuration: fly.dur,
        animationDelay: fly.del,
      }"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  enabled: boolean;
  px: number;
  py: number;
  parallaxEnabled: boolean;
}>();

const flies = Array.from({ length: 16 }, (_, i) => ({
  x: `${((i * 61 + 9) % 92) + 3}%`,
  y: `${56 + ((i * 29) % 38)}%`,
  dur: `${(7 + (i % 5) * 1.7).toFixed(1)}s`,
  del: `${(-(i * 0.9)).toFixed(1)}s`,
}));

const fliesTransform = computed(() => {
  if (!props.parallaxEnabled) return 'translate(0px, 0px)';
  return `translate(${(props.px * -26).toFixed(1)}px, ${(props.py * -12).toFixed(1)}px)`;
});
</script>

<style scoped>
.fireflies-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: transform 0.5s ease-out;
}
</style>
