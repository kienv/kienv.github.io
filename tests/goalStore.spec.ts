import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { calculateStreak, toLocalIsoDate, useGoalStore } from '@/stores/goal';

describe('goal store & streak calculation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
  });

  it('calculates consecutive-day streaks ending today or yesterday', () => {
    const ref = new Date(2026, 10, 27, 10, 0, 0); // 2026-11-27
    expect(
      calculateStreak(
        [
          { id: '1', goal: 'A', date: '2026-11-25' },
          { id: '2', goal: 'B', date: '2026-11-26' },
          { id: '3', goal: 'C', date: '2026-11-27' },
          { id: '4', goal: 'C2', date: '2026-11-27' }, // duplicate day shouldn't double count
        ],
        ref,
      ),
    ).toBe(3);

    // Ending yesterday still counts
    expect(
      calculateStreak(
        [
          { id: '1', goal: 'A', date: '2026-11-25' },
          { id: '2', goal: 'B', date: '2026-11-26' },
        ],
        ref,
      ),
    ).toBe(2);

    // Gap breaks streak
    expect(
      calculateStreak([{ id: '1', goal: 'A', date: '2026-11-24' }], ref),
    ).toBe(0);
  });

  it('removes only the matching completion entry when un-completing a duplicate goal', () => {
    const store = useGoalStore();
    store.state.history.push({
      id: 'past-1',
      goal: 'Write report',
      date: '2026-11-26',
    });

    store.setGoal('Write report');
    const celebrated = store.toggleGoal(new Date(2026, 10, 27));
    expect(celebrated).toBe(true);
    expect(store.state.history).toHaveLength(2);

    const celebratedAgain = store.toggleGoal(new Date(2026, 10, 27));
    expect(celebratedAgain).toBe(false);
    // Past completion with the identical goal text must remain intact!
    expect(store.state.history).toHaveLength(1);
    expect(store.state.history[0].id).toBe('past-1');
  });

  it('adds, caps, toggles, and removes steps cleanly', () => {
    const store = useGoalStore();
    expect(store.addStep('   ')).toBe(false);

    const longText = 'a'.repeat(150);
    expect(store.addStep(longText)).toBe(true);
    expect(store.state.steps[0].text).toHaveLength(120);

    expect(store.addStep('Second step')).toBe(true);
    expect(store.toggleStep(store.state.steps[0].id)).toBe(false);
    expect(store.toggleStep(store.state.steps[1].id)).toBe(true); // last remaining step triggers celebrate!
    expect(store.progressPct).toBe(100);

    store.removeStep(store.state.steps[0].id);
    expect(store.state.steps).toHaveLength(1);
  });

  it('formats local ISO dates with zero-padding', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
