<template>
  <section
    class="glass lift rise focus-card"
    style="animation-delay: 0.28s"
    aria-label="Today's focus"
  >
    <div class="focus-header">
      <span class="focus-label">Today’s focus</span>
      <span
        class="streak-badge accent-transition"
        :class="{ 'streak-active': goalStore.streak > 0 }"
        :style="{ background: accent }"
      >
        <span v-if="goalStore.streak > 0" aria-hidden="true">★</span>
        {{ streakText }}
      </span>
    </div>

    <div v-if="goalStore.canCarryOver" class="rise2 carryover-banner" role="region" aria-label="Previous focus">
      <p class="carryover-text">
        Yesterday’s focus wasn’t completed: <strong>{{ goalStore.state.goal }}</strong>
      </p>
      <div class="carryover-actions">
        <button
          type="button"
          class="carryover-primary accent-transition"
          :style="{ background: accent }"
          @click="goalStore.carryOverToToday()"
        >
          Carry over to today
        </button>
        <button
          type="button"
          class="press carryover-secondary"
          @click="goalStore.startFreshToday()"
        >
          Start fresh
        </button>
      </div>
    </div>

    <div class="goal-row">
      <div class="goal-check-wrap">
        <button
          type="button"
          class="goal-check-btn"
          aria-label="Mark today’s focus as done"
          :aria-pressed="goalStore.state.goalDone"
          :style="
            goalStore.state.goalDone
              ? { background: accent, borderColor: accent }
              : { background: 'transparent' }
          "
          @click="handleToggleGoal"
        >
          <svg
            v-if="goalStore.state.goalDone"
            class="pop"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12.5l4.5 4.5L19 7" />
          </svg>
        </button>

        <div v-if="celebrating && !reducedMotion" aria-hidden="true" class="confetti-origin">
          <span
            v-for="(cf, idx) in confetti"
            :key="idx"
            class="confetti-piece"
            :style="{
              width: cf.w,
              height: cf.h,
              borderRadius: cf.r,
              background: cf.c,
              animation: cf.anim,
            }"
          />
        </div>
      </div>

      <input
        ref="goalInputRef"
        type="text"
        aria-label="Today’s focus"
        placeholder="What is your focus today?"
        class="goal-input"
        :class="{ 'goal-done-text': goalStore.state.goalDone }"
        :value="goalStore.state.goal"
        @input="goalStore.setGoal(($event.target as HTMLInputElement).value)"
      />
    </div>

    <div
      v-if="goalStore.state.goalDone"
      class="rise2 goal-complete-note"
      :style="{ color: accent }"
    >
      Nice work. Today’s focus is complete.
    </div>

    <div v-if="goalStore.state.steps.length > 0" class="steps-list">
      <div v-for="step in goalStore.state.steps" :key="step.id" class="rise2 step-row">
        <button
          type="button"
          class="press step-toggle"
          :aria-pressed="step.done"
          @click="handleToggleStep(step.id)"
        >
          <span
            aria-hidden="true"
            class="step-checkbox"
            :style="
              step.done
                ? { background: accent, borderColor: accent }
                : { background: 'transparent' }
            "
          >
            <svg
              v-if="step.done"
              class="pop"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M5 12.5l4.5 4.5L19 7" />
            </svg>
          </span>
          <span class="step-label" :class="{ 'step-label-done': step.done }">{{ step.text }}</span>
        </button>

        <button
          type="button"
          class="press step-remove"
          :aria-label="`Remove step ${step.text}`"
          @click="goalStore.removeStep(step.id)"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>

    <div class="add-step-row">
      <input
        v-model="draft"
        type="text"
        maxlength="120"
        aria-label="Add a step"
        placeholder="Add a step"
        class="step-draft-input"
        @keydown.enter.prevent="submitStep"
      />
      <button
        type="button"
        class="step-add-btn accent-transition"
        aria-label="Add step"
        :style="{ background: accent }"
        @click="submitStep"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>

    <div class="progress-row">
      <div
        role="progressbar"
        aria-label="Steps completed"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="goalStore.progressPct"
        class="progress-track"
      >
        <div
          class="progress-fill accent-transition"
          :style="{ width: `${goalStore.progressPct}%`, background: accent }"
        />
      </div>
      <span class="progress-text">
        {{ goalStore.doneStepsCount }} of {{ goalStore.state.steps.length }} steps
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue';
import { useGoalStore } from '@/stores/goal';

const props = defineProps<{
  accent: string;
  reducedMotion: boolean;
}>();

const goalStore = useGoalStore();
const goalInputRef = ref<HTMLInputElement | null>(null);
const draft = ref('');
const celebrating = ref(false);
let celebrateTimer: ReturnType<typeof setTimeout> | null = null;

const confetti = Array.from({ length: 18 }, (_, i) => ({
  w: `${6 + (i % 3) * 3}px`,
  h: `${8 + (i % 4) * 3}px`,
  r: i % 2 ? '50%' : '2px',
  c: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f8f9fa', '#b388ff'][i % 6],
  anim: `burst${i % 8} ${(1.1 + (i % 5) * 0.12).toFixed(2)}s cubic-bezier(.15,.8,.3,1) ${((i % 4) * 0.04).toFixed(2)}s forwards`,
}));

const streakText = computed(() => {
  const n = goalStore.streak;
  return `${n}-day streak`;
});

function triggerCelebration() {
  if (props.reducedMotion) return;
  celebrating.value = false;
  if (celebrateTimer !== null) clearTimeout(celebrateTimer);
  requestAnimationFrame(() => {
    celebrating.value = true;
    celebrateTimer = setTimeout(() => {
      celebrating.value = false;
      celebrateTimer = null;
    }, 1800);
  });
}

function handleToggleGoal() {
  const completed = goalStore.toggleGoal();
  if (completed) {
    triggerCelebration();
  }
}

function handleToggleStep(id: string) {
  const allCompletedNow = goalStore.toggleStep(id);
  if (allCompletedNow) {
    triggerCelebration();
  }
}

function submitStep() {
  if (goalStore.addStep(draft.value)) {
    draft.value = '';
  }
}

async function focusGoalInput() {
  await nextTick();
  goalInputRef.value?.focus();
}

defineExpose({ focusGoalInput });

onUnmounted(() => {
  if (celebrateTimer !== null) {
    clearTimeout(celebrateTimer);
  }
});
</script>

<style scoped>
.focus-card {
  margin-top: 14px;
  max-width: 640px;
  border-radius: 24px;
  padding: 24px 26px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.focus-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.focus-label {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.streak-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 14px;
  color: #14122b;
}

.streak-active {
  font-weight: 700;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.22);
}

.carryover-banner {
  border-radius: 16px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.carryover-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.94);
}

.carryover-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.carryover-primary,
.carryover-secondary {
  min-height: 44px;
  padding: 0 16px;
  border-radius: 22px;
  font-size: 14px;
  font-weight: 600;
}

.carryover-primary {
  border: 0;
  color: #14122b;
}

.carryover-secondary {
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: transparent;
  color: #fff;
  font-weight: 500;
}

.goal-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.goal-check-wrap {
  position: relative;
  flex: none;
  width: 48px;
  height: 48px;
}

.goal-check-btn {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.9);
  display: grid;
  place-items: center;
  color: #14122b;
  transition:
    background 0.25s ease,
    border-color 0.25s ease;
}

.confetti-origin {
  position: absolute;
  left: 24px;
  top: 24px;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 5;
}

.confetti-piece {
  position: absolute;
  left: 0;
  top: 0;
}

.goal-input {
  flex: 1;
  min-width: 0;
  background: none;
  border: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.35);
  padding: 6px 0;
  color: #fff;
  font-size: 28px;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.goal-done-text {
  text-decoration: line-through;
  text-decoration-thickness: 2px;
}

.goal-complete-note {
  font-size: 15px;
  font-weight: 500;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.step-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 -10px;
}

.step-toggle {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 10px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: #fff;
  text-align: left;
  font-size: 17px;
}

.step-checkbox {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 7px;
  border: 2px solid rgba(255, 255, 255, 0.85);
  display: grid;
  place-items: center;
  color: #14122b;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.step-label {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.35;
}

.step-label-done {
  text-decoration: line-through;
  opacity: 0.8;
}

.step-remove {
  flex: none;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: transparent;
  color: #fff;
  display: grid;
  place-items: center;
  opacity: 0.85;
}

.add-step-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-draft-input {
  flex: 1;
  min-width: 0;
  height: 44px;
  border: 0;
  border-radius: 22px;
  padding: 0 18px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 16px;
}

.step-add-btn {
  flex: none;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  color: #14122b;
  display: grid;
  place-items: center;
}

.progress-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.progress-track {
  flex: 1;
  height: 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.22);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 4px;
  transition:
    width 0.6s cubic-bezier(0.3, 1, 0.4, 1),
    background 1s ease;
}

.progress-text {
  font-size: 14px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .focus-card {
    margin-top: 0;
    border-radius: 22px;
    padding: 16px 18px;
    gap: 12px;
  }
  .focus-label {
    font-size: 12px;
    letter-spacing: 0.16em;
  }
  .streak-badge {
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 12px;
  }
  .goal-row {
    gap: 14px;
  }
  .goal-check-wrap,
  .goal-check-btn {
    width: 44px;
    height: 44px;
  }
  .confetti-origin {
    left: 22px;
    top: 22px;
  }
  .goal-input {
    font-size: 22px;
  }
  .steps-list {
    max-height: 132px;
    overflow: hidden;
  }
  .progress-row {
    gap: 12px;
  }
  .progress-text {
    font-size: 13px;
  }
}
</style>
