<template>
  <nav aria-label="Widgets" class="glass dockin dock">
    <button
      v-for="item in items"
      :key="item.id"
      :ref="(el) => setBtnRef(item.id, el)"
      type="button"
      class="press dockbtn dock-btn"
      :aria-label="item.ariaLabel"
      :aria-pressed="item.hasPressed ? item.on : undefined"
      :style="item.on ? { background: 'rgba(255, 255, 255, 0.2)' } : { background: 'transparent' }"
      @click="item.action()"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path :d="item.d1" />
        <path :d="item.d2" />
      </svg>
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed, type ComponentPublicInstance } from 'vue';
import type { PanelId } from '@/types/onboard';

const props = defineProps<{
  showFocus: boolean;
  showQuote: boolean;
  activePanel: PanelId;
  timerRunning: boolean;
  timerText: string;
  fireflies: boolean;
  shareCopied?: boolean;
  showGames?: boolean;
}>();

const emit = defineEmits<{
  'toggle-focus': [];
  'toggle-quote': [];
  'toggle-panel': [panel: Exclude<PanelId, null>];
  'toggle-games': [];
  'toggle-fireflies': [];
  share: [];
  'call-buddy': [];
}>();

const buttonRefs = new Map<string, HTMLButtonElement>();

function setBtnRef(id: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLButtonElement) {
    buttonRefs.set(id, el);
  } else {
    buttonRefs.delete(id);
  }
}

function focusGamesButton() {
  buttonRefs.get('games')?.focus();
}

defineExpose({ focusGamesButton });

const ICONS = {
  focus: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8Z'],
  quote: ['M7 17h3l2-4V7H6v6h3', 'M15 17h3l2-4V7h-6v6h3'],
  notes: ['M7 3h7l4 4v14H7z', 'M14 3v4h4M10 12h5M10 16h5'],
  embed: ['M8 8l-4 4 4 4M16 8l4 4-4 4', 'M13.5 6l-3 12'],
  timer: ['M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16Z', 'M12 8v4l3 2M10 2h4'],
  breathe: ['M3 9c3 0 3-3 6-3s3 3 6 3 3-3 6-3', 'M3 17c3 0 3-3 6-3s3 3 6 3 3-3 6-3'],
  games: [
    'M4 5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm9 0a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5Z',
    'M4 14a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Zm12.5-1l3.5 3.5-3.5 3.5-3.5-3.5 3.5-3.5Z',
  ],
  fly: [
    'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z',
    'M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z',
  ],
  share: [
    'M15 8a3 3 0 1 0-2.8-4M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm9 5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M8.6 13.5l6.8 3.9M15.4 6.6L8.6 10.5',
  ],
  buddy: [
    'M12 7a7 7 0 1 0 0 14a7 7 0 0 0 0-14Z',
    'M12 7c0-2.5 1.8-4 4-4c0 2.2-1.5 4-4 4M9.5 13h.01M14.5 13h.01M9.5 16a3 3 0 0 0 5 0',
  ],
};

const items = computed(() => [
  {
    id: 'focus',
    label: 'Focus',
    on: props.showFocus,
    hasPressed: true,
    d1: ICONS.focus[0],
    d2: ICONS.focus[1],
    action: () => emit('toggle-focus'),
  },
  {
    id: 'quote',
    label: 'Quote',
    on: props.showQuote,
    hasPressed: true,
    d1: ICONS.quote[0],
    d2: ICONS.quote[1],
    action: () => emit('toggle-quote'),
  },
  {
    id: 'notes',
    label: 'Notes',
    on: props.activePanel === 'notes',
    hasPressed: true,
    d1: ICONS.notes[0],
    d2: ICONS.notes[1],
    action: () => emit('toggle-panel', 'notes'),
  },
  {
    id: 'embed',
    label: 'Embed',
    on: props.activePanel === 'embed',
    hasPressed: true,
    d1: ICONS.embed[0],
    d2: ICONS.embed[1],
    action: () => emit('toggle-panel', 'embed'),
  },
  {
    id: 'timer',
    label: props.timerRunning ? props.timerText : 'Timer',
    on: props.activePanel === 'timer',
    hasPressed: true,
    d1: ICONS.timer[0],
    d2: ICONS.timer[1],
    action: () => emit('toggle-panel', 'timer'),
  },
  {
    id: 'breathe',
    label: 'Breathe',
    on: props.activePanel === 'breathe',
    hasPressed: true,
    d1: ICONS.breathe[0],
    d2: ICONS.breathe[1],
    action: () => emit('toggle-panel', 'breathe'),
  },
  {
    id: 'games',
    label: 'Games',
    ariaLabel: 'Games',
    on: Boolean(props.showGames),
    hasPressed: true,
    d1: ICONS.games[0],
    d2: ICONS.games[1],
    action: () => emit('toggle-games'),
  },
  {
    id: 'fly',
    label: 'Fireflies',
    on: props.fireflies,
    hasPressed: true,
    d1: ICONS.fly[0],
    d2: ICONS.fly[1],
    action: () => emit('toggle-fireflies'),
  },
  {
    id: 'share',
    label: props.shareCopied ? 'Copied!' : 'Share',
    ariaLabel: 'Copy shareable link',
    on: Boolean(props.shareCopied),
    hasPressed: false,
    d1: ICONS.share[0],
    d2: ICONS.share[1],
    action: () => emit('share'),
  },
  {
    id: 'buddy',
    label: 'Buddy',
    ariaLabel: 'Call out buddy',
    on: false,
    hasPressed: false,
    d1: ICONS.buddy[0],
    d2: ICONS.buddy[1],
    action: () => emit('call-buddy'),
  },
]);
</script>

<style scoped>
.dock {
  position: fixed;
  z-index: 30;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  max-width: calc(100% - 24px);
  overflow-x: auto;
  display: flex;
  gap: 4px;
  padding: 6px;
  border-radius: 28px;
}

.dock-btn {
  flex: none;
  width: 68px;
  height: 58px;
  border: 0;
  border-radius: 22px;
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .dock {
    bottom: calc(12px + env(safe-area-inset-bottom));
    gap: 2px;
    padding: 5px;
    border-radius: 26px;
    max-width: calc(100% - 16px);
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
  }
  .dock::-webkit-scrollbar {
    display: none;
  }
  .dock-btn {
    width: 58px;
    height: 52px;
    border-radius: 21px;
    gap: 3px;
    font-size: 11px;
  }
}
</style>
