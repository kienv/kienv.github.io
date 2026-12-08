import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { formatGreetingForTime } from '@/composables/useMood';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import {
  hasCompletedOnboarding,
  markOnboardingCompleted,
  seedFirstVisitDemoData,
} from '@/services/onboarding';
import { buildShareUrl, encodeShareHash, parseShareHash } from '@/services/shareLink';
import { useEmbedsStore } from '@/stores/embeds';
import { useGoalStore } from '@/stores/goal';
import { useNotesStore } from '@/stores/notes';

describe('time-of-day greeting', () => {
  it('derives greeting from local hour independent of scene', () => {
    expect(formatGreetingForTime(new Date(2026, 11, 7, 10, 8), '')).toBe('Good morning');
    expect(formatGreetingForTime(new Date(2026, 11, 7, 10, 8), 'Alex')).toBe('Good morning, Alex');
    expect(formatGreetingForTime(new Date(2026, 11, 7, 14, 0), '')).toBe('Good afternoon');
    expect(formatGreetingForTime(new Date(2026, 11, 7, 18, 30), 'Sam')).toBe('Good evening, Sam');
    expect(formatGreetingForTime(new Date(2026, 11, 7, 23, 0), '')).toBe('Still up?');
    expect(formatGreetingForTime(new Date(2026, 11, 7, 2, 0), 'Kai')).toBe('Still up, Kai?');
  });
});

describe('share link hash encoding and parsing', () => {
  it('encodes scene and enabled widgets cleanly', () => {
    expect(
      encodeShareHash({
        sceneSelection: 'day',
        showFocus: true,
        showQuote: false,
        activePanel: 'timer',
      }),
    ).toBe('#scene=day&widgets=focus,timer');

    expect(
      encodeShareHash({
        sceneSelection: 'night',
        showFocus: false,
        showQuote: false,
        activePanel: null,
      }),
    ).toBe('#scene=night&widgets=none');
  });

  it('parses valid share hashes and ignores invalid values', () => {
    expect(parseShareHash('#scene=day&widgets=focus,notes,timer')).toEqual({
      sceneSelection: 'day',
      showFocus: true,
      showQuote: false,
      activePanel: 'notes',
    });

    expect(parseShareHash('#scene=dusk&widgets=none')).toEqual({
      sceneSelection: 'dusk',
      showFocus: false,
      showQuote: false,
      activePanel: null,
    });

    expect(parseShareHash('#foo=bar')).toBeNull();
    expect(parseShareHash('')).toBeNull();
  });

  it('builds a full share URL preserving origin and path', () => {
    const url = buildShareUrl(
      {
        sceneSelection: 'dawn',
        showFocus: true,
        showQuote: true,
        activePanel: 'notes',
      },
      'https://kienv.github.io/#old=1',
    );
    expect(url).toBe('https://kienv.github.io/#scene=dawn&widgets=focus,quote,notes');
  });
});

describe('first-visit onboarding and demo seeding', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
  });

  it('tracks onboarding completion flag in localStorage', () => {
    expect(hasCompletedOnboarding()).toBe(false);
    markOnboardingCompleted();
    expect(hasCompletedOnboarding()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEYS.onboarded)).toBe('1');
  });

  it('seeds demo data only once on first visit and reset clears it', () => {
    const first = seedFirstVisitDemoData(window.localStorage, new Date(2026, 11, 8));
    expect(first).toBe(true);

    const goalStore = useGoalStore();
    const notesStore = useNotesStore();
    const embedsStore = useEmbedsStore();

    expect(goalStore.state.goal).toBe('Finish the quarterly report');
    expect(goalStore.state.steps).toHaveLength(3);
    expect(goalStore.doneStepsCount).toBe(1);
    expect(notesStore.state.text).toContain('Welcome to Onboard');
    expect(embedsStore.state.items).toHaveLength(1);

    // Calling again does not re-seed
    goalStore.resetToDefaults();
    notesStore.resetToDefaults();
    embedsStore.resetToDefaults();
    expect(seedFirstVisitDemoData(window.localStorage, new Date(2026, 11, 8))).toBe(false);
    expect(goalStore.state.goal).toBe('');
    expect(notesStore.state.text).toBe('');
    expect(embedsStore.state.items).toHaveLength(0);
  });
});
