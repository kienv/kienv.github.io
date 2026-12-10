import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import BreathePanel from '@/components/BreathePanel.vue';
import Buddy from '@/components/Buddy.vue';
import Dock from '@/components/Dock.vue';
import FocusCard from '@/components/FocusCard.vue';
import Hero from '@/components/Hero.vue';
import NotesPanel from '@/components/NotesPanel.vue';
import OnboardingTour from '@/components/OnboardingTour.vue';
import SceneBackdrop from '@/components/scene/SceneBackdrop.vue';
import SettingsDrawer from '@/components/SettingsDrawer.vue';
import TimerPanel from '@/components/TimerPanel.vue';
import { MOOD_PALETTES } from '@/composables/useMood';
import { seedFirstVisitDemoData } from '@/services/onboarding';
import { useGoalStore } from '@/stores/goal';
import { useNotesStore } from '@/stores/notes';
import { useSettingsStore } from '@/stores/settings';
import { useTimerStore } from '@/stores/timer';
import { useWeatherStore } from '@/stores/weather';

describe('UI fixes, widgets, onboarding, and carry-over', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders tagline under the clock and Set your city prompt when weather unset', () => {
    const weather = useWeatherStore();
    expect(weather.chipLabel('C')).toBe('Set your city');

    const wrapper = mount(Hero, {
      props: {
        greeting: 'Good morning',
        now: new Date(2026, 11, 8, 10, 8),
        use24h: false,
        tempUnit: 'C',
        accent: '#ffb26b',
      },
    });
    expect(wrapper.find('.tagline').text()).toContain('Your calm start to the day');
  });

  it('steps through the 3-step onboarding tour and supports Skip', async () => {
    const wrapper = mount(OnboardingTour, {
      props: { open: true, accent: '#ffb26b' },
      global: { stubs: { Teleport: true } },
    });

    expect(wrapper.text()).toContain('Step 1 of 3');
    expect(wrapper.text()).toContain("Today's focus");

    await wrapper.get('.tour-primary').trigger('click');
    expect(wrapper.text()).toContain('Step 2 of 3');
    expect(wrapper.text()).toContain('Notes & widgets');

    await wrapper.get('.tour-primary').trigger('click');
    expect(wrapper.text()).toContain('Step 3 of 3');
    expect(wrapper.text()).toContain('Scenes & settings');

    await wrapper.get('.tour-primary').trigger('click');
    expect(wrapper.emitted('complete')).toHaveLength(1);

    await wrapper.get('.tour-skip').trigger('click');
    expect(wrapper.emitted('skip')).toHaveLength(1);
  });

  it('shows action-oriented labels on Notes mode toggle', async () => {
    const notesStore = useNotesStore();
    const wrapper = mount(NotesPanel);

    const toggle = wrapper.get('.mode-toggle');
    expect(toggle.text()).toBe('Switch to rich editor');

    await toggle.trigger('click');
    expect(notesStore.state.mode).toBe('rich');
    expect(toggle.text()).toBe('Switch to plain text');
  });

  it('hides fireflies during the Day scene', () => {
    const dayWrapper = mount(SceneBackdrop, {
      props: {
        activeMoodId: 'day',
        palette: MOOD_PALETTES.day,
        px: 0,
        py: 0,
        fireflies: true,
        parallaxEnabled: false,
        reducedMotion: false,
        showPhotoMode: false,
        photoUrl: '',
        showEffects: false,
        effectType: 'Firefly',
      },
    });
    expect(dayWrapper.find('.fireflies-layer').exists()).toBe(false);

    const nightWrapper = mount(SceneBackdrop, {
      props: {
        activeMoodId: 'night',
        palette: MOOD_PALETTES.night,
        px: 0,
        py: 0,
        fireflies: true,
        parallaxEnabled: false,
        reducedMotion: false,
        showPhotoMode: false,
        photoUrl: '',
        showEffects: false,
        effectType: 'Firefly',
      },
    });
    expect(nightWrapper.find('.fireflies-layer').exists()).toBe(true);
  });

  it('supports Start/Pause/Reset in BreathePanel', async () => {
    vi.useFakeTimers();
    const wrapper = mount(BreathePanel, {
      props: {
        now: new Date(2026, 11, 8, 10, 0, 0),
        accent: '#ffb26b',
        reducedMotion: false,
      },
    });

    expect(wrapper.find('.breathe-cue').text()).toBe('Press Start');
    await wrapper.get('.breathe-btn').trigger('click');
    expect(wrapper.find('.breathe-cue').text()).toBe('Breathe in');
    expect(wrapper.get('.breathe-btn').text()).toBe('Pause');

    vi.advanceTimersByTime(4000);
    await nextTick();
    expect(wrapper.find('.breathe-cue').text()).toBe('Breathe out');

    await wrapper.get('.breathe-btn').trigger('click');
    expect(wrapper.find('.breathe-cue').text()).toBe('Paused');
    await wrapper.get('.breathe-reset-btn').trigger('click');
    expect(wrapper.find('.breathe-cue').text()).toBe('Press Start');
  });

  it('accepts custom durations in TimerPanel alongside presets', async () => {
    const timerStore = useTimerStore();
    const wrapper = mount(TimerPanel, {
      props: { accent: '#ffb26b' },
    });

    await wrapper.get('#custom-timer-minutes').setValue('40');
    await wrapper.get('.custom-timer-form').trigger('submit');
    expect(timerStore.totalSeconds).toBe(2400);
    expect(wrapper.find('.timer-readout').text()).toBe('40:00');

    await wrapper.get('#custom-timer-minutes').setValue('999');
    await wrapper.get('.custom-timer-form').trigger('submit');
    expect(wrapper.find('.timer-error').text()).toContain('1 to 180');
  });

  it('shows and updates rest settings inside TimerPanel', async () => {
    const settings = useSettingsStore();
    settings.setBreakReminderEnabled(true);
    const wrapper = mount(TimerPanel, {
      props: { accent: '#ffb26b' },
    });

    expect(wrapper.find('.rest-section').text()).toContain('Next rest');
    await wrapper.get('.rest-input-group input').setValue('30');
    await wrapper.get('.rest-input-group input').trigger('change');
    expect(settings.state.breakReminderMinutes).toBe(30);

    const nextAt = Date.now() + 30 * 60 * 1000;
    settings.scheduleBreakReminder(nextAt);
    expect(settings.state.breakReminderNextAt).toBe(nextAt);
  });

  it('removes duplicate Scene dock button and exposes Share button', async () => {
    const wrapper = mount(Dock, {
      props: {
        showFocus: true,
        showQuote: true,
        activePanel: null,
        timerRunning: false,
        timerText: '25:00',
        fireflies: true,
      },
    });

    const labels = wrapper.findAll('.dock-btn span').map((s) => s.text());
    expect(labels).not.toContain('Scene');
    expect(labels).toContain('Share');

    await wrapper.get('[aria-label="Copy shareable link"]').trigger('click');
    expect(wrapper.emitted('share')).toHaveLength(1);
  });

  it('updates Buddy bubble with a trick line when Play a trick is clicked', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Buddy, {
      props: { accent: '#ffb26b', reducedMotion: false },
    });

    vi.advanceTimersByTime(5000);
    await nextTick();

    await wrapper.get('[aria-label="Play a trick"]').trigger('click');
    await nextTick();

    const bubble = wrapper.find('.bubble').text();
    expect([
      'Wheee! 360° focus spin!',
      'Ta-da! Clean backflip!',
      '*squish* Bouncing right back!',
      'Happy leaf wiggle dance!',
      'Sending good energy your way!',
      'Too cool for distractions.',
    ]).toContain(bubble);
  });

  it('hides unconfigured Google sign-in button, shows local data notice, and resets seeded data', async () => {
    seedFirstVisitDemoData(window.localStorage, new Date(2026, 11, 8));
    const goalStore = useGoalStore();
    expect(goalStore.state.goal).toBe('Finish the quarterly report');

    const wrapper = mount(SettingsDrawer, {
      props: { open: true, accent: '#ffb26b' },
      global: { stubs: { Teleport: true } },
    });

    expect(wrapper.text()).not.toContain('Continue with Google');
    expect(wrapper.text()).toContain('Your data is stored in this browser only.');
    expect(wrapper.text()).toContain('GitHub repo');
    expect(wrapper.text()).toContain('Feedback');

    await wrapper.get('.danger-btn').trigger('click');
    expect(goalStore.state.goal).toBe('');
    expect(goalStore.state.steps).toHaveLength(0);
  });

  it('offers carry-over when yesterday focus was incomplete', async () => {
    const goalStore = useGoalStore();
    goalStore.state.goal = 'Review pull requests';
    goalStore.state.goalDone = false;
    goalStore.state.goalDate = '2020-01-01';

    const wrapper = mount(FocusCard, {
      props: { accent: '#ffb26b', reducedMotion: false },
    });

    expect(wrapper.find('.carryover-banner').exists()).toBe(true);
    await wrapper.get('.carryover-primary').trigger('click');
    expect(wrapper.find('.carryover-banner').exists()).toBe(false);
    expect(goalStore.state.goal).toBe('Review pull requests');
  });
});
