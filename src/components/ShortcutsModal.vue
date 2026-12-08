<template>
  <Teleport to="body">
    <div v-if="open" class="shortcuts-backdrop" @click.self="$emit('close')">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        class="glass rise2 shortcuts-dialog"
      >
        <div class="shortcuts-header">
          <h2 id="shortcuts-title" class="shortcuts-title">Keyboard shortcuts &amp; About</h2>
          <button
            ref="closeBtnRef"
            type="button"
            class="press shortcuts-close"
            aria-label="Close help"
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

        <p class="shortcuts-about">
          Onboard is a calm, local-first start-of-day dashboard and Chrome New Tab extension.
        </p>

        <ul class="shortcuts-list">
          <li>
            <kbd>/</kbd>
            <span>Focus web search</span>
          </li>
          <li>
            <kbd>F</kbd>
            <span>Focus today’s goal</span>
          </li>
          <li>
            <kbd>N</kbd>
            <span>Open notes</span>
          </li>
          <li>
            <kbd>?</kbd>
            <span>Toggle this help overlay</span>
          </li>
          <li>
            <kbd>Esc</kbd>
            <span>Close open dialogs</span>
          </li>
        </ul>

        <div class="shortcuts-links">
          <a
            href="https://github.com/kienv/kienv.github.io"
            target="_blank"
            rel="noopener noreferrer"
            class="press shortcuts-link-btn"
          >
            GitHub repo
          </a>
          <a
            href="https://github.com/kienv/kienv.github.io/issues"
            target="_blank"
            rel="noopener noreferrer"
            class="press shortcuts-link-btn"
          >
            Send feedback
          </a>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onUnmounted, ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const closeBtnRef = ref<HTMLButtonElement | null>(null);

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    e.stopPropagation();
    emit('close');
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      document.addEventListener('keydown', onKeyDown);
      await nextTick();
      closeBtnRef.value?.focus();
    } else {
      document.removeEventListener('keydown', onKeyDown);
    }
  },
  { immediate: true },
);

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped>
.shortcuts-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(6, 8, 24, 0.56);
  display: grid;
  place-items: center;
  padding: 16px;
}

.shortcuts-dialog {
  width: min(440px, 100%);
  border-radius: 24px;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #fff;
}

.shortcuts-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.shortcuts-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.shortcuts-close {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: transparent;
  color: #fff;
  display: grid;
  place-items: center;
}

.shortcuts-about {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.88);
}

.shortcuts-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.shortcuts-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
}

.shortcuts-list kbd {
  min-width: 34px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.1);
  display: inline-grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: 13px;
}

.shortcuts-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.shortcuts-link-btn {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  color: #fff;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
}
</style>
