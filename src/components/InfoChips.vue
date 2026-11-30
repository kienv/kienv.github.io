<template>
  <div class="rise chips-wrap" style="animation-delay: 0.2s">
    <div class="chips-row">
      <span class="glass chip-date">{{ dateLine }}</span>

      <div class="weather-group">
        <button
          type="button"
          class="glass press lift chip-weather"
          :aria-label="
            weather.hasLocation
              ? `Weather ${weather.chipLabel(unit)}. Switch temperature unit between Celsius and Fahrenheit (currently ${unit})`
              : 'Configure weather city'
          "
          @click="handleWeatherClick"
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
            <template v-if="iconKind === 'clear'">
              <circle cx="12" cy="12" r="4" />
              <path
                d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"
              />
            </template>
            <template v-else-if="iconKind === 'rain' || iconKind === 'storm'">
              <path d="M18 15a4 4 0 0 0-.8-7.9A5.5 5.5 0 0 0 6.5 8.5 3.5 3.5 0 0 0 7 15h11Z" />
              <path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3" />
            </template>
            <template v-else-if="iconKind === 'snow'">
              <path d="M18 15a4 4 0 0 0-.8-7.9A5.5 5.5 0 0 0 6.5 8.5 3.5 3.5 0 0 0 7 15h11Z" />
              <path d="M9 19h.01M13 20h.01M17 19h.01" />
            </template>
            <template v-else>
              <path d="M18 17a4 4 0 0 0-.8-7.9A5.5 5.5 0 0 0 6.5 10.5 3.5 3.5 0 0 0 7 17h11Z" />
            </template>
          </svg>
          <span>{{ weather.chipLabel(unit) }}</span>
        </button>

        <button
          ref="detailsBtnRef"
          type="button"
          class="glass press chip-location-btn"
          aria-label="Weather details and city"
          :aria-expanded="popoverOpen"
          @click="popoverOpen = !popoverOpen"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10Z" />
            <circle cx="12" cy="11" r="2" />
          </svg>
        </button>
      </div>
    </div>

    <div
      v-if="popoverOpen"
      ref="popoverRef"
      role="dialog"
      aria-label="Weather details and location"
      class="glass rise2 weather-popover"
    >
      <div class="popover-head">
        <span class="popover-title">
          {{ weather.settings.location ? weather.settings.location.name : 'Weather location' }}
        </span>
        <button
          type="button"
          class="press popover-close"
          aria-label="Close weather details"
          @click="closePopover"
        >
          <svg
            width="16"
            height="16"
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

      <div v-if="weather.snapshot" class="popover-stats">
        <span v-if="weather.snapshot.highC !== null && weather.snapshot.lowC !== null">
          High {{ formatTemperature(weather.snapshot.highC, unit) }} · Low
          {{ formatTemperature(weather.snapshot.lowC, unit) }}
        </span>
        <span v-if="weather.isStale && weather.updatedTimeLabel()" class="stale-note">
          Cached · updated {{ weather.updatedTimeLabel() }}
        </span>
      </div>

      <form class="city-search-row" @submit.prevent="runCitySearch">
        <input
          v-model="cityQuery"
          type="text"
          aria-label="Search city for weather"
          placeholder="Search city…"
          class="city-input"
        />
        <button
          type="submit"
          class="city-btn"
          :style="{ background: accent, color: '#14122b' }"
          :disabled="searching"
        >
          {{ searching ? '…' : 'Find' }}
        </button>
      </form>

      <div v-if="searchError" class="popover-error">{{ searchError }}</div>

      <ul v-if="results.length" class="city-results">
        <li v-for="loc in results" :key="`${loc.latitude}-${loc.longitude}`">
          <button type="button" class="press city-result-btn" @click="pickLocation(loc)">
            <span>{{ loc.name }}</span>
            <span class="city-sub">{{ [loc.admin1, loc.country].filter(Boolean).join(', ') }}</span>
          </button>
        </li>
      </ul>

      <div class="popover-actions">
        <button type="button" class="press geo-btn" :disabled="locating" @click="useGeolocation">
          {{ locating ? 'Locating…' : 'Use my location' }}
        </button>
        <button
          v-if="weather.hasLocation"
          type="button"
          class="press geo-btn"
          @click="weather.refresh(true)"
        >
          Refresh
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { formatDateChip } from '@/composables/useClock';
import { formatTemperature, mapWmoCode, searchCities } from '@/services/weather';
import { useWeatherStore } from '@/stores/weather';
import type { TempUnit, WeatherLocation } from '@/types/onboard';

const props = defineProps<{
  now: Date;
  unit: TempUnit;
  accent: string;
}>();

const emit = defineEmits<{
  'toggle-unit': [];
}>();

const weather = useWeatherStore();
const popoverOpen = ref(false);
const cityQuery = ref('');
const searching = ref(false);
const locating = ref(false);
const searchError = ref('');
const results = ref<WeatherLocation[]>([]);
const detailsBtnRef = ref<HTMLButtonElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);

const dateLine = computed(() => {
  const isCompact = typeof window !== 'undefined' && window.innerWidth <= 640;
  return formatDateChip(props.now, isCompact);
});

const iconKind = computed(() => {
  if (!weather.snapshot) return 'clear';
  return mapWmoCode(weather.snapshot.weatherCode).icon;
});

function handleWeatherClick() {
  if (!weather.hasLocation) {
    popoverOpen.value = true;
    return;
  }
  emit('toggle-unit');
}

function closePopover() {
  popoverOpen.value = false;
  detailsBtnRef.value?.focus();
}

async function runCitySearch() {
  searchError.value = '';
  const q = cityQuery.value.trim();
  if (q.length < 2) {
    searchError.value = 'Enter at least 2 characters.';
    return;
  }
  searching.value = true;
  try {
    results.value = await searchCities(q);
    if (results.value.length === 0) {
      searchError.value = 'No matching cities found.';
    }
  } catch {
    searchError.value = 'Unable to search cities offline.';
  } finally {
    searching.value = false;
  }
}

async function pickLocation(loc: WeatherLocation) {
  await weather.setLocation(loc);
  results.value = [];
  cityQuery.value = '';
  popoverOpen.value = false;
}

function useGeolocation() {
  searchError.value = '';
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    searchError.value = 'Browser geolocation is not available.';
    return;
  }
  locating.value = true;
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await weather.setLocation({
          name: 'Current location',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        });
        popoverOpen.value = false;
      } finally {
        locating.value = false;
      }
    },
    () => {
      locating.value = false;
      searchError.value = 'Location permission was declined.';
    },
    { timeout: 8000 },
  );
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && popoverOpen.value) {
    e.stopPropagation();
    closePopover();
  }
}

onMounted(() => {
  weather.refresh(false);
  document.addEventListener('keydown', onKeyDown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped>
.chips-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.chips-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.chip-date,
.chip-weather {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 18px;
  border-radius: 22px;
  color: #fff;
  font-size: 16px;
  font-weight: 500;
}

.weather-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.chip-weather span {
  max-width: min(52vw, 360px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chip-location-btn {
  width: 44px;
  height: 44px;
  border-radius: 22px;
  color: #fff;
  display: grid;
  place-items: center;
}

.weather-popover {
  max-width: 340px;
  border-radius: 20px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 15;
}

.popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.popover-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.popover-close {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 18px;
  background: transparent;
  color: #fff;
  display: grid;
  place-items: center;
}

.popover-stats {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
}

.stale-note {
  font-size: 13px;
  opacity: 0.85;
}

.city-search-row {
  display: flex;
  gap: 8px;
}

.city-input {
  flex: 1;
  min-width: 0;
  height: 44px;
  border: 0;
  border-radius: 22px;
  padding: 0 14px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 15px;
}

.city-btn {
  height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: 22px;
  font-size: 14px;
  font-weight: 700;
}

.popover-error {
  font-size: 13px;
  color: #ffd1d1;
}

.city-results {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 160px;
  overflow-y: auto;
}

.city-result-btn {
  width: 100%;
  min-height: 44px;
  padding: 6px 10px;
  border: 0;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  font-size: 14px;
}

.city-sub {
  font-size: 12px;
  opacity: 0.78;
}

.popover-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.geo-btn {
  height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .chips-row {
    gap: 8px;
  }
  .chip-date,
  .chip-weather {
    padding: 0 16px;
    font-size: 15px;
  }
}
</style>
