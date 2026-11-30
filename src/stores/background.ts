import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, writeStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import {
  fetchNasaApod,
  fetchUnsplashPhotos,
  loadCuratedBackgrounds,
  preloadImage,
  sizePhotoUrl,
} from '@/services/backgrounds';
import type { PhotoBackgroundItem, PhotoSource } from '@/types/onboard';

const BG_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface BackgroundCachePayload {
  source: PhotoSource;
  query: string;
  fetchedAt: number;
  items: PhotoBackgroundItem[];
}

export const useBackgroundStore = defineStore('background', () => {
  const items = ref<PhotoBackgroundItem[]>([]);
  const currentIndex = ref(0);
  const loadedUrl = ref('');
  const failed = ref(false);
  const loading = ref(false);

  const currentPhoto = computed<PhotoBackgroundItem | null>(
    () => items.value[currentIndex.value] ?? null,
  );

  function getSizedUrl(item: PhotoBackgroundItem): string {
    if (typeof window === 'undefined') return item.url;
    return sizePhotoUrl(item, window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  }

  async function loadPhotos(options: {
    source: PhotoSource;
    query: string;
    nasaApiKey: string;
    unsplashApiKey: string;
    force?: boolean;
  }) {
    loading.value = true;
    failed.value = false;

    try {
      const cached = readStorage<BackgroundCachePayload | null>(STORAGE_KEYS.bgCache, null, 2);
      if (
        !options.force &&
        cached &&
        cached.source === options.source &&
        cached.query === options.query &&
        Date.now() - cached.fetchedAt < BG_CACHE_TTL_MS &&
        cached.items.length > 0
      ) {
        items.value = cached.items;
        currentIndex.value = Math.floor(Math.random() * cached.items.length);
        await activateCurrentPhoto();
        return;
      }

      let fetched: PhotoBackgroundItem[] = [];
      if (options.source === 'nasa') {
        fetched = await fetchNasaApod(
          options.nasaApiKey,
          typeof window !== 'undefined' ? window.innerWidth : 1440,
        );
      } else if (options.source === 'unsplash') {
        fetched = await fetchUnsplashPhotos(options.query, options.unsplashApiKey);
      } else {
        fetched = await loadCuratedBackgrounds();
      }

      if (fetched.length === 0) {
        throw new Error('No photos available');
      }

      items.value = fetched;
      currentIndex.value = Math.floor(Math.random() * fetched.length);
      writeStorage<BackgroundCachePayload>(
        STORAGE_KEYS.bgCache,
        {
          source: options.source,
          query: options.query,
          fetchedAt: Date.now(),
          items: fetched,
        },
        2,
      );
      await activateCurrentPhoto();
    } catch {
      // Fall back to curated offline list if remote source fails, else mark failed (fall back to Scenes)
      if (options.source !== 'curated') {
        try {
          const curated = await loadCuratedBackgrounds();
          if (curated.length > 0) {
            items.value = curated;
            currentIndex.value = 0;
            await activateCurrentPhoto();
            return;
          }
        } catch {
          // Fall through to Scenes fallback
        }
      }
      failed.value = true;
      loadedUrl.value = '';
    } finally {
      loading.value = false;
    }
  }

  async function activateCurrentPhoto() {
    const item = currentPhoto.value;
    if (!item) {
      failed.value = true;
      return;
    }
    const url = getSizedUrl(item);
    try {
      await preloadImage(url);
      loadedUrl.value = url;
      failed.value = false;
      preloadNextPhoto();
    } catch {
      failed.value = true;
    }
  }

  function preloadNextPhoto() {
    if (items.value.length <= 1) return;
    const nextIdx = (currentIndex.value + 1) % items.value.length;
    const nextItem = items.value[nextIdx];
    if (nextItem) {
      preloadImage(getSizedUrl(nextItem)).catch(() => {
        // Ignore background preload error
      });
    }
  }

  async function nextPhoto() {
    if (items.value.length === 0) return;
    currentIndex.value = (currentIndex.value + 1) % items.value.length;
    await activateCurrentPhoto();
  }

  return {
    items,
    currentIndex,
    currentPhoto,
    loadedUrl,
    failed,
    loading,
    loadPhotos,
    nextPhoto,
  };
});
