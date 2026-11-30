<template>
  <div class="rise2 embed-panel">
    <div class="embed-header">
      <span class="embed-title">{{ headerTitle }}</span>
      <div class="embed-actions">
        <button type="button" class="press embed-icon-btn" aria-label="Add embed" @click="startNew">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>

        <button
          type="button"
          class="press embed-icon-btn"
          aria-label="Edit embed"
          :disabled="!embedsStore.activeEmbed"
          @click="startEdit"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 20h4L19 9l-4-4L4 16z" />
          </svg>
        </button>

        <button
          type="button"
          class="press embed-icon-btn"
          aria-label="Previous embed"
          :disabled="embedsStore.state.items.length < 2"
          @click="prev"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>

        <button
          type="button"
          class="press embed-icon-btn"
          aria-label="Next embed"
          :disabled="embedsStore.state.items.length < 2"
          @click="next"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="mode === 'view' && embedsStore.state.items.length === 0" class="embed-empty">
      <p class="embed-empty-text">No embeds yet</p>
      <button
        type="button"
        class="embed-primary-btn accent-transition"
        :style="{ background: accent }"
        @click="startNew"
      >
        Add embed
      </button>
    </div>

    <!-- Mounted sandboxed iframe host: unmounts inactive embeds unless keepRunning is true -->
    <div v-show="mode === 'view' && embedsStore.state.items.length > 0" class="embed-view-wrap">
      <div class="embed-stage">
        <iframe
          v-for="item in mountedList"
          v-show="panelOpen && mode === 'view' && embedsStore.activeEmbed?.id === item.id"
          :key="item.id"
          class="embed-iframe"
          :sandbox="
            item.type === 'youtube'
              ? 'allow-scripts allow-same-origin allow-presentation'
              : 'allow-scripts allow-popups allow-presentation'
          "
          :referrerpolicy="
            item.type === 'youtube' ? 'strict-origin-when-cross-origin' : 'no-referrer'
          "
          :src="youtubeSource(item)"
          :srcdoc="item.type === 'youtube' ? undefined : item.html"
          :allow="
            item.type === 'youtube'
              ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
              : undefined
          "
          :allowfullscreen="item.type === 'youtube'"
          :title="`Embed: ${item.name}`"
        />
      </div>
      <span class="embed-sandbox-note">Embeds run in a sandboxed frame.</span>
    </div>

    <!-- Add / Edit form -->
    <form v-if="mode === 'new' || mode === 'edit'" class="embed-form" @submit.prevent="saveForm">
      <label for="embed-name-input" class="form-label">Name</label>
      <input
        id="embed-name-input"
        v-model="formName"
        type="text"
        class="form-input"
        placeholder="e.g. Focus music"
      />
      <p v-if="nameError" class="form-error" role="alert">{{ nameError }}</p>

      <label for="embed-type-input" class="form-label">Embed type</label>
      <select id="embed-type-input" v-model="formType" class="form-select">
        <option value="html">HTML or embed code</option>
        <option value="youtube">YouTube video</option>
      </select>

      <template v-if="formType === 'youtube'">
        <label for="youtube-input" class="form-label">YouTube URL or video ID</label>
        <input
          id="youtube-input"
          v-model="formYoutube"
          type="text"
          class="form-input"
          placeholder="https://youtu.be/... or video ID"
        />
        <p v-if="htmlError" class="form-error" role="alert">{{ htmlError }}</p>
      </template>
      <template v-else>
        <label for="embed-code-input" class="form-label">Content (HTML or embed code)</label>
        <textarea
          id="embed-code-input"
          v-model="formHtml"
          class="form-textarea"
          placeholder="<iframe src='...'></iframe>"
        />
        <p v-if="htmlError" class="form-error" role="alert">{{ htmlError }}</p>
      </template>

      <label class="keep-running-label">
        <input v-model="formKeepRunning" type="checkbox" class="keep-running-checkbox" />
        <span>Keep running when hidden</span>
      </label>

      <div class="form-actions">
        <button
          type="submit"
          class="embed-primary-btn accent-transition"
          :style="{ background: accent }"
        >
          Save
        </button>

        <button
          v-if="mode === 'edit' && embedsStore.activeEmbed && !confirmingDelete"
          type="button"
          class="press embed-secondary-btn"
          @click="confirmingDelete = true"
        >
          Delete
        </button>

        <button
          v-if="mode === 'edit' && confirmingDelete"
          type="button"
          class="press embed-danger-btn"
          @click="confirmDelete"
        >
          Confirm delete
        </button>

        <button type="button" class="press embed-secondary-btn" @click="cancelForm">Cancel</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useEmbedsStore } from '@/stores/embeds';
import { createYoutubeEmbedHtml, parseYoutubeVideoId } from '@/services/youtube';
import type { EmbedItem } from '@/types/onboard';

const props = defineProps<{
  panelOpen: boolean;
  accent: string;
}>();

const embedsStore = useEmbedsStore();

const mode = ref<'view' | 'new' | 'edit'>('view');
const formName = ref('');
const formHtml = ref('');
const formType = ref<'html' | 'youtube'>('html');
const formYoutube = ref('');
const formKeepRunning = ref(false);
const nameError = ref('');
const htmlError = ref('');
const confirmingDelete = ref(false);

const headerTitle = computed(() => {
  if (mode.value === 'new') return 'New embed';
  if (mode.value === 'edit') return `Edit: ${embedsStore.activeEmbed?.name || 'Embed'}`;
  return embedsStore.activeEmbed?.name || 'Embed';
});

const mountedList = computed(() => {
  const isViewing = props.panelOpen && mode.value === 'view';
  return embedsStore.mountedEmbeds(isViewing);
});

function youtubeSource(item: EmbedItem): string | undefined {
  if (item.type !== 'youtube') return undefined;
  const videoId = parseYoutubeVideoId(item.youtubeId || '');
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : 'about:blank';
}

function clearErrors() {
  nameError.value = '';
  htmlError.value = '';
  confirmingDelete.value = false;
}

function startNew() {
  clearErrors();
  formName.value = '';
  formHtml.value = '';
  formType.value = 'html';
  formYoutube.value = '';
  formKeepRunning.value = false;
  mode.value = 'new';
}

function startEdit() {
  const current = embedsStore.activeEmbed;
  if (!current) return;
  clearErrors();
  formName.value = current.name;
  formHtml.value = current.html;
  formType.value = current.type === 'youtube' ? 'youtube' : 'html';
  formYoutube.value = current.youtubeId || '';
  formKeepRunning.value = current.keepRunning;
  mode.value = 'edit';
}

function prev() {
  clearErrors();
  mode.value = 'view';
  embedsStore.prevEmbed();
}

function next() {
  clearErrors();
  mode.value = 'view';
  embedsStore.nextEmbed();
}

function cancelForm() {
  clearErrors();
  mode.value = 'view';
}

function saveForm() {
  nameError.value = '';
  htmlError.value = '';

  const name = formName.value.trim();
  const parsedYoutubeId =
    formType.value === 'youtube' ? parseYoutubeVideoId(formYoutube.value) : null;
  const youtubeId = parsedYoutubeId ?? undefined;
  const html =
    formType.value === 'youtube' && youtubeId
      ? createYoutubeEmbedHtml(youtubeId)
      : formHtml.value.trim();
  if (!name) nameError.value = 'Please enter a name for this embed.';
  if (formType.value === 'youtube' && !youtubeId) {
    htmlError.value = 'Enter a valid YouTube URL or 11-character video ID.';
  } else if (!html) {
    htmlError.value =
      formType.value === 'youtube'
        ? 'Enter a valid YouTube video.'
        : 'Please enter HTML or embed code.';
  }
  if (nameError.value || htmlError.value) return;

  if (mode.value === 'edit' && embedsStore.activeEmbed) {
    embedsStore.updateEmbed(
      embedsStore.activeEmbed.id,
      name,
      html,
      formKeepRunning.value,
      formType.value,
      youtubeId,
    );
  } else {
    embedsStore.addEmbed(name, html, formKeepRunning.value, formType.value, youtubeId);
  }
  clearErrors();
  mode.value = 'view';
}

function confirmDelete() {
  const current = embedsStore.activeEmbed;
  if (!current) return;
  embedsStore.deleteEmbed(current.id);
  clearErrors();
  mode.value = 'view';
}
</script>

<style scoped>
.embed-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.embed-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.embed-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.embed-actions {
  display: flex;
  gap: 2px;
  flex: none;
}

.embed-icon-btn {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: transparent;
  color: #fff;
  display: grid;
  place-items: center;
}

.embed-icon-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.embed-empty {
  min-height: 140px;
  border-radius: 14px;
  padding: 18px;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.embed-empty-text {
  margin: 0;
  font-size: 15px;
  opacity: 0.9;
}

.embed-view-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.embed-stage {
  min-height: 160px;
  border-radius: 14px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
}

.embed-iframe {
  width: 100%;
  min-height: 180px;
  border: 0;
  display: block;
  background: transparent;
}

.embed-sandbox-note {
  font-size: 13px;
  opacity: 0.9;
}

.embed-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-size: 13px;
  font-weight: 500;
}

.form-input {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 12px;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 15px;
}

.form-select {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 12px;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 15px;
}

.form-select option {
  background: #151230;
  color: #fff;
}

.form-textarea {
  width: 100%;
  height: 92px;
  resize: vertical;
  border: 0;
  border-radius: 12px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.45;
}

.form-error {
  margin: 0;
  font-size: 13px;
  color: #ffd1d1;
}

.keep-running-label {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font-size: 14px;
  cursor: pointer;
}

.keep-running-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.embed-primary-btn {
  height: 44px;
  padding: 0 20px;
  border: 0;
  border-radius: 22px;
  color: #14122b;
  font-size: 15px;
  font-weight: 700;
}

.embed-secondary-btn,
.embed-danger-btn {
  height: 44px;
  padding: 0 20px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 15px;
  font-weight: 500;
}

.embed-danger-btn {
  border-color: #ff9e9e;
  color: #ffd6d6;
}
</style>
