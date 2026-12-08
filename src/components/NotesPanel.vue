<template>
  <div class="rise2 notes-panel">
    <div class="notes-header">
      <label for="onboard-note-input" class="notes-title">Notes</label>
      <div class="notes-meta">
        <span class="notes-status">{{ notesStore.wordCount }} words · saved on this device</span>
        <button
          type="button"
          class="press mode-toggle"
          @click="toggleMode"
        >
          {{ notesStore.state.mode === 'rich' ? 'Switch to plain text' : 'Switch to rich editor' }}
        </button>
      </div>
    </div>

    <RichNoteEditor
      v-if="notesStore.state.mode === 'rich'"
      :model-value="notesStore.state.richHtml"
      @update:model-value="notesStore.setRichHtml($event)"
    />

    <textarea
      v-else
      id="onboard-note-input"
      ref="textareaRef"
      class="notes-textarea"
      placeholder="Jot down quick thoughts…"
      :value="notesStore.state.text"
      @input="notesStore.setText(($event.target as HTMLTextAreaElement).value)"
    />
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, nextTick, ref } from 'vue';
import { useNotesStore } from '@/stores/notes';

const RichNoteEditor = defineAsyncComponent(() => import('./RichNoteEditor.vue'));

const notesStore = useNotesStore();
const textareaRef = ref<HTMLTextAreaElement | null>(null);

function toggleMode() {
  notesStore.setMode(notesStore.state.mode === 'rich' ? 'plain' : 'rich');
}

async function focusInput() {
  await nextTick();
  if (notesStore.state.mode === 'plain') {
    textareaRef.value?.focus();
    return;
  }
  const prose = document.querySelector<HTMLElement>('.rich-editor-area .ProseMirror');
  prose?.focus();
}

defineExpose({ focusInput });
</script>

<style scoped>
.notes-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.notes-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.notes-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.notes-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.notes-status {
  font-size: 13px;
  opacity: 0.85;
}

.mode-toggle {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 22px;
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
}

.notes-textarea {
  width: 100%;
  height: 132px;
  resize: vertical;
  border: 0;
  border-radius: 14px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 16px;
  line-height: 1.5;
}
</style>
