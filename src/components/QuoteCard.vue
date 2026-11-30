<template>
  <figure class="glass lift rise quote-card" style="animation-delay: 0.2s">
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      :fill="accent"
      aria-hidden="true"
      class="quote-mark"
    >
      <path
        d="M4 18v-5.5C4 8.4 6.2 6 9.5 5.5l.5 1.8C8.2 7.9 7.4 9 7.3 10.6H10V18H4zm10 0v-5.5c0-4.1 2.2-6.5 5.5-7l.5 1.8c-1.8.6-2.6 1.7-2.7 3.3H20V18h-6z"
      />
    </svg>

    <blockquote class="quote-fade quote-text" :style="{ animation: quoteAnim }">
      {{ quotesStore.currentQuote.text }}
    </blockquote>

    <figcaption class="quote-footer">
      <span class="quote-fade quote-author" :style="{ animation: quoteAnim }">
        {{ quotesStore.currentQuote.author }}
      </span>

      <div class="quote-actions">
        <button
          type="button"
          class="press quote-action-btn"
          aria-label="Favourite this quote"
          :aria-pressed="quotesStore.isLiked"
          @click="quotesStore.toggleFavorite()"
        >
          <svg
            v-if="quotesStore.isLiked"
            class="pop"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            :fill="accent"
            :stroke="accent"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </svg>
          <svg
            v-else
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
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </svg>
        </button>

        <button
          type="button"
          class="press quote-action-btn"
          aria-label="Next quote"
          @click="quotesStore.nextQuote()"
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
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { useQuotesStore } from '@/stores/quotes';

const props = defineProps<{
  accent: string;
  autoRotateMins: number;
}>();

const quotesStore = useQuotesStore();
let rotateInterval: ReturnType<typeof setInterval> | null = null;

const quoteAnim = computed(() => {
  if (quotesStore.transitionCount === 0) return 'none';
  return `fade${quotesStore.transitionCount % 2} .6s cubic-bezier(.2,.8,.2,1)`;
});

function setupAutoRotate() {
  if (rotateInterval !== null) {
    clearInterval(rotateInterval);
    rotateInterval = null;
  }
  if (props.autoRotateMins > 0) {
    rotateInterval = setInterval(
      () => {
        quotesStore.nextQuote();
      },
      props.autoRotateMins * 60 * 1000,
    );
  }
}

watch(() => props.autoRotateMins, setupAutoRotate);

onMounted(() => {
  quotesStore.init();
  setupAutoRotate();
});

onUnmounted(() => {
  if (rotateInterval !== null) {
    clearInterval(rotateInterval);
    rotateInterval = null;
  }
});
</script>

<style scoped>
.quote-card {
  margin: 0;
  border-radius: 24px;
  padding: 26px 28px 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.quote-text {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 34px;
  line-height: 1.12;
}

.quote-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.quote-author {
  min-width: 0;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.06em;
  overflow-wrap: anywhere;
}

.quote-actions {
  display: flex;
  gap: 6px;
  flex: none;
}

.quote-action-btn {
  width: 44px;
  height: 44px;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: transparent;
  color: #fff;
  display: grid;
  place-items: center;
}

@media (max-width: 640px) {
  .quote-card {
    border-radius: 22px;
    padding: 16px 18px;
    gap: 10px;
  }
  .quote-mark {
    display: none;
  }
  .quote-text {
    font-size: 25px;
  }
  .quote-author {
    font-size: 14px;
  }
}
</style>
