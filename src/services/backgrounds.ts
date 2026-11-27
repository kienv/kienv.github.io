import type { PhotoBackgroundItem } from '@/types/onboard';

export function sizePhotoUrl(
  item: PhotoBackgroundItem,
  viewportWidth: number,
  viewportHeight: number,
  devicePixelRatio = 1,
): string {
  const scale = Math.min(Math.max(devicePixelRatio || 1, 1), 2);
  const w = Math.max(640, Math.round((viewportWidth || 1440) * scale));
  const h = Math.max(480, Math.round((viewportHeight || 900) * scale));

  if (!item.url) return '';
  if (item.url.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(item.url);
      parsed.searchParams.set('w', String(w));
      parsed.searchParams.set('h', String(h));
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('q', '80');
      return parsed.toString();
    } catch {
      const sep = item.url.includes('?') ? '&' : '?';
      return `${item.url}${sep}w=${w}&h=${h}&fit=crop`;
    }
  }
  return item.url;
}

export async function loadCuratedBackgrounds(): Promise<PhotoBackgroundItem[]> {
  const res = await fetch('./data/backgrounds.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw = (await res.json()) as PhotoBackgroundItem[];
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => ({ ...item, source: 'curated' as const }));
}

interface NasaApodEntry {
  date?: string;
  title?: string;
  url?: string;
  hdurl?: string;
  media_type?: string;
  copyright?: string;
  explanation?: string;
}

export async function fetchNasaApod(
  apiKey: string,
  viewportWidth = 1440,
): Promise<PhotoBackgroundItem[]> {
  const key = apiKey.trim() || 'DEMO_KEY';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      `https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(key)}&count=20`,
      { signal: controller.signal },
    );
    if (!res.ok) throw new Error(`NASA APOD HTTP ${res.status}`);
    const list = (await res.json()) as NasaApodEntry[];
    if (!Array.isArray(list)) return [];
    const preferHd = viewportWidth >= 1200;
    return list
      .filter((entry) => entry.media_type === 'image' && (entry.hdurl || entry.url))
      .map((entry, idx) => ({
        id: `nasa-${entry.date || idx}`,
        url: (preferHd ? entry.hdurl || entry.url : entry.url || entry.hdurl) || '',
        description: entry.title || 'NASA Astronomy Picture of the Day',
        link: 'https://apod.nasa.gov/apod/astropix.html',
        author: entry.copyright?.trim() || 'NASA APOD',
        source: 'nasa' as const,
      }));
  } finally {
    clearTimeout(timer);
  }
}

interface UnsplashSearchResponse {
  results?: Array<{
    id: string;
    alt_description?: string | null;
    urls?: { raw?: string; full?: string };
    links?: { html?: string };
    user?: { name?: string; username?: string };
  }>;
}

export async function fetchUnsplashPhotos(
  query: string,
  userAccessKey: string,
  page = 1,
): Promise<PhotoBackgroundItem[]> {
  const key = userAccessKey.trim();
  if (!key) {
    throw new Error('An Unsplash API key in Settings is required for Unsplash search.');
  }
  const q = query.trim() || 'calm landscape';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const params = new URLSearchParams({
      query: q,
      per_page: '24',
      page: String(page),
      orientation: 'landscape',
    });
    const res = await fetch(`https://api.unsplash.com/search/photos?${params.toString()}`, {
      headers: {
        Authorization: `Client-ID ${key}`,
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Unsplash HTTP ${res.status}`);
    const data = (await res.json()) as UnsplashSearchResponse;
    if (!Array.isArray(data.results)) return [];
    return data.results
      .filter((r) => Boolean(r.urls?.raw || r.urls?.full))
      .map((r) => ({
        id: r.id,
        url: r.urls?.raw || r.urls?.full || '',
        description: r.alt_description || 'Unsplash photo',
        link: r.links?.html,
        author: r.user?.name || 'Unknown',
        username: r.user?.username,
        source: 'unsplash' as const,
      }));
  } finally {
    clearTimeout(timer);
  }
}

export function preloadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!url) {
      reject(new Error('Empty image URL'));
      return;
    }
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to preload ${url}`));
    img.src = url;
  });
}
