import { computed } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, useLocalStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import type { CompletedGoalEntry, GoalStep } from '@/types/onboard';

export interface GoalState {
  goal: string;
  goalDone: boolean;
  currentCompletionId: string | null;
  steps: GoalStep[];
  history: CompletedGoalEntry[];
}

export function createDefaultGoalState(): GoalState {
  return {
    goal: '',
    goalDone: false,
    currentCompletionId: null,
    steps: [],
    history: [],
  };
}

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftLocalIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return toLocalIsoDate(dt);
}

export function calculateStreak(
  history: CompletedGoalEntry[],
  referenceDate: Date = new Date(),
): number {
  if (!history.length) return 0;
  const completedDates = new Set(
    history.map((item) => item.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
  );
  if (completedDates.size === 0) return 0;

  const today = toLocalIsoDate(referenceDate);
  const yesterday = shiftLocalIsoDate(today, -1);

  let cursor: string | null = null;
  if (completedDates.has(today)) {
    cursor = today;
  } else if (completedDates.has(yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (cursor && completedDates.has(cursor)) {
    streak += 1;
    cursor = shiftLocalIsoDate(cursor, -1);
  }
  return streak;
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useGoalStore = defineStore('goal', () => {
  const { state, flush } = useLocalStorage<GoalState>(
    STORAGE_KEYS.goal,
    createDefaultGoalState(),
    { debounceMs: 250, version: 2 },
  );

  const streak = computed(() => calculateStreak(state.value.history));
  const doneStepsCount = computed(() => state.value.steps.filter((s) => s.done).length);
  const progressPct = computed(() => {
    const total = state.value.steps.length;
    if (total === 0) return state.value.goalDone ? 100 : 0;
    return Math.round((100 * doneStepsCount.value) / total);
  });

  function setGoal(text: string) {
    state.value.goal = text;
  }

  function toggleGoal(now: Date = new Date()): boolean {
    const nextDone = !state.value.goalDone;
    state.value.goalDone = nextDone;

    if (nextDone) {
      const id = makeUid('goal');
      state.value.currentCompletionId = id;
      state.value.history.push({
        id,
        goal: state.value.goal.trim() || 'Daily focus',
        date: toLocalIsoDate(now),
      });
      return true;
    }

    // Un-completing removes ONLY the exact completion entry created by this completion
    if (state.value.currentCompletionId) {
      state.value.history = state.value.history.filter(
        (entry) => entry.id !== state.value.currentCompletionId,
      );
      state.value.currentCompletionId = null;
    }
    return false;
  }

  function addStep(rawText: string): boolean {
    const text = rawText.trim().slice(0, 120);
    if (!text) return false;
    state.value.steps.push({
      id: makeUid('step'),
      text,
      done: false,
    });
    return true;
  }

  function toggleStep(id: string): boolean {
    const wasAllDone =
      state.value.steps.length > 0 && state.value.steps.every((step) => step.done);
    state.value.steps = state.value.steps.map((step) =>
      step.id === id ? { ...step, done: !step.done } : step,
    );
    const isNowAllDone =
      state.value.steps.length > 0 && state.value.steps.every((step) => step.done);
    return !wasAllDone && isNowAllDone;
  }

  function removeStep(id: string) {
    state.value.steps = state.value.steps.filter((step) => step.id !== id);
  }

  function reloadFromStorage() {
    state.value = readStorage(STORAGE_KEYS.goal, createDefaultGoalState(), 2);
  }

  return {
    state,
    flush,
    streak,
    doneStepsCount,
    progressPct,
    setGoal,
    toggleGoal,
    addStep,
    toggleStep,
    removeStep,
    reloadFromStorage,
  };
});
