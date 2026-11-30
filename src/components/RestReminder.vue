<template>
  <Teleport to="body">
    <div v-if="open" class="rest-backdrop" @click.self="$emit('snooze')">
      <section
        class="glass rest-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rest-title"
        aria-describedby="rest-description"
        @keydown.esc.stop.prevent="$emit('snooze')"
      >
        <svg
          class="rest-icon"
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="m12 2 1.8 7.2L21 11l-7.2 1.8L12 20l-1.8-7.2L3 11l7.2-1.8L12 2Z" />
          <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
        </svg>
        <p class="rest-eyebrow">A moment for yourself</p>
        <h2 id="rest-title">Time to take a rest</h2>
        <p id="rest-description" class="rest-description">
          Step away for a moment, stretch, and give your eyes a break.
        </p>
        <div class="rest-actions">
          <button
            ref="primaryButton"
            type="button"
            class="rest-primary"
            :style="{ background: accent }"
            @click="$emit('rested')"
          >
            I took a break
          </button>
          <button type="button" class="rest-secondary" @click="$emit('snooze')">
            Remind me in 10 minutes
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  accent: string;
}>();

defineEmits<{
  rested: [];
  snooze: [];
}>();

const primaryButton = ref<HTMLButtonElement | null>(null);

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    await nextTick();
    primaryButton.value?.focus();
  },
);
</script>

<style scoped>
.rest-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  padding: 20px;
  display: grid;
  place-items: center;
  background: rgba(5, 6, 16, 0.72);
  backdrop-filter: blur(8px);
}

.rest-dialog {
  width: min(440px, 100%);
  padding: 32px;
  border-radius: 24px;
  color: #fff;
  text-align: center;
}

.rest-icon {
  display: block;
  margin: 0 auto;
  color: var(--accent);
}

.rest-eyebrow {
  margin: 8px 0 10px;
  font-size: 12px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.8;
}

.rest-dialog h2 {
  margin: 0;
  font-size: clamp(24px, 6vw, 32px);
}

.rest-description {
  margin: 12px 0 24px;
  font-size: 15px;
  line-height: 1.5;
  opacity: 0.86;
}

.rest-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.rest-primary,
.rest-secondary {
  min-height: 46px;
  padding: 0 18px;
  border-radius: 24px;
  font-size: 15px;
  font-weight: 700;
}

.rest-primary {
  border: 0;
  color: #14122b;
}

.rest-secondary {
  border: 1px solid rgba(255, 255, 255, 0.4);
  background: transparent;
  color: #fff;
  font-weight: 500;
}
</style>
