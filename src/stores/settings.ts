import { defineStore } from 'pinia';
import { useLocalStorage } from '@/composables/useLocalStorage';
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
  activePanel: PanelId;
  timerDefaultMins: 15 | 25 | 50;
  timerChime: boolean;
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
    activePanel: null,
    timerDefaultMins: 25,
    timerChime: true,
  };
}

export const useSettingsStore = defineStore('settings', () => {
  const { state, flush } = useLocalStorage<SettingsState>(
    STORAGE_KEYS.settings,
    createDefaultSettings(),
    { debounceMs: 250, version: 2 },
  );

  function setSceneSelection(selection: SceneSelection) {
    state.value.sceneSelection = selection;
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

  function resetToDefaults() {
    state.value = createDefaultSettings();
    flush();
  }

  function reloadFromStorage() {
    const fresh = createDefaultSettings();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
      if (raw) {
        const parsed = JSON.parse(raw) as { data?: Partial<SettingsState> };
        if (parsed?.data) {
          state.value = { ...fresh, ...parsed.data };
          return;
        }
      }
    } catch {
      // Ignore
    }
    state.value = fresh;
  }

  return {
    state,
    flush,
    setSceneSelection,
    togglePanel,
    closePanel,
    toggleClockFormat,
    toggleTempUnit,
    toggleFireflies,
    resetToDefaults,
    reloadFromStorage,
  };
});
