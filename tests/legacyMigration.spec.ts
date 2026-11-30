import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportAllData,
  importAllData,
  migrateLegacyData,
  padIsoDate,
  STORAGE_KEYS,
} from '@/migrations/legacyStorage';

describe('legacyStorage migration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('pads unpadded YYYY-M-D dates to ISO YYYY-MM-DD', () => {
    expect(padIsoDate('2021-5-3')).toBe('2021-05-03');
    expect(padIsoDate('2021-12-1')).toBe('2021-12-01');
    expect(padIsoDate('2021-10-15')).toBe('2021-10-15');
  });

  it('migrates appData, goalData, noteData, and cembedData non-destructively', () => {
    window.localStorage.setItem(
      'appData',
      JSON.stringify({
        query: 'forest',
        autoBg: 10,
        autoEffect: 5,
        autoQuotes: 12,
        showGoal: false,
        showQuotes: true,
        showEffect: true,
        images: [{ id: '1', url: 'https://example.com/huge-array' }],
      }),
    );

    window.localStorage.setItem(
      'goalData',
      JSON.stringify({
        currentGoal: 'Ship v2',
        isDone: true,
        completedGoal: [
          { goal: 'Old goal', date: '2021-5-3' },
          { goal: 'Another', date: '2021-11-9' },
        ],
      }),
    );

    window.localStorage.setItem(
      'noteData',
      JSON.stringify({
        note: '<p>Hello <b>world</b></p><script>alert(1)</script><p>Line 2</p>',
      }),
    );

    window.localStorage.setItem(
      'gsearchData',
      JSON.stringify({
        gsearch: 'preserve my old search',
        gsearchPanel: { show: false, top: 10, left: 20 },
      }),
    );

    window.localStorage.setItem(
      'cembedData',
      JSON.stringify({
        cembed: [{ name: 'Music', data: '<p>Player</p>' }],
        cembedIndex: 0,
      }),
    );

    const summary = migrateLegacyData(window.localStorage);
    expect(summary.ran).toBe(true);
    expect(summary.migratedKeys).toEqual([
      'appData',
      'goalData',
      'noteData',
      'gsearchData',
      'cembedData',
    ]);

    // Legacy keys are preserved
    expect(window.localStorage.getItem('appData')).not.toBeNull();
    expect(window.localStorage.getItem('goalData')).not.toBeNull();
    expect(window.localStorage.getItem('gsearchData')).not.toBeNull();

    // Settings exclude images array
    const settings = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.settings) || '{}');
    expect(settings.data.photoQuery).toBe('forest');
    expect(settings.data.images).toBeUndefined();

    // Goal dates padded to ISO
    const goal = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.goal) || '{}');
    expect(goal.data.goal).toBe('Ship v2');
    expect(goal.data.history[0].date).toBe('2021-05-03');
    expect(goal.data.history[1].date).toBe('2021-11-09');
    expect(goal.data.history[0].id).toBeTruthy();

    // Notes sanitized (script removed)
    const notes = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.notes) || '{}');
    expect(notes.data.richHtml).not.toContain('<script>');
    expect(notes.data.text).toContain('Hello world');
    expect(notes.data.text).toContain('Line 2');

    const search = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.search) || '{}');
    expect(search.data.query).toBe('preserve my old search');

    // Embeds migrated with keepRunning: false
    const embeds = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.embeds) || '{}');
    expect(embeds.data.items).toHaveLength(1);
    expect(embeds.data.items[0].name).toBe('Music');
    expect(embeds.data.items[0].html).toBe('<p>Player</p>');
    expect(embeds.data.items[0].keepRunning).toBe(false);

    // Second run is a no-op
    const second = migrateLegacyData(window.localStorage);
    expect(second.ran).toBe(false);
  });

  it('exports and imports versioned backup JSON', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ version: 2, data: { userName: 'Ada' } }),
    );
    const bundle = exportAllData(window.localStorage);
    const serialized = JSON.stringify(bundle);

    window.localStorage.clear();
    const res = importAllData(serialized, window.localStorage);
    expect(res.imported).toContain(STORAGE_KEYS.settings);
    const restored = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.settings) || '{}');
    expect(restored.data.userName).toBe('Ada');

    expect(() => importAllData('{"app":"other"}')).toThrow();
  });
});
