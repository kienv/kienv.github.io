import type { QuoteItem } from '@/types/onboard';

export const FALLBACK_QUOTES: QuoteItem[] = [
  {
    text: "Leaders don't force people to follow, they invite them on a journey.",
    author: 'Charles S. Lauer',
    genre: 'leadership',
  },
  {
    text: "Age is an issue of mind over matter. If you don't mind, it doesn't matter.",
    author: 'Mark Twain',
    genre: 'age',
  },
  {
    text: 'Anyone who keeps learning stays young. The greatest thing in life is to keep your mind young.',
    author: 'Henry Ford',
    genre: 'learning',
  },
];

interface QuoteIndex {
  chunks: string[];
  total: number;
}

const chunkCache = new Map<string, QuoteItem[]>();
let cachedIndex: QuoteIndex | null = null;

export async function loadQuoteIndex(): Promise<QuoteIndex> {
  if (cachedIndex) return cachedIndex;
  try {
    const res = await fetch('./data/quotes/index.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = (await res.json()) as QuoteIndex;
    if (Array.isArray(parsed.chunks) && parsed.chunks.length > 0) {
      cachedIndex = parsed;
      return parsed;
    }
  } catch {
    // Fall back gracefully
  }
  return { chunks: [], total: FALLBACK_QUOTES.length };
}

export async function loadQuoteChunk(chunkFile: string): Promise<QuoteItem[]> {
  const existing = chunkCache.get(chunkFile);
  if (existing) return existing;
  try {
    const res = await fetch(`./data/quotes/${chunkFile}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as QuoteItem[];
    if (Array.isArray(data) && data.length > 0) {
      chunkCache.set(chunkFile, data);
      return data;
    }
  } catch {
    // Fall back gracefully
  }
  return FALLBACK_QUOTES;
}

export function clearQuoteCache(): void {
  chunkCache.clear();
  cachedIndex = null;
}
