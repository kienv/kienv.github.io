import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { useSettingsStore } from '@/stores/settings';

describe('rest reminder settings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
    vi.spyOn(Date, 'now').mockReturnValue(1_000);
  });

  it('preserves existing settings and fills in the new reminder defaults', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        version: 2,
        data: { userName: 'Alex', backgroundMode: 'photos' },
      }),
    );

    const settings = useSettingsStore();
    expect(settings.state.userName).toBe('Alex');
    expect(settings.state.backgroundMode).toBe('photos');
    expect(settings.state.breakReminderEnabled).toBe(false);
    expect(settings.state.breakReminderNextAt).toBeNull();
  });

  it('converts an existing hourly reminder preference to minutes', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        version: 2,
        data: {
          breakReminderEnabled: true,
          breakReminderHours: 2,
          breakReminderNextAt: 900_000,
        },
      }),
    );

    const settings = useSettingsStore();
    expect(settings.state.breakReminderMinutes).toBe(120);
    expect(settings.state.breakReminderNextAt).toBe(900_000);
    expect('breakReminderHours' in settings.state).toBe(false);
  });

  it('schedules and reschedules reminders using the selected interval', () => {
    const settings = useSettingsStore();
    settings.setBreakReminderEnabled(true);
    expect(settings.state.breakReminderNextAt).toBe(3_601_000);

    settings.setBreakReminderMinutes(90);
    expect(settings.state.breakReminderNextAt).toBe(5_401_000);
    expect(() => settings.setBreakReminderMinutes(0)).toThrow(
      'Rest reminder interval must be between 1 and 1440 minutes.',
    );

    settings.setBreakReminderEnabled(false);
    expect(settings.state.breakReminderNextAt).toBeNull();
  });

  it('can reschedule the next rest time directly', () => {
    const settings = useSettingsStore();
    settings.setBreakReminderEnabled(true);
    settings.scheduleBreakReminder(9_000_000);
    expect(settings.state.breakReminderNextAt).toBe(9_000_000);
  });
});
