<template>
  <div aria-hidden="true" class="scene-backdrop">
    <template v-if="showPhotoMode">
      <PhotoBackground :image-url="photoUrl" />
      <LegacyEffects
        :enabled="showEffects"
        :effect-type="effectType"
        :reduced-motion="reducedMotion"
      />
    </template>

    <template v-else>
      <!-- Stacked sky gradient layers for smooth crossfading -->
      <div
        v-for="moodId in MOOD_ORDER"
        :key="moodId"
        class="scene-layer sky-layer"
        :style="{
          background: MOOD_PALETTES[moodId].sky,
          opacity: moodId === activeMoodId ? 1 : 0,
        }"
      />

      <Stars
        :stars-opacity="palette.starsOpacity"
        :shoot-opacity="palette.shootOpacity"
        :px="px"
        :py="py"
        :parallax-enabled="parallaxActive"
      />

      <!-- Sun / Moon orb -->
      <div
        class="parx orb-position"
        :style="{
          '--orb-left': palette.orbLeft,
          '--orb-top': palette.orbTop,
          '--orb-left-sm': palette.orbLeftSm,
          '--orb-top-sm': palette.orbTopSm,
          transform: orbTransform,
        }"
      >
        <div
          class="orb-breathe orb-disc"
          :style="{
            background: palette.orbBg,
            '--orb-glow': palette.orbGlow,
            '--orb-glow-sm': palette.orbGlowSm,
          }"
        />
      </div>

      <!-- Drifting SVG clouds -->
      <div
        class="parx clouds-layer"
        :style="{
          opacity: palette.cloudOpacity,
          color: palette.cloudColor,
          transform: cloudsTransform,
        }"
      >
        <div
          v-for="(cloud, idx) in clouds"
          :key="idx"
          class="cloud"
          :class="{ 'cloud-desktop-only': idx === 3 }"
          :style="{
            top: cloud.y,
            width: cloud.w,
            opacity: cloud.o,
            animationDuration: cloud.dur,
            animationDelay: cloud.del,
          }"
        >
          <svg viewBox="0 0 120 48" width="100%" style="display: block">
            <path
              fill="currentColor"
              d="M18 42 C2 42 0 22 18 21 C20 6 42 2 52 15 C60 3 88 5 90 22 C110 20 118 42 98 42 Z"
            />
          </svg>
        </div>
      </div>

      <Ridges :palette="palette" :px="px" :py="py" :parallax-enabled="parallaxActive" />

      <!-- Bottom mist layer masked vertically so color transitions smoothly -->
      <div class="scene-layer mist-layer" :style="{ backgroundColor: palette.mist }" />
    </template>

    <!-- Legibility scrims (active for both scenes and photo backgrounds) -->
    <div class="scrim-top" />
    <div class="scrim-bottom" />

    <Fireflies
      v-if="!showPhotoMode"
      :enabled="fireflies && !reducedMotion && activeMoodId !== 'day'"
      :px="px"
      :py="py"
      :parallax-enabled="parallaxActive"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { MOOD_ORDER, MOOD_PALETTES } from '@/composables/useMood';
import type { LegacyEffectType, MoodId, MoodPalette } from '@/types/onboard';
import Fireflies from './Fireflies.vue';
import LegacyEffects from './LegacyEffects.vue';
import PhotoBackground from './PhotoBackground.vue';
import Ridges from './Ridges.vue';
import Stars from './Stars.vue';

const props = defineProps<{
  activeMoodId: MoodId;
  palette: MoodPalette;
  px: number;
  py: number;
  fireflies: boolean;
  parallaxEnabled: boolean;
  reducedMotion: boolean;
  showPhotoMode: boolean;
  photoUrl: string;
  showEffects: boolean;
  effectType: LegacyEffectType;
}>();

const parallaxActive = computed(() => props.parallaxEnabled && !props.reducedMotion);

const clouds = [
  { y: '9%', w: '190px', dur: '110s', del: '-20s', o: 0.9 },
  { y: '20%', w: '140px', dur: '150s', del: '-90s', o: 0.7 },
  { y: '30%', w: '230px', dur: '190s', del: '-50s', o: 0.55 },
  { y: '14%', w: '110px', dur: '130s', del: '-5s', o: 0.6 },
];

const orbTransform = computed(() => {
  if (!parallaxActive.value) return 'translate(-50%, -50%)';
  return `translate(-50%, -50%) translate(${(props.px * -8).toFixed(1)}px, ${(props.py * -5).toFixed(1)}px)`;
});

const cloudsTransform = computed(() => {
  if (!parallaxActive.value) return 'translate(0px, 0px)';
  return `translate(${(props.px * -14).toFixed(1)}px, ${(props.py * -6).toFixed(1)}px)`;
});
</script>

<style scoped>
.scene-backdrop {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.sky-layer {
  position: absolute;
  inset: 0;
  transition: opacity 1.4s ease;
}

.orb-position {
  position: absolute;
  left: var(--orb-left);
  top: var(--orb-top);
  transition:
    left 1.6s cubic-bezier(0.4, 0, 0.2, 1),
    top 1.6s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.5s ease-out;
}

.orb-disc {
  width: 170px;
  height: 170px;
  border-radius: 50%;
  box-shadow: var(--orb-glow);
}

.clouds-layer {
  position: absolute;
  inset: 0;
  transition:
    opacity 1.4s ease,
    color 1.4s ease,
    transform 0.5s ease-out;
}

.mist-layer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 46%;
  transition: background-color 1.4s ease;
  -webkit-mask-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
  mask-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
}

.scrim-top {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 300px;
  background: linear-gradient(to bottom, rgba(6, 8, 24, 0.34), rgba(6, 8, 24, 0));
}

.scrim-bottom {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 220px;
  background: linear-gradient(to top, rgba(6, 8, 24, 0.5), rgba(6, 8, 24, 0));
}

@media (max-width: 640px) {
  .orb-position {
    left: var(--orb-left-sm);
    top: var(--orb-top-sm);
  }
  .orb-disc {
    width: 130px;
    height: 130px;
    box-shadow: var(--orb-glow-sm);
  }
  .cloud-desktop-only {
    display: none;
  }
  .scrim-top {
    height: 260px;
  }
  .scrim-bottom {
    height: 200px;
  }
}
</style>
