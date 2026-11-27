<template>
  <div class="rise2 breathe-panel">
    <span class="breathe-title">Breathe</span>

    <div class="breathe-stage">
      <div aria-hidden="true" class="breathe-outer-ring" />
      <div
        aria-hidden="true"
        class="breath breathe-inner-orb"
        :style="{
          borderColor: accent,
          boxShadow: `0 0 36px 4px ${accent}`,
          transform: reducedMotion ? 'scale(1)' : `scale(${inhale ? 1.45 : 1})`,
        }"
      />
      <div class="breathe-cue">{{ inhale ? 'Breathe in' : 'Breathe out' }}</div>
    </div>

    <div class="breathe-caption">Four seconds in, four seconds out.</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  now: Date;
  accent: string;
  reducedMotion: boolean;
}>();

const inhale = computed(() => Math.floor(props.now.getSeconds() / 4) % 2 === 0);
</script>

<style scoped>
.breathe-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.breathe-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.breathe-stage {
  position: relative;
  align-self: center;
  width: 210px;
  height: 210px;
  display: grid;
  place-items: center;
}

.breathe-outer-ring {
  position: absolute;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.breathe-inner-orb {
  position: absolute;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  border: 2px solid;
  transition: transform 4s ease-in-out;
}

.breathe-cue {
  position: relative;
  font-size: 17px;
  font-weight: 500;
}

.breathe-caption {
  text-align: center;
  font-size: 14px;
  opacity: 0.92;
}
</style>
