<template>
  <div aria-hidden="true" class="stars-layer">
    <div class="parx stars-field" :style="{ opacity: starsOpacity, transform: starsTransform }">
      <span
        v-for="(star, idx) in stars"
        :key="idx"
        class="star-dot"
        :style="{
          left: star.x,
          top: star.y,
          width: star.size,
          height: star.size,
          opacity: star.opacity,
        }"
      />
    </div>

    <div class="shoots-field" :style="{ opacity: shootOpacity }">
      <span
        v-for="(shoot, idx) in shoots"
        :key="idx"
        class="shoot"
        :style="{
          left: shoot.x,
          top: shoot.y,
          animationDelay: shoot.delay,
          animationDuration: shoot.duration,
        }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  starsOpacity: number;
  shootOpacity: number;
  px: number;
  py: number;
  parallaxEnabled: boolean;
}>();

const stars = Array.from({ length: 40 }, (_, i) => ({
  x: `${(i * 37 + 11) % 97}%`,
  y: `${(i * 53 + 7) % 52}%`,
  size: `${1 + (i % 3)}px`,
  opacity: 0.4 + ((i * 13) % 6) / 10,
}));

const shoots = [
  { x: '62%', y: '8%', delay: '1s', duration: '11s' },
  { x: '86%', y: '22%', delay: '5s', duration: '13s' },
  { x: '48%', y: '14%', delay: '8s', duration: '15s' },
];

const starsTransform = computed(() => {
  if (!props.parallaxEnabled) return 'translate(0px, 0px)';
  return `translate(${(props.px * -3).toFixed(1)}px, ${(props.py * -2).toFixed(1)}px)`;
});
</script>

<style scoped>
.stars-layer,
.stars-field,
.shoots-field {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.stars-field {
  transition:
    opacity 1.4s ease,
    transform 0.5s ease-out;
}

.shoots-field {
  transition: opacity 1.4s ease;
}

.star-dot {
  position: absolute;
  border-radius: 50%;
  background: #fff;
}
</style>
