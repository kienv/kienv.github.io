import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import Buddy from '@/components/Buddy.vue';
import Dock from '@/components/Dock.vue';
import { useGoalStore } from '@/stores/goal';
import { useSettingsStore } from '@/stores/settings';
import { useTimerStore } from '@/stores/timer';

function mountBuddy(reducedMotion = false) {
  return mount(Buddy, {
    props: {
      accent: '#ffb26b',
      reducedMotion,
    },
  });
}

describe('Buddy component', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('defaults showBuddy setting to true', () => {
    const settings = useSettingsStore();
    expect(settings.state.showBuddy).toBe(true);
  });

  it('appears 5 seconds after mount, auto-hides after 9 seconds, and can be dismissed', async () => {
    const wrapper = mountBuddy();
    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(true);
    expect(wrapper.find('.bubble').text().length).toBeGreaterThan(0);

    vi.advanceTimersByTime(9000);
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    // Trigger via goal completion, then dismiss manually
    const goalStore = useGoalStore();
    goalStore.toggleGoal();
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(true);

    await wrapper.get('[aria-label="Dismiss buddy"]').trigger('click');
    expect(wrapper.find('.buddy-body').exists()).toBe(false);
  });

  it('plays tricks on click without repeating the immediate previous trick', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const wrapper = mountBuddy();

    vi.advanceTimersByTime(5000);
    await nextTick();
    vi.advanceTimersByTime(30);
    await nextTick();

    const firstTrick = wrapper
      .get('.creature')
      .classes()
      .find((c) => c !== 'creature');
    expect(firstTrick).toBe('cool');
    expect(wrapper.find('.shades').exists()).toBe(true);

    randomSpy.mockReturnValue(0.99);
    await wrapper.get('.creature').trigger('click');
    vi.advanceTimersByTime(30);
    await nextTick();

    const secondTrick = wrapper
      .get('.creature')
      .classes()
      .find((c) => c !== 'creature');
    expect(secondTrick).toBe('love');
    expect(wrapper.find('.sparks').exists()).toBe(true);
  });

  it('celebrates when the daily goal is completed or focus timer finishes', async () => {
    const wrapper = mountBuddy();
    const goalStore = useGoalStore();
    const timerStore = useTimerStore();

    goalStore.toggleGoal();
    await nextTick();

    expect(wrapper.find('.buddy-body.party').exists()).toBe(true);
    expect([
      'Goal done! Amazing work!',
      'You did it! Enjoy this win.',
      'Victory dance! Look at you go!',
      'Goal crushed! My little leaf is glowing.',
    ]).toContain(wrapper.find('.bubble').text());

    await wrapper.get('[aria-label="Dismiss buddy"]').trigger('click');
    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    timerStore.remainingSeconds = 0;
    await nextTick();
    expect(wrapper.find('.buddy-body.party').exists()).toBe(true);
    expect([
      'Focus session complete! Take a break.',
      'Time is up! Stretch those legs and rest your eyes.',
      'Ding ding! Great focus—go grab some water.',
    ]).toContain(wrapper.find('.bubble').text());
  });

  it('can be summoned on demand with a fresh non-repeating message', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const wrapper = mountBuddy();

    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    wrapper.vm.summon();
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(true);
    const firstMsg = wrapper.find('.bubble').text();
    expect(firstMsg.length).toBeGreaterThan(0);

    wrapper.vm.summon();
    await nextTick();
    const secondMsg = wrapper.find('.bubble').text();
    expect(secondMsg.length).toBeGreaterThan(0);
    expect(secondMsg).not.toBe(firstMsg);
  });

  it('emits call-buddy from the Dock call-out button', async () => {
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

    await wrapper.get('[aria-label="Call out buddy"]').trigger('click');
    expect(wrapper.emitted('call-buddy')).toHaveLength(1);
  });

  it('stays quiet during periodic checks while timer is running or tab is hidden', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const timerStore = useTimerStore();
    const wrapper = mountBuddy();

    // Advance past initial greeting and its auto-hide
    vi.advanceTimersByTime(5000 + 9000);
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    // MIN_MINUTES = 8 mins total from mount (480_000ms), 14_000ms already elapsed
    timerStore.running = true;
    vi.advanceTimersByTime(8 * 60_000 - 14_000);
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    // Tab hidden on next interval
    timerStore.running = false;
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    vi.advanceTimersByTime(8 * 60_000);
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(false);

    // Tab visible on next interval
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    vi.advanceTimersByTime(8 * 60_000);
    await nextTick();
    expect(wrapper.find('.buddy-body').exists()).toBe(true);
  });

  it('applies still class when reducedMotion is enabled', () => {
    const wrapper = mountBuddy(true);
    expect(wrapper.get('.buddy').classes()).toContain('still');
  });
});
