<template>
  <div aria-hidden="true" class="ridges-wrap">
    <svg
      v-for="layer in layers"
      :key="layer.id"
      class="parx ridge-svg"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      :style="{ transform: layer.transform }"
    >
      <path class="ridge-path" :style="{ fill: layer.fill }" :d="layer.d" />
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { MoodPalette } from '@/types/onboard';

const props = defineProps<{
  palette: MoodPalette;
  px: number;
  py: number;
  parallaxEnabled: boolean;
}>();

function parTransform(depth: number): string {
  if (!props.parallaxEnabled) return 'translate(0px, 0px) scale(1)';
  return `translate(${(props.px * depth).toFixed(1)}px, ${(props.py * depth * 0.6).toFixed(1)}px) scale(1.08)`;
}

const layers = computed(() => [
  {
    id: 'far',
    fill: props.palette.ridgeFar,
    transform: parTransform(-6),
    d: 'M0 560 C120 520 220 470 340 500 C460 530 520 440 660 420 C800 400 880 470 1000 480 C1120 490 1260 420 1440 470 L1440 900 L0 900 Z',
  },
  {
    id: 'mid',
    fill: props.palette.ridgeMid,
    transform: parTransform(-12),
    d: 'M0 640 C140 600 260 560 380 590 C520 625 600 540 760 540 C900 540 1000 610 1140 600 C1260 592 1350 560 1440 585 L1440 900 L0 900 Z',
  },
  {
    id: 'near',
    fill: props.palette.ridgeNear,
    transform: parTransform(-22),
    d: 'M0 720 C160 690 300 660 440 690 C580 720 680 650 840 660 C1000 670 1100 730 1240 715 C1330 705 1390 690 1440 700 L1440 900 L0 900 Z',
  },
  {
    id: 'front',
    fill: props.palette.ridgeFront,
    transform: parTransform(-36),
    d: 'M0 800 C200 770 380 790 560 780 C760 768 900 810 1100 800 C1260 792 1360 770 1440 780 L1440 900 L0 900 Z',
  },
]);
</script>

<style scoped>
.ridges-wrap {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.ridge-svg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: calc(100% + 56px);
  transform-origin: 50% 100%;
  transition: transform 0.5s ease-out;
}

.ridge-path {
  transition: fill 1.4s ease;
}
</style>
