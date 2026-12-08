<template>
  <div role="group" aria-label="Scene" class="glass scene-switch">
    <button
      v-for="opt in options"
      :key="opt.id"
      type="button"
      class="press scene-btn"
      :aria-pressed="selection === opt.id"
      :style="
        selection === opt.id
          ? { background: accent, color: '#14122b' }
          : { background: 'transparent', color: '#fff' }
      "
      @click="$emit('select', opt.id)"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { SceneSelection } from '@/types/onboard';

defineProps<{
  selection: SceneSelection;
  accent: string;
}>();

defineEmits<{
  select: [selection: SceneSelection];
}>();

const options: Array<{ id: SceneSelection; label: string }> = [
  { id: 'dawn', label: 'Dawn' },
  { id: 'day', label: 'Day' },
  { id: 'dusk', label: 'Dusk' },
  { id: 'night', label: 'Night' },
  { id: 'auto', label: 'Auto' },
];
</script>

<style scoped>
.scene-switch {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 26px;
}

.scene-btn {
  height: 44px;
  min-width: 56px;
  padding: 0 13px;
  border: 0;
  border-radius: 22px;
  font-size: 14px;
  font-weight: 500;
  transition:
    background 0.4s ease,
    color 0.4s ease;
}

@media (max-width: 640px) {
  .scene-switch {
    max-width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    gap: 2px;
    padding: 3px;
    border-radius: 24px;
  }
  .scene-switch::-webkit-scrollbar {
    display: none;
  }
  .scene-btn {
    flex: none;
    min-width: 44px;
    padding: 0 8px;
    font-size: 13px;
    border-radius: 21px;
  }
}
</style>
