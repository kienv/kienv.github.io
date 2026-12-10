<template>
  <section
    v-if="activePanel !== null || hasKeepRunning"
    v-show="activePanel !== null"
    class="glass lift rise side-panel"
    style="animation-delay: 0.3s"
    :aria-label="panelAriaLabel"
  >
    <NotesPanel v-if="activePanel === 'notes'" ref="notesPanelRef" />
    <TimerPanel v-else-if="activePanel === 'timer'" ref="timerPanelRef" :accent="accent" />
    <BreathePanel
      v-else-if="activePanel === 'breathe'"
      :now="now"
      :accent="accent"
      :reduced-motion="reducedMotion"
    />

    <EmbedPanel
      v-if="activePanel === 'embed' || hasKeepRunning"
      v-show="activePanel === 'embed'"
      :panel-open="activePanel === 'embed'"
      :accent="accent"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useEmbedsStore } from '@/stores/embeds';
import type { PanelId } from '@/types/onboard';
import BreathePanel from './BreathePanel.vue';
import EmbedPanel from './EmbedPanel.vue';
import NotesPanel from './NotesPanel.vue';
import TimerPanel from './TimerPanel.vue';

const props = defineProps<{
  activePanel: PanelId;
  now: Date;
  accent: string;
  reducedMotion: boolean;
}>();

const embedsStore = useEmbedsStore();
const notesPanelRef = ref<InstanceType<typeof NotesPanel> | null>(null);
const timerPanelRef = ref<InstanceType<typeof TimerPanel> | null>(null);

async function focusNotes() {
  await nextTick();
  await notesPanelRef.value?.focusInput();
}

async function focusRest() {
  await nextTick();
  await timerPanelRef.value?.focusRest();
}

defineExpose({ focusNotes, focusRest });

const hasKeepRunning = computed(() => embedsStore.state.items.some((item) => item.keepRunning));

const panelAriaLabel = computed(() => {
  switch (props.activePanel) {
    case 'notes':
      return 'Notes';
    case 'embed':
      return 'Embed';
    case 'timer':
      return 'Focus timer';
    case 'breathe':
      return 'Breathe';
    default:
      return 'Panel';
  }
});
</script>

<style scoped>
.side-panel {
  border-radius: 24px;
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (max-width: 900px) {
  .side-panel {
    position: static;
    width: 100%;
    max-height: none;
    overflow: visible;
    border-radius: 22px;
    padding: 16px 18px;
  }
}
</style>
