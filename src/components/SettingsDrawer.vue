<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="settings-backdrop"
      @click.self="$emit('close')"
    >
      <aside
        ref="drawerRef"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        tabindex="-1"
        class="glass rise2 settings-drawer"
      >
        <div class="drawer-header">
          <h2 class="drawer-title">Settings</h2>
          <button
            ref="closeBtnRef"
            type="button"
            class="press drawer-close"
            aria-label="Close settings"
            @click="$emit('close')"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div class="drawer-body">
          <!-- Profile -->
          <section class="settings-section">
            <h3 class="section-heading">Greeting</h3>
            <label class="field">
              <span>Your name (optional)</span>
              <input
                v-model="settings.state.userName"
                type="text"
                placeholder="Shown in greeting if set"
                class="field-input"
              />
            </label>
          </section>

          <!-- Background & Scene -->
          <section class="settings-section">
            <h3 class="section-heading">Background</h3>
            <label class="field">
              <span>Mode</span>
              <select v-model="settings.state.backgroundMode" class="field-select">
                <option value="scenes">Layered scenes (default)</option>
                <option value="photos">Photos</option>
              </select>
            </label>

            <label v-if="settings.state.backgroundMode === 'scenes'" class="field">
              <span>Scene mood</span>
              <select v-model="settings.state.sceneSelection" class="field-select">
                <option value="auto">Auto (time of day)</option>
                <option value="dawn">Dawn</option>
                <option value="day">Day</option>
                <option value="dusk">Dusk</option>
                <option value="night">Night</option>
              </select>
            </label>

            <template v-if="settings.state.backgroundMode === 'photos'">
              <label class="field">
                <span>Photo source</span>
                <select v-model="settings.state.photoSource" class="field-select">
                  <option value="curated">Curated collection</option>
                  <option value="nasa">NASA Astronomy Picture of the Day</option>
                  <option value="unsplash">Unsplash (your API key)</option>
                </select>
              </label>

              <label v-if="settings.state.photoSource === 'unsplash'" class="field">
                <span>Photo subject query</span>
                <input
                  v-model="settings.state.photoQuery"
                  type="text"
                  placeholder="e.g. calm mountains"
                  class="field-input"
                />
              </label>

              <label v-if="settings.state.photoSource === 'unsplash'" class="field">
                <span>Unsplash Access Key (stored locally)</span>
                <input
                  v-model="settings.state.unsplashApiKey"
                  type="password"
                  placeholder="Paste your Unsplash key"
                  class="field-input"
                />
              </label>

              <label v-if="settings.state.photoSource === 'nasa'" class="field">
                <span>NASA API Key (optional, defaults to DEMO_KEY)</span>
                <input
                  v-model="settings.state.nasaApiKey"
                  type="password"
                  placeholder="DEMO_KEY"
                  class="field-input"
                />
              </label>

              <label class="field">
                <span>Auto-rotate photo (minutes, 0 = off)</span>
                <input
                  v-model.number="settings.state.autoBgMins"
                  type="number"
                  min="0"
                  max="180"
                  class="field-input"
                />
              </label>

              <div class="field-row">
                <button
                  type="button"
                  class="press secondary-btn"
                  @click="$emit('refresh-photos')"
                >
                  Next / refresh photo
                </button>
              </div>

              <label class="toggle-field">
                <input v-model="settings.state.showEffects" type="checkbox" />
                <span>Overlay canvas effect on photos</span>
              </label>

              <label v-if="settings.state.showEffects" class="field">
                <span>Effect style</span>
                <select v-model="settings.state.effectType" class="field-select">
                  <option value="Firefly">Firefly</option>
                  <option value="Particle">Particle</option>
                  <option value="Star">Star</option>
                  <option value="Bar">Bar</option>
                  <option value="Box">Box</option>
                </select>
              </label>

              <label v-if="settings.state.showEffects" class="field">
                <span>Auto-rotate effects (minutes, 0 = off)</span>
                <input
                  v-model.number="settings.state.autoEffectMins"
                  type="number"
                  min="0"
                  max="180"
                  class="field-input"
                />
              </label>
            </template>
          </section>

          <!-- Time, Search & Weather -->
          <section class="settings-section">
            <h3 class="section-heading">Clock, Search & Weather</h3>
            <label class="toggle-field">
              <input v-model="settings.state.use24h" type="checkbox" />
              <span>Use 24-hour clock</span>
            </label>

            <label class="field">
              <span>Search engine</span>
              <select v-model="settings.state.searchEngine" class="field-select">
                <option value="google">Google</option>
                <option value="duckduckgo">DuckDuckGo</option>
                <option value="bing">Bing</option>
                <option value="brave">Brave Search</option>
              </select>
            </label>

            <label class="field">
              <span>Temperature unit</span>
              <select v-model="settings.state.tempUnit" class="field-select">
                <option value="C">Celsius (°C)</option>
                <option value="F">Fahrenheit (°F)</option>
              </select>
            </label>
          </section>

          <!-- Widgets & Timer -->
          <section class="settings-section">
            <h3 class="section-heading">Widgets & Timer</h3>
            <label class="toggle-field">
              <input v-model="settings.state.showFocus" type="checkbox" />
              <span>Show Today’s focus card</span>
            </label>
            <label class="toggle-field">
              <input v-model="settings.state.showQuote" type="checkbox" />
              <span>Show Quote card</span>
            </label>

            <label class="field">
              <span>Auto-rotate quotes (minutes, 0 = off)</span>
              <input
                v-model.number="settings.state.autoQuotesMins"
                type="number"
                min="0"
                max="180"
                class="field-input"
              />
            </label>

            <label class="field">
              <span>Default focus timer length</span>
              <select v-model.number="settings.state.timerDefaultMins" class="field-select">
                <option :value="15">15 minutes</option>
                <option :value="25">25 minutes</option>
                <option :value="50">50 minutes</option>
              </select>
            </label>

            <label class="toggle-field">
              <input v-model="settings.state.timerChime" type="checkbox" />
              <span>Play chime when timer completes</span>
            </label>
          </section>

          <!-- Motion -->
          <section class="settings-section">
            <h3 class="section-heading">Motion</h3>
            <label class="toggle-field">
              <input v-model="settings.state.fireflies" type="checkbox" />
              <span>Show fireflies in scene mode</span>
            </label>
            <label class="toggle-field">
              <input v-model="settings.state.parallax" type="checkbox" />
              <span>Pointer parallax</span>
            </label>
            <label class="field">
              <span>Reduce motion</span>
              <select v-model="settings.state.motionPreference" class="field-select">
                <option value="system">Follow system setting</option>
                <option value="reduce">Always reduce motion</option>
                <option value="allow">Allow motion</option>
              </select>
            </label>
          </section>

          <!-- Data -->
          <section class="settings-section">
            <h3 class="section-heading">Data & Backup</h3>
            <div class="data-actions">
              <button type="button" class="press secondary-btn" @click="exportJson">
                Export JSON
              </button>
              <button type="button" class="press secondary-btn" @click="triggerImport">
                Import JSON
              </button>
              <input
                ref="fileInputRef"
                type="file"
                accept="application/json,.json"
                class="sr-only"
                aria-label="Import backup JSON file"
                @change="handleImportFile"
              />
              <button type="button" class="press danger-btn" @click="resetDefaults">
                Reset settings
              </button>
            </div>
            <p v-if="dataStatus" class="data-status" role="status">{{ dataStatus }}</p>
          </section>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onUnmounted, ref, watch } from 'vue';
import { exportAllData, importAllData } from '@/migrations/legacyStorage';
import { useEmbedsStore } from '@/stores/embeds';
import { useGoalStore } from '@/stores/goal';
import { useNotesStore } from '@/stores/notes';
import { useQuotesStore } from '@/stores/quotes';
import { useSettingsStore } from '@/stores/settings';
import { useWeatherStore } from '@/stores/weather';

const props = defineProps<{
  open: boolean;
  accent: string;
}>();

const emit = defineEmits<{
  close: [];
  'refresh-photos': [];
}>();

const settings = useSettingsStore();
const goal = useGoalStore();
const notes = useNotesStore();
const embeds = useEmbedsStore();
const quotes = useQuotesStore();
const weather = useWeatherStore();

const drawerRef = ref<HTMLElement | null>(null);
const closeBtnRef = ref<HTMLButtonElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const dataStatus = ref('');

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    e.stopPropagation();
    emit('close');
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    dataStatus.value = '';
    if (isOpen) {
      document.addEventListener('keydown', onKeyDown);
      await nextTick();
      closeBtnRef.value?.focus();
    } else {
      document.removeEventListener('keydown', onKeyDown);
    }
  },
);

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown);
});

function exportJson() {
  const bundle = exportAllData();
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `onboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  dataStatus.value = 'Backup exported.';
}

function triggerImport() {
  fileInputRef.value?.click();
}

async function handleImportFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const res = importAllData(text);
    settings.reloadFromStorage();
    goal.reloadFromStorage();
    notes.reloadFromStorage();
    embeds.reloadFromStorage();
    quotes.reloadFromStorage();
    weather.reloadFromStorage();
    dataStatus.value = `Imported ${res.imported.length} sections.`;
  } catch {
    dataStatus.value = 'Invalid backup file.';
  } finally {
    input.value = '';
  }
}

function resetDefaults() {
  settings.resetToDefaults();
  dataStatus.value = 'Settings reset to defaults.';
}
</script>

<style scoped>
.settings-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(6, 8, 24, 0.45);
  display: flex;
  justify-content: flex-end;
  padding: 16px;
}

.settings-drawer {
  width: min(420px, 100%);
  height: 100%;
  border-radius: 24px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: #fff;
  overflow: hidden;
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.drawer-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.drawer-close {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: transparent;
  color: #fff;
  display: grid;
  place-items: center;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 4px;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}

.settings-section:last-child {
  border-bottom: 0;
}

.section-heading {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.85;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
}

.field-input,
.field-select {
  height: 44px;
  border: 0;
  border-radius: 12px;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 15px;
}

.field-select option {
  background: #151230;
  color: #fff;
}

.toggle-field {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font-size: 15px;
  cursor: pointer;
}

.toggle-field input {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
}

.data-actions,
.field-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.secondary-btn,
.danger-btn {
  height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
}

.danger-btn {
  border-color: rgba(255, 145, 145, 0.6);
  color: #ffd6d6;
}

.data-status {
  margin: 0;
  font-size: 13px;
  opacity: 0.9;
}
</style>
