<template>
  <div class="rich-note-wrap">
    <div v-if="editor" role="toolbar" aria-label="Formatting" class="rich-toolbar">
      <button
        type="button"
        class="press rich-btn"
        :aria-pressed="editor.isActive('bold')"
        @click="editor.chain().focus().toggleBold().run()"
      >
        B
      </button>
      <button
        type="button"
        class="press rich-btn"
        :aria-pressed="editor.isActive('italic')"
        @click="editor.chain().focus().toggleItalic().run()"
      >
        I
      </button>
      <button
        type="button"
        class="press rich-btn"
        :aria-pressed="editor.isActive('bulletList')"
        @click="editor.chain().focus().toggleBulletList().run()"
      >
        List
      </button>
    </div>
    <EditorContent v-if="editor" :editor="editor" class="rich-editor-area" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, useEditor } from '@tiptap/vue-3';

const props = defineProps<{
  modelValue: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [html: string];
}>();

const editor = useEditor({
  content: props.modelValue,
  extensions: [StarterKit],
  editorProps: {
    attributes: {
      'aria-label': 'Rich notes',
    },
  },
  onUpdate: ({ editor: instance }) => {
    emit('update:modelValue', instance.getHTML());
  },
});

watch(
  () => props.modelValue,
  (nextVal) => {
    if (!editor.value) return;
    if (editor.value.getHTML() !== nextVal) {
      editor.value.commands.setContent(nextVal || '', false);
    }
  },
);

onBeforeUnmount(() => {
  editor.value?.destroy();
});
</script>

<style scoped>
.rich-note-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rich-toolbar {
  display: flex;
  gap: 6px;
}

.rich-btn {
  min-width: 40px;
  height: 36px;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 10px;
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}

.rich-btn[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.22);
}

.rich-editor-area :deep(.ProseMirror) {
  min-height: 112px;
  max-height: 180px;
  overflow-y: auto;
  border-radius: 14px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 16px;
  line-height: 1.5;
}

.rich-editor-area :deep(.ProseMirror p) {
  margin: 0 0 8px;
}

.rich-editor-area :deep(.ProseMirror p:last-child) {
  margin-bottom: 0;
}
</style>
