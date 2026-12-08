import DOMPurify from 'dompurify';
import type { CompletedGoalEntry, EmbedItem } from '@/types/onboard';

export const STORAGE_KEYS = {
  migrated: 'onboard:v2:migrated',
  onboarded: 'onboard:v2:onboarded',
  demoSeeded: 'onboard:v2:demo-seeded',
  settings: 'onboard:v2:settings',
  goal: 'onboard:v2:goal',
  notes: 'onboard:v2:notes',
  embeds: 'onboard:v2:embeds',
  quotes: 'onboard:v2:quotes',
  weather: 'onboard:v2:weather',
  search: 'onboard:v2:search',
  weatherCache: 'onboard:v2:weather-cache',
  bgCache: 'onboard:v2:bg-cache',
  match3: 'onboard:v2:games:match3',
} as const;

export const LEGACY_KEYS = [
  'appData',
  'goalData',
  'gsearchData',
  'cembedData',
  'noteData',
] as const;

export function padIsoDate(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const match = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return raw;
  const [, year, month, day] = match;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function getPurifier(): typeof DOMPurify | null {
  if (typeof DOMPurify?.sanitize === 'function') {
    return DOMPurify;
  }
  if (typeof window !== 'undefined' && typeof DOMPurify === 'function') {
    const instance = (DOMPurify as unknown as (win: Window) => typeof DOMPurify)(window);
    if (typeof instance?.sanitize === 'function') {
      return instance;
    }
  }
  return null;
}

export function stripHtmlToPlainText(html: string): string {
  if (!html) return '';
  const purifier = getPurifier();
  const clean = purifier
    ? purifier.sanitize(html, { ALLOWED_TAGS: ['br', 'p', 'div', 'li'], ALLOWED_ATTR: [] })
    : html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const normalized = clean
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return normalized.replace(/\n{3,}/g, '\n\n').trim();
}

export function sanitizeRichHtml(html: string): string {
  if (!html) return '';
  const purifier = getPurifier();
  if (!purifier) return '';
  return purifier.sanitize(html, {
    USE_PROFILES: { html: true },
  });
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-${Date.now().toString(36)}-${index}`;
}

export interface MigrationSummary {
  ran: boolean;
  migratedKeys: string[];
}

export function migrateLegacyData(storage: Storage = window.localStorage): MigrationSummary {
  const already = storage.getItem(STORAGE_KEYS.migrated);
  if (already) {
    return { ran: false, migratedKeys: [] };
  }

  const migratedKeys: string[] = [];

  // 1. appData -> settings (strip large image arrays!)
  const rawApp = storage.getItem('appData');
  if (rawApp && !storage.getItem(STORAGE_KEYS.settings)) {
    try {
      const app = JSON.parse(rawApp) as Record<string, unknown>;
      const settingsPayload = {
        version: 2,
        data: {
          photoQuery: typeof app.query === 'string' ? app.query : '',
          autoBgMins: typeof app.autoBg === 'number' ? app.autoBg : 0,
          autoEffectMins: typeof app.autoEffect === 'number' ? app.autoEffect : 0,
          autoQuotesMins: typeof app.autoQuotes === 'number' ? app.autoQuotes : 6,
          showFocus: typeof app.showGoal === 'boolean' ? app.showGoal : true,
          showQuote: typeof app.showQuotes === 'boolean' ? app.showQuotes : true,
          showEffects: typeof app.showEffect === 'boolean' ? app.showEffect : false,
        },
      };
      storage.setItem(STORAGE_KEYS.settings, JSON.stringify(settingsPayload));
      migratedKeys.push('appData');
    } catch {
      // Ignore malformed legacy entry
    }
  }

  // 2. goalData -> goal
  const rawGoal = storage.getItem('goalData');
  if (rawGoal && !storage.getItem(STORAGE_KEYS.goal)) {
    try {
      const oldGoal = JSON.parse(rawGoal) as {
        currentGoal?: string;
        isDone?: boolean;
        completedGoal?: Array<{ goal?: string; date?: string }>;
      };
      const history: CompletedGoalEntry[] = Array.isArray(oldGoal.completedGoal)
        ? oldGoal.completedGoal
            .filter((g) => g && typeof g.goal === 'string' && typeof g.date === 'string')
            .map((g, i) => ({
              id: makeId('legacy-goal', i),
              goal: g.goal || '',
              date: padIsoDate(g.date || ''),
            }))
        : [];
      const goalPayload = {
        version: 2,
        data: {
          goal: typeof oldGoal.currentGoal === 'string' ? oldGoal.currentGoal : '',
          goalDone: Boolean(oldGoal.isDone),
          currentCompletionId: null,
          steps: [],
          history,
        },
      };
      storage.setItem(STORAGE_KEYS.goal, JSON.stringify(goalPayload));
      migratedKeys.push('goalData');
    } catch {
      // Ignore malformed legacy entry
    }
  }

  // 3. noteData -> notes
  const rawNote = storage.getItem('noteData');
  if (rawNote && !storage.getItem(STORAGE_KEYS.notes)) {
    try {
      const oldNote = JSON.parse(rawNote) as { note?: string };
      const rawHtml = typeof oldNote.note === 'string' ? oldNote.note : '';
      const sanitizedHtml = sanitizeRichHtml(rawHtml);
      const plainText = stripHtmlToPlainText(sanitizedHtml);
      const notesPayload = {
        version: 2,
        data: {
          text: plainText,
          richHtml: sanitizedHtml,
          mode: 'plain',
        },
      };
      storage.setItem(STORAGE_KEYS.notes, JSON.stringify(notesPayload));
      migratedKeys.push('noteData');
    } catch {
      // Ignore malformed legacy entry
    }
  }

  // 4. gsearchData -> search query
  const rawSearch = storage.getItem('gsearchData');
  if (rawSearch && !storage.getItem(STORAGE_KEYS.search)) {
    try {
      const oldSearch = JSON.parse(rawSearch) as { gsearch?: unknown };
      storage.setItem(
        STORAGE_KEYS.search,
        JSON.stringify({
          version: 2,
          data: { query: typeof oldSearch.gsearch === 'string' ? oldSearch.gsearch : '' },
        }),
      );
      migratedKeys.push('gsearchData');
    } catch {
      // Ignore malformed legacy entry
    }
  }

  // 5. cembedData -> embeds
  const rawEmbed = storage.getItem('cembedData');
  if (rawEmbed && !storage.getItem(STORAGE_KEYS.embeds)) {
    try {
      const oldEmbed = JSON.parse(rawEmbed) as {
        cembed?: Array<{ name?: string; data?: string; html?: string; keepRunning?: boolean }>;
        cembedIndex?: number;
      };
      const items: EmbedItem[] = Array.isArray(oldEmbed.cembed)
        ? oldEmbed.cembed.map((item, i) => ({
            id: makeId('legacy-embed', i),
            name: typeof item.name === 'string' ? item.name : `Embed ${i + 1}`,
            html:
              typeof item.html === 'string'
                ? item.html
                : typeof item.data === 'string'
                  ? item.data
                  : '',
            keepRunning: Boolean(item.keepRunning),
          }))
        : [];
      const activeIndex =
        typeof oldEmbed.cembedIndex === 'number' && oldEmbed.cembedIndex >= 0
          ? Math.min(oldEmbed.cembedIndex, Math.max(0, items.length - 1))
          : 0;
      const embedsPayload = {
        version: 2,
        data: {
          items,
          activeIndex,
        },
      };
      storage.setItem(STORAGE_KEYS.embeds, JSON.stringify(embedsPayload));
      migratedKeys.push('cembedData');
    } catch {
      // Ignore malformed legacy entry
    }
  }

  // Keep all legacy keys intact (do not delete user data silently)
  storage.setItem(STORAGE_KEYS.migrated, JSON.stringify({ version: 2, migratedAt: Date.now() }));
  return { ran: true, migratedKeys };
}

export interface OnboardExportBundle {
  app: 'onboard';
  version: 2;
  exportedAt: string;
  keys: Record<string, unknown>;
}

const EXPORTABLE_KEYS = [
  STORAGE_KEYS.settings,
  STORAGE_KEYS.goal,
  STORAGE_KEYS.notes,
  STORAGE_KEYS.embeds,
  STORAGE_KEYS.quotes,
  STORAGE_KEYS.weather,
  STORAGE_KEYS.search,
  STORAGE_KEYS.match3,
];

export function exportAllData(storage: Storage = window.localStorage): OnboardExportBundle {
  const keys: Record<string, unknown> = {};
  for (const key of EXPORTABLE_KEYS) {
    const raw = storage.getItem(key);
    if (raw) {
      try {
        keys[key] = JSON.parse(raw);
      } catch {
        // Skip corrupt value
      }
    }
  }
  return {
    app: 'onboard',
    version: 2,
    exportedAt: new Date().toISOString(),
    keys,
  };
}

export function importAllData(
  rawJson: string,
  storage: Storage = window.localStorage,
): { imported: string[] } {
  const parsed = JSON.parse(rawJson) as Partial<OnboardExportBundle>;
  if (!parsed || parsed.app !== 'onboard' || parsed.version !== 2 || !parsed.keys) {
    throw new Error('Invalid Onboard backup file');
  }
  const imported: string[] = [];
  for (const key of EXPORTABLE_KEYS) {
    if (key in parsed.keys && parsed.keys[key] !== undefined) {
      storage.setItem(key, JSON.stringify(parsed.keys[key]));
      imported.push(key);
    }
  }
  return { imported };
}
