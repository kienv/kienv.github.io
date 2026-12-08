<template>
  <Teleport to="body">
    <div class="games-backdrop" :style="{ '--accent': accent }" @click.self="$emit('close')">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="games-title"
        class="glass rise2 games-dialog"
      >
        <header class="games-header">
          <div class="games-heading">
            <h2 id="games-title" class="games-title">{{ activeGame.name }}</h2>
            <p class="games-subtitle">{{ activeGame.subtitle }}</p>
          </div>

          <button
            ref="backBtnRef"
            type="button"
            class="press games-back-btn"
            @click="$emit('close')"
          >
            Back to focus →
          </button>
        </header>

        <nav v-if="GAMES.length > 1" aria-label="Choose a game" class="games-tabs">
          <button
            v-for="game in GAMES"
            :key="game.id"
            type="button"
            class="press games-tab-btn"
            :aria-pressed="activeGameId === game.id"
            @click="activeGameId = game.id"
          >
            {{ game.name }}
          </button>
        </nav>

        <div v-if="showBreakNudge" class="games-nudge" role="status" aria-live="polite">
          <span>Your focus is waiting whenever you’re ready.</span>
          <div class="nudge-actions">
            <button type="button" class="press nudge-btn" @click="$emit('close')">
              Back to focus →
            </button>
            <button
              type="button"
              class="press nudge-dismiss"
              aria-label="Dismiss break reminder"
              @click="showBreakNudge = false"
            >
              Keep playing
            </button>
          </div>
        </div>

        <component :is="activeGameComponent" :accent="accent" :reduced-motion="reducedMotion" />
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { GAMES, getGameById } from '@/games';

const NUDGE_DELAY_MS = 5 * 60 * 1000;

defineProps<{
  accent: string;
  reducedMotion: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const activeGameId = ref(GAMES[0].id);
const backBtnRef = ref<HTMLButtonElement | null>(null);
const showBreakNudge = ref(false);
let nudgeTimer: ReturnType<typeof setTimeout> | null = null;

const asyncComponents = new Map(
  GAMES.map((game) => [game.id, defineAsyncComponent(game.component)]),
);

const activeGame = computed(() => getGameById(activeGameId.value) ?? GAMES[0]);
const activeGameComponent = computed(
  () => asyncComponents.get(activeGame.value.id) ?? asyncComponents.values().next().value,
);

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && !e.defaultPrevented) {
    e.stopPropagation();
    emit('close');
  }
}

onMounted(async () => {
  document.addEventListener('keydown', onKeyDown);
  nudgeTimer = setTimeout(() => {
    showBreakNudge.value = true;
    nudgeTimer = null;
  }, NUDGE_DELAY_MS);
  await nextTick();
  backBtnRef.value?.focus();
});

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown);
  if (nudgeTimer !== null) {
    clearTimeout(nudgeTimer);
    nudgeTimer = null;
  }
});
</script>

<style scoped>
.games-backdrop {
  position: fixed;
  inset: 0;
  z-index: 45;
  background: rgba(6, 8, 24, 0.52);
  display: grid;
  place-items: center;
  padding: 16px;
  overflow-y: auto;
}

.games-dialog {
  width: min(468px, 100%);
  border-radius: 24px;
  padding: 20px 22px;
  background: rgba(12, 15, 34, 0.78);
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #fff;
}

.games-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.games-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.games-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.games-subtitle {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.78);
}

.games-back-btn {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid color-mix(in srgb, var(--accent), #fff 25%);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.games-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.games-tab-btn {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 20px;
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
}

.games-nudge {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 13px;
  color: rgba(255, 255, 255, 0.92);
}

.nudge-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nudge-btn,
.nudge-dismiss {
  min-height: 44px;
  padding: 0 14px;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}

@media (max-width: 440px) {
  .games-backdrop {
    padding: 6px 2px;
  }

  .games-dialog {
    padding: 14px 2px;
    border-radius: 20px;
    border-left: 0;
    border-right: 0;
  }

  .games-header,
  .games-tabs,
  .games-nudge {
    padding-inline: 10px;
  }
}
</style>
