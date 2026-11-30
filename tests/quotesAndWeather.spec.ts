import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import QuoteCard from '@/components/QuoteCard.vue';
import { resolveMoodFromTime } from '@/composables/useMood';
import { sizePhotoUrl } from '@/services/backgrounds';
import { clearQuoteCache, loadQuoteChunk, loadQuoteIndex } from '@/services/quotes';
import { formatTemperature, mapWmoCode } from '@/services/weather';
import { useQuotesStore } from '@/stores/quotes';
import { useWeatherStore } from '@/stores/weather';

describe('mood, quotes, weather, and backgrounds helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearQuoteCache();
    setActivePinia(createPinia());
  });

  it('resolves mood from local time accurately', () => {
    expect(resolveMoodFromTime(new Date(2026, 0, 1, 6, 30))).toBe('dawn');
    expect(resolveMoodFromTime(new Date(2026, 0, 1, 12, 0))).toBe('day');
    expect(resolveMoodFromTime(new Date(2026, 0, 1, 17, 45))).toBe('dusk');
    expect(resolveMoodFromTime(new Date(2026, 0, 1, 22, 15))).toBe('night');
    expect(resolveMoodFromTime(new Date(2026, 0, 1, 3, 0))).toBe('night');
  });

  it('renders quotes as plain text and persists favorites', async () => {
    const store = useQuotesStore();
    store.currentQuote = {
      text: 'Stay curious <script>alert(1)</script>',
      author: 'Ada <b>Lovelace</b>',
    };

    const wrapper = mount(QuoteCard, {
      props: { accent: '#ffb26b', autoRotateMins: 0 },
    });

    expect(wrapper.find('blockquote').text()).toBe('Stay curious <script>alert(1)</script>');
    expect(wrapper.find('blockquote script').exists()).toBe(false);
    expect(wrapper.find('.quote-author').text()).toBe('Ada <b>Lovelace</b>');

    const favBtn = wrapper.find('button[aria-label="Favourite this quote"]');
    expect(favBtn.attributes('aria-pressed')).toBe('false');
    await favBtn.trigger('click');
    expect(favBtn.attributes('aria-pressed')).toBe('true');
    expect(store.favoriteList).toHaveLength(1);
  });

  it('lazy-loads and caches quote chunks', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('index.json')) {
        return new Response(JSON.stringify({ chunks: ['chunk-0.json'], total: 1 }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify([{ text: 'Hello', author: 'World' }]), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const idx = await loadQuoteIndex();
    expect(idx.chunks).toEqual(['chunk-0.json']);
    const first = await loadQuoteChunk('chunk-0.json');
    const second = await loadQuoteChunk('chunk-0.json');
    expect(first).toHaveLength(1);
    expect(second).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2); // index + 1 chunk fetch (cached second time)
    vi.unstubAllGlobals();
  });

  it('formats weather temperatures, WMO codes, and Unsplash viewport sizing', () => {
    expect(formatTemperature(20, 'C')).toBe('20°C');
    expect(formatTemperature(20, 'F')).toBe('68°F');
    expect(mapWmoCode(0).label).toBe('Clear');
    expect(mapWmoCode(95).icon).toBe('storm');

    const sized = sizePhotoUrl(
      { id: '1', url: 'https://images.unsplash.com/photo-1?auto=format' },
      1280,
      720,
      1.5,
    );
    expect(sized).toContain('w=1920');
    expect(sized).toContain('h=1080');
  });

  it('includes the selected city in the loaded weather chip label', () => {
    const weather = useWeatherStore();
    weather.settings.location = { name: 'Wellington', latitude: -41.3, longitude: 174.8 };
    weather.snapshot = {
      temperatureC: 19,
      highC: 22,
      lowC: 14,
      weatherCode: 0,
      condition: 'Clear',
      fetchedAt: Date.now(),
      locationName: 'Wellington',
    };

    expect(weather.chipLabel('C')).toBe('19°C Clear · Wellington');
  });
});
