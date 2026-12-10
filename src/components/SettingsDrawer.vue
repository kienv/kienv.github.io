<template>
  <Teleport to="body">
    <div v-if="open" class="settings-backdrop" @click.self="$emit('close')">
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
                <button type="button" class="press secondary-btn" @click="$emit('refresh-photos')">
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
            <label class="toggle-field">
              <input v-model="settings.state.showBuddy" type="checkbox" />
              <span>Show focus buddy</span>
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

            <label class="toggle-field">
              <input
                type="checkbox"
                :checked="settings.state.breakReminderEnabled"
                @change="setBreakReminderEnabled"
              />
              <span>Remind me to take a rest</span>
            </label>
            <label v-if="settings.state.breakReminderEnabled" class="field">
              <span>Repeat every (minutes)</span>
              <input
                v-model.number="breakReminderMinutesInput"
                type="number"
                min="1"
                max="1440"
                step="1"
                class="field-select"
                aria-describedby="rest-reminder-interval-help"
                @input="breakReminderIntervalError = ''"
                @change="setBreakReminderMinutes"
              />
              <span id="rest-reminder-interval-help" class="data-status">
                Enter any whole number from 1 to 1440.
              </span>
              <p v-if="breakReminderIntervalError" class="sync-error" role="alert">
                {{ breakReminderIntervalError }}
              </p>
            </label>
            <label v-if="settings.state.breakReminderEnabled" class="field">
              <span>Next rest at</span>
              <input
                v-model="breakReminderNextAtInput"
                type="datetime-local"
                class="field-select"
                @change="setBreakReminderNextAt"
              />
            </label>
            <p class="data-status">
              In-app reminders appear while Onboard is open and when you return to its tab. The
              countdown stays visible on screen. With permission, browser notifications can alert
              you while this tab is in the background. Keep Onboard and the browser open; closing
              them pauses reminders.
            </p>
            <div v-if="settings.state.breakReminderEnabled" class="notification-settings">
              <button
                v-if="notificationPermission === 'default'"
                type="button"
                class="press secondary-btn"
                :disabled="notificationRequesting"
                @click="enableBrowserNotifications"
              >
                {{
                  notificationRequesting ? 'Requesting permission…' : 'Enable browser notifications'
                }}
              </button>
              <label v-else-if="notificationPermission === 'granted'" class="toggle-field">
                <input
                  type="checkbox"
                  :checked="settings.state.breakReminderNotifications"
                  @change="setBrowserNotifications"
                />
                <span>Notify when Onboard is in the background</span>
              </label>
              <p v-if="notificationStatus" class="data-status" role="status">
                {{ notificationStatus }}
              </p>
            </div>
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

          <!-- Account & cross-device sync (shown only when Firebase is configured) -->
          <section v-if="cloudSync.isConfigured" class="settings-section">
            <h3 class="section-heading">Google account & sync</h3>
            <p class="account-copy">
              Sync your settings, focus history, notes, embeds, and favourites across signed-in
              devices. Local data stays on this device when you sign out.
            </p>
            <p v-if="cloudSync.user" class="account-user">
              Signed in as {{ cloudSync.user.displayName || cloudSync.user.email }}
            </p>
            <p class="data-status" role="status">{{ syncStatusText }}</p>
            <div v-if="cloudSync.status === 'needs-choice'" class="sync-choice">
              <p>
                This device and your Google account both have data. Choose which copy to use first;
                choosing cloud data saves a local backup before replacing matching items.
              </p>
              <button
                type="button"
                class="press secondary-btn"
                @click="cloudSync.chooseDeviceData()"
              >
                Use this device's data
              </button>
              <button
                type="button"
                class="press secondary-btn"
                @click="cloudSync.chooseCloudData()"
              >
                Use cloud data
              </button>
            </div>
            <p v-if="cloudSync.errorMessage" class="sync-error" role="alert">
              {{ cloudSync.errorMessage }}
            </p>
            <div class="data-actions">
              <button
                v-if="!cloudSync.user"
                type="button"
                class="press secondary-btn"
                :disabled="cloudSync.status === 'checking'"
                @click="cloudSync.signIn()"
              >
                Continue with Google
              </button>
              <button v-else type="button" class="press secondary-btn" @click="cloudSync.signOut()">
                Sign out
              </button>
            </div>
          </section>

          <!-- Data -->
          <section class="settings-section">
            <h3 class="section-heading">Data & Backup</h3>
            <p v-if="!cloudSync.user" class="data-status">
              Your data is stored in this browser only. Export a backup from Data → Export.
            </p>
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
              <button type="button" class="press danger-btn" @click="resetAllData">
                Reset
              </button>
            </div>
            <p v-if="dataStatus" class="data-status" role="status">{{ dataStatus }}</p>
          </section>

          <!-- About & Help -->
          <section class="settings-section">
            <h3 class="section-heading">About & Help</h3>
            <p class="account-copy">
              Onboard is a calm, local-first start-of-day dashboard and Chrome New Tab extension.
              No analytics or tracking scripts.
            </p>
            <ul class="shortcuts-list">
              <li><kbd>/</kbd> Focus web search</li>
              <li><kbd>F</kbd> Focus today’s goal</li>
              <li><kbd>N</kbd> Open notes</li>
              <li><kbd>?</kbd> Show keyboard shortcuts</li>
            </ul>
            <div class="data-actions">
              <button type="button" class="press secondary-btn" @click="handleReplayIntro">
                Replay intro
              </button>
              <a
                href="https://github.com/kienv/kienv.github.io"
                target="_blank"
                rel="noopener noreferrer"
                class="press secondary-btn link-btn"
              >
                GitHub repo
              </a>
              <a
                href="https://github.com/kienv/kienv.github.io/issues"
                target="_blank"
                rel="noopener noreferrer"
                class="press secondary-btn link-btn"
              >
                Feedback
              </a>
            </div>
          </section>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { exportAllData, importAllData } from '@/migrations/legacyStorage';
import { clearAllGameSaves, notifyGameSavesImported } from '@/services/gameSaves';
import { useEmbedsStore } from '@/stores/embeds';
import { useCloudSyncStore } from '@/stores/cloudSync';
import { useGoalStore } from '@/stores/goal';
import { useNotesStore } from '@/stores/notes';
import { useQuotesStore } from '@/stores/quotes';
import { useSearchStore } from '@/stores/search';
import { useSettingsStore } from '@/stores/settings';
import { useWeatherStore } from '@/stores/weather';

const props = defineProps<{
  open: boolean;
  accent: string;
}>();

const emit = defineEmits<{
  close: [];
  'refresh-photos': [];
  'replay-intro': [];
}>();

const settings = useSettingsStore();
const goal = useGoalStore();
const notes = useNotesStore();
const embeds = useEmbedsStore();
const quotes = useQuotesStore();
const search = useSearchStore();
const weather = useWeatherStore();
const cloudSync = useCloudSyncStore();

const drawerRef = ref<HTMLElement | null>(null);
const closeBtnRef = ref<HTMLButtonElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const dataStatus = ref('');
const breakReminderMinutesInput = ref<number | string>(settings.state.breakReminderMinutes);
const breakReminderIntervalError = ref('');
const breakReminderNextAtInput = ref(formatBreakReminderDate(settings.state.breakReminderNextAt));
const notificationPermission = ref<NotificationPermission | 'unsupported'>('unsupported');
const notificationRequesting = ref(false);
const notificationError = ref('');
const notificationsSupported = computed(
  () => typeof window !== 'undefined' && 'Notification' in window,
);
const notificationStatus = computed(() => {
  if (!notificationsSupported.value) return 'Browser notifications are not supported here.';
  if (notificationError.value) return notificationError.value;
  if (notificationPermission.value === 'denied') {
    return 'Notifications are blocked. Allow them in your browser’s site settings.';
  }
  if (notificationPermission.value === 'granted') {
    return settings.state.breakReminderNotifications
      ? 'Notifications are enabled when the tab is in the background.'
      : 'Permission granted. Turn on background notifications above.';
  }
  return '';
});
const syncStatusText = computed(() => {
  switch (cloudSync.status) {
    case 'unconfigured':
      return 'Cloud sync is not configured.';
    case 'loading':
    case 'checking':
      return 'Checking Google account…';
    case 'signed-out':
      return 'Not signed in. Your data continues to be stored locally.';
    case 'needs-choice':
      return 'Choose which existing copy to use before syncing.';
    case 'syncing':
      return 'Syncing your data…';
    case 'synced':
      return 'Sync is on. Changes are saved across signed-in devices.';
    case 'error':
      return 'Sync could not complete.';
    default:
      return '';
  }
});

function setBreakReminderEnabled(event: Event) {
  settings.setBreakReminderEnabled((event.currentTarget as HTMLInputElement).checked);
}

function formatBreakReminderDate(timestamp: number | null): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function setBreakReminderNextAt(event: Event) {
  const value = (event.currentTarget as HTMLInputElement).value;
  if (!value) return;
  const timestamp = new Date(value).getTime();
  if (Number.isFinite(timestamp)) {
    settings.scheduleBreakReminder(timestamp);
  }
}

function setBreakReminderMinutes(event: Event) {
  const minutes = Number((event.currentTarget as HTMLInputElement).value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    breakReminderIntervalError.value = 'Enter a whole number between 1 and 1440 minutes.';
    return;
  }
  settings.setBreakReminderMinutes(minutes);
}

function updateNotificationPermission() {
  notificationPermission.value = notificationsSupported.value
    ? Notification.permission
    : 'unsupported';
}

async function enableBrowserNotifications() {
  if (!notificationsSupported.value) return;
  notificationRequesting.value = true;
  notificationError.value = '';
  try {
    notificationPermission.value = await Notification.requestPermission();
    if (notificationPermission.value === 'granted') {
      settings.setBreakReminderNotifications(true);
    }
  } catch (error) {
    notificationError.value =
      error instanceof Error ? error.message : 'Unable to request notification permission.';
  } finally {
    notificationRequesting.value = false;
  }
}

function setBrowserNotifications(event: Event) {
  settings.setBreakReminderNotifications(
    (event.currentTarget as HTMLInputElement).checked && notificationPermission.value === 'granted',
  );
}

watch(
  () => settings.state.breakReminderMinutes,
  (minutes) => {
    breakReminderMinutesInput.value = minutes;
    breakReminderIntervalError.value = '';
  },
);

watch(
  () => settings.state.breakReminderNextAt,
  (nextAt) => {
    breakReminderNextAtInput.value = formatBreakReminderDate(nextAt);
  },
);

onMounted(updateNotificationPermission);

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
    search.reloadFromStorage();
    weather.reloadFromStorage();
    notifyGameSavesImported();
    dataStatus.value = `Imported ${res.imported.length} sections.`;
  } catch {
    dataStatus.value = 'Invalid backup file.';
  } finally {
    input.value = '';
  }
}

function resetAllData() {
  settings.resetToDefaults();
  goal.resetToDefaults();
  notes.resetToDefaults();
  embeds.resetToDefaults();
  quotes.resetToDefaults();
  search.resetToDefaults();
  weather.clearLocation();
  clearAllGameSaves();
  dataStatus.value = 'All local data and settings have been reset.';
}

function handleReplayIntro() {
  emit('close');
  emit('replay-intro');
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

.account-copy,
.sync-choice p {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  opacity: 0.9;
}

.account-user {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.sync-choice {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sync-choice p {
  flex-basis: 100%;
}

.sync-error {
  margin: 0;
  color: #ffd6d6;
  font-size: 13px;
}

.secondary-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.link-btn {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

.shortcuts-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 8px;
  font-size: 13px;
  opacity: 0.92;
}

.shortcuts-list li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.shortcuts-list kbd {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.08);
  display: inline-grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: 12px;
}
</style>
