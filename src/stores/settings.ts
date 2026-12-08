import { defineStore } from 'pinia';
import { readStorage, useLocalStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import type {
  BackgroundMode,
  LegacyEffectType,
  MotionPreference,
  PanelId,
  PhotoSource,
  SceneSelection,
  SearchEngine,
  TempUnit,
} from '@/types/onboard';

export interface SettingsState {
  userName: string;
  sceneSelection: SceneSelection;
  backgroundMode: BackgroundMode;
  photoSource: PhotoSource;
  photoQuery: string;
  nasaApiKey: string;
  unsplashApiKey: string;
  autoBgMins: number;
  showEffects: boolean;
  effectType: LegacyEffectType;
  autoEffectMins: number;
  autoQuotesMins: number;
  fireflies: boolean;
  parallax: boolean;
  motionPreference: MotionPreference;
  use24h: boolean;
  tempUnit: TempUnit;
  searchEngine: SearchEngine;
  showFocus: boolean;
  showQuote: boolean;
  showBuddy: boolean;
  activePanel: PanelId;
  timerDefaultMins: 15 | 25 | 50;
  timerChime: boolean;
  breakReminderEnabled: boolean;
  breakReminderMinutes: number;
  breakReminderNotifications: boolean;
  breakReminderNextAt: number | null;
}

type LegacyReminderSettings = SettingsState & { breakReminderHours?: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function createDefaultSettings(): SettingsState {
  return {
    userName: '',
    sceneSelection: 'auto',
    backgroundMode: 'scenes',
    photoSource: 'curated',
    photoQuery: '',
    nasaApiKey: '',
    unsplashApiKey: '',
    autoBgMins: 5,
    showEffects: false,
    effectType: 'Firefly',
    autoEffectMins: 0,
    autoQuotesMins: 6,
    fireflies: true,
    parallax: true,
    motionPreference: 'system',
    use24h: false,
    tempUnit: 'C',
    searchEngine: 'google',
    showFocus: true,
    showQuote: true,
    showBuddy: true,
    activePanel: null,
    timerDefaultMins: 25,
    timerChime: true,
    breakReminderEnabled: false,
    breakReminderMinutes: 60,
    breakReminderNotifications: false,
    breakReminderNextAt: null,
  };
}

function settingsDefaultsForStorage(): SettingsState {
  const defaults = createDefaultSettings();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return defaults;
    const stored = isRecord(parsed.data) ? parsed.data : parsed;
    if (
      !('breakReminderMinutes' in stored) &&
      (stored.breakReminderHours === 1 || stored.breakReminderHours === 2)
    ) {
      defaults.breakReminderMinutes = stored.breakReminderHours * 60;
    }
  } catch {
    return defaults;
  }
  return defaults;
}

function withoutLegacyReminderSettings(settings: SettingsState): SettingsState {
  delete (settings as LegacyReminderSettings).breakReminderHours;
  return settings;
}

export const useSettingsStore = defineStore('settings', () => {
  const { state, flush } = useLocalStorage<SettingsState>(
    STORAGE_KEYS.settings,
    settingsDefaultsForStorage(),
    { debounceMs: 250, version: 2 },
  );
  withoutLegacyReminderSettings(state.value);

  function setSceneSelection(selection: SceneSelection) {
    state.value.sceneSelection = selection;
  }

  function applyShareConfig(config: {
    sceneSelection?: SceneSelection;
    showFocus?: boolean;
    showQuote?: boolean;
    activePanel?: PanelId;
  }) {
    if (config.sceneSelection !== undefined) {
      state.value.sceneSelection = config.sceneSelection;
    }
    if (config.showFocus !== undefined) {
      state.value.showFocus = config.showFocus;
    }
    if (config.showQuote !== undefined) {
      state.value.showQuote = config.showQuote;
    }
    if (config.activePanel !== undefined) {
      state.value.activePanel = config.activePanel;
    }
  }

  function togglePanel(panel: Exclude<PanelId, null>) {
    state.value.activePanel = state.value.activePanel === panel ? null : panel;
  }

  function closePanel() {
    state.value.activePanel = null;
  }

  function toggleClockFormat() {
    state.value.use24h = !state.value.use24h;
  }

  function toggleTempUnit() {
    state.value.tempUnit = state.value.tempUnit === 'C' ? 'F' : 'C';
  }

  function toggleFireflies() {
    state.value.fireflies = !state.value.fireflies;
  }

  function setBreakReminderEnabled(enabled: boolean) {
    state.value.breakReminderEnabled = enabled;
    state.value.breakReminderNextAt = enabled
      ? Date.now() + state.value.breakReminderMinutes * 60 * 1000
      : null;
  }

  function setBreakReminderMinutes(minutes: number) {
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      throw new RangeError('Rest reminder interval must be between 1 and 1440 minutes.');
    }
    state.value.breakReminderMinutes = minutes;
    if (state.value.breakReminderEnabled) {
      state.value.breakReminderNextAt = Date.now() + minutes * 60 * 1000;
    }
  }

  function setBreakReminderNotifications(enabled: boolean) {
    state.value.breakReminderNotifications = enabled;
  }

  function scheduleBreakReminder(nextAt: number) {
    state.value.breakReminderNextAt = nextAt;
  }

  function resetToDefaults() {
    state.value = createDefaultSettings();
    flush();
  }

  function reloadFromStorage() {
    state.value = withoutLegacyReminderSettings(
      readStorage(STORAGE_KEYS.settings, settingsDefaultsForStorage(), 2),
    );
  }

  return {
    state,
    flush,
    setSceneSelection,
    applyShareConfig,
    togglePanel,
    closePanel,
    toggleClockFormat,
    toggleTempUnit,
    toggleFireflies,
    setBreakReminderEnabled,
    setBreakReminderMinutes,
    setBreakReminderNotifications,
    scheduleBreakReminder,
    resetToDefaults,
    reloadFromStorage,
  };
});
