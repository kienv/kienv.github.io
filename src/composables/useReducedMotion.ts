import { computed, onMounted, onUnmounted, ref } from 'vue';
import type { MotionPreference } from '@/types/onboard';

const systemPrefersReduced = ref(false);
let mediaQuery: MediaQueryList | null = null;
let listeners = 0;

function onChange(e: MediaQueryListEvent) {
  systemPrefersReduced.value = e.matches;
}

export function useReducedMotion(preference: () => MotionPreference) {
  onMounted(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      if (!mediaQuery) {
        mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      }
      systemPrefersReduced.value = mediaQuery.matches;
      if (listeners === 0) {
        mediaQuery.addEventListener('change', onChange);
      }
      listeners += 1;
    }
  });

  onUnmounted(() => {
    listeners = Math.max(0, listeners - 1);
    if (listeners === 0 && mediaQuery) {
      mediaQuery.removeEventListener('change', onChange);
    }
  });

  const isReducedMotion = computed(() => {
    const pref = preference();
    if (pref === 'reduce') return true;
    if (pref === 'allow') return false;
    return systemPrefersReduced.value;
  });

  return { isReducedMotion, systemPrefersReduced };
}
