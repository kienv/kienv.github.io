import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, useLocalStorage, writeStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { fetchWeather, formatTemperature } from '@/services/weather';
import type { TempUnit, WeatherLocation, WeatherSnapshot } from '@/types/onboard';

const WEATHER_TTL_MS = 15 * 60 * 1000;

export interface WeatherSettingsState {
  location: WeatherLocation | null;
}

export const useWeatherStore = defineStore('weather', () => {
  const { state: settings } = useLocalStorage<WeatherSettingsState>(
    STORAGE_KEYS.weather,
    { location: null },
    { debounceMs: 250, version: 2 },
  );

  const snapshot = ref<WeatherSnapshot | null>(
    readStorage<WeatherSnapshot | null>(STORAGE_KEYS.weatherCache, null, 2),
  );
  const loading = ref(false);
  const error = ref<string | null>(null);
  const isStale = ref(false);

  const hasLocation = computed(() => Boolean(settings.value.location));

  function chipLabel(unit: TempUnit): string {
    const location = settings.value.location;
    if (!location) {
      return 'Set weather city';
    }
    if (!snapshot.value) {
      return loading.value ? `${location.name} · Loading weather…` : `${location.name} · --`;
    }
    return `${formatTemperature(snapshot.value.temperatureC, unit)} ${snapshot.value.condition} · ${location.name}`;
  }

  function updatedTimeLabel(): string | null {
    if (!snapshot.value) return null;
    const d = new Date(snapshot.value.fetchedAt);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  async function refresh(force = false) {
    const loc = settings.value.location;
    if (!loc) return;

    if (
      !force &&
      snapshot.value &&
      snapshot.value.locationName === loc.name &&
      Date.now() - snapshot.value.fetchedAt < WEATHER_TTL_MS
    ) {
      isStale.value = false;
      error.value = null;
      return;
    }

    loading.value = true;
    error.value = null;
    try {
      const fresh = await fetchWeather(loc);
      snapshot.value = fresh;
      isStale.value = false;
      writeStorage(STORAGE_KEYS.weatherCache, fresh, 2);
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unable to update weather';
      if (snapshot.value) {
        isStale.value = true;
      }
    } finally {
      loading.value = false;
    }
  }

  async function setLocation(location: WeatherLocation) {
    settings.value.location = location;
    await refresh(true);
  }

  function clearLocation() {
    settings.value.location = null;
    snapshot.value = null;
    isStale.value = false;
    error.value = null;
    try {
      window.localStorage.removeItem(STORAGE_KEYS.weatherCache);
    } catch {
      // Ignore
    }
  }

  function reloadFromStorage() {
    settings.value = readStorage(STORAGE_KEYS.weather, { location: null }, 2);
  }

  return {
    settings,
    snapshot,
    loading,
    error,
    isStale,
    hasLocation,
    chipLabel,
    updatedTimeLabel,
    refresh,
    setLocation,
    clearLocation,
    reloadFromStorage,
  };
});
