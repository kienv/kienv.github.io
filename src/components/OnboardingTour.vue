<template>
  <Teleport to="body">
    <div v-if="open" class="tour-backdrop" @click.self="skip">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        class="glass rise2 tour-dialog"
      >
        <div class="tour-top">
          <span class="tour-kicker">Welcome to Onboard · Step {{ stepIndex + 1 }} of {{ STEPS.length }}</span>
          <button type="button" class="press tour-skip" @click="skip">Skip</button>
        </div>

        <h2 id="tour-step-title" class="tour-title">{{ currentStep.title }}</h2>
        <p class="tour-body">{{ currentStep.body }}</p>

        <div class="tour-dots" aria-hidden="true">
          <span
            v-for="(step, idx) in STEPS"
            :key="step.id"
            class="tour-dot"
            :class="{ active: idx === stepIndex }"
            :style="idx === stepIndex ? { background: accent } : undefined"
          />
        </div>

        <div class="tour-actions">
          <button v-if="stepIndex > 0" type="button" class="press tour-secondary" @click="prev">
            Back
          </button>
          <button
            ref="primaryBtnRef"
            type="button"
            class="tour-primary accent-transition"
            :style="{ background: accent }"
            @click="next"
          >
            {{ isLast ? 'Get started' : 'Next' }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';

interface TourStep {
  id: string;
  title: string;
  body: string;
}

const STEPS: TourStep[] = [
  {
    id: 'focus',
    title: "Today's focus",
    body: "Set one meaningful goal for the day, break it into manageable steps, and build your completion streak. Click the weather chip anytime to set your city.",
  },
  {
    id: 'widgets',
    title: 'Notes & widgets',
    body: 'Use the dock at the bottom to toggle Focus or Quote cards, open Notes, start a Focus timer, run a Breathe exercise, or view sandboxed Embeds.',
  },
  {
    id: 'scenes',
    title: 'Scenes & settings',
    body: 'Pick Dawn, Day, Dusk, Night, or Auto in the top bar, share your setup with the Share button, and customize everything in Settings. Your data stays local in this browser.',
  },
];

const props = defineProps<{
  open: boolean;
  accent: string;
}>();

const emit = defineEmits<{
  complete: [];
  skip: [];
}>();

const stepIndex = ref(0);
const primaryBtnRef = ref<HTMLButtonElement | null>(null);

const currentStep = computed(() => STEPS[stepIndex.value] ?? STEPS[0]);
const isLast = computed(() => stepIndex.value >= STEPS.length - 1);

function next() {
  if (isLast.value) {
    emit('complete');
    return;
  }
  stepIndex.value += 1;
}

function prev() {
  if (stepIndex.value > 0) {
    stepIndex.value -= 1;
  }
}

function skip() {
  emit('skip');
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    e.stopPropagation();
    skip();
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      stepIndex.value = 0;
      document.addEventListener('keydown', onKeyDown);
      await nextTick();
      primaryBtnRef.value?.focus();
    } else {
      document.removeEventListener('keydown', onKeyDown);
    }
  },
  { immediate: true },
);

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped>
.tour-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(6, 8, 24, 0.56);
  display: grid;
  place-items: center;
  padding: 16px;
}

.tour-dialog {
  width: min(460px, 100%);
  border-radius: 24px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #fff;
}

.tour-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.tour-kicker {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.85;
}

.tour-skip {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
}

.tour-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 32px;
  font-weight: 400;
  line-height: 1.1;
}

.tour-body {
  margin: 0;
  font-size: 15px;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.92);
}

.tour-dots {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 2px;
}

.tour-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  transition:
    width 0.25s ease,
    background 0.25s ease;
}

.tour-dot.active {
  width: 22px;
  border-radius: 4px;
}

.tour-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
}

.tour-secondary {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 15px;
  font-weight: 500;
}

.tour-primary {
  min-height: 44px;
  padding: 0 22px;
  border: 0;
  border-radius: 22px;
  color: #14122b;
  font-size: 15px;
  font-weight: 700;
}
</style>
