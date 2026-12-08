import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import Dock from '@/components/Dock.vue';
import GamesOverlay from '@/components/GamesOverlay.vue';
import SettingsDrawer from '@/components/SettingsDrawer.vue';
import { GAMES } from '@/games';
import Match3Game from '@/games/match3/Match3Game.vue';
import { createInitialBoard, type Board, type TileType } from '@/games/match3/logic';
import { writeMatch3Save } from '@/games/match3/storage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { useMatch3Store } from '@/stores/match3';

function makeSwapBoard(): Board {
  const board = Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => ((r * 2 + c) % 6) as TileType),
  );
  // Set up guaranteed match on row 0 cols 0,1,2 when swapping (0,2)<->(1,2)
  board[0][0] = 4;
  board[0][1] = 4;
  board[0][2] = 1;
  board[1][2] = 4;
  board[0][3] = 2;
  board[1][0] = 2;
  board[1][1] = 3;
  board[2][2] = 5;
  return board;
}

describe('Games tab, registry, and Match-3 component', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('exposes the Games entry in Dock and emits toggle-games', async () => {
    const wrapper = mount(Dock, {
      props: {
        showFocus: true,
        showQuote: true,
        activePanel: null,
        timerRunning: false,
        timerText: '25:00',
        fireflies: true,
        showGames: false,
      },
    });

    const gamesBtn = wrapper.get('[aria-label="Games"]');
    expect(gamesBtn.text()).toContain('Games');
    expect(gamesBtn.attributes('aria-pressed')).toBe('false');

    await gamesBtn.trigger('click');
    expect(wrapper.emitted('toggle-games')).toHaveLength(1);
  });

  it('registers Calm Match in the game registry with a lazy loader', () => {
    expect(GAMES).toHaveLength(1);
    expect(GAMES[0].id).toBe('match3');
    expect(GAMES[0].name).toBe('Calm Match');
    expect(typeof GAMES[0].component).toBe('function');
  });

  it('plays with click/tap and keyboard (arrow keys + Enter) in reduced-motion mode and persists state', async () => {
    const seededBoard = makeSwapBoard();
    writeMatch3Save({
      board: seededBoard,
      score: 0,
      moves: 0,
      bestScore: 0,
      gamesPlayed: 0,
      totalMatches: 0,
      lastPlayedAt: null,
      soundEnabled: false,
      hasStartedCurrentGame: false,
    });

    const store = useMatch3Store();
    const wrapper = mount(Match3Game, {
      props: {
        accent: '#ffb26b',
        reducedMotion: true,
      },
    });

    const cells = wrapper.findAll('[role="gridcell"]');
    expect(cells).toHaveLength(64);

    // Sound is off by default and toggles cleanly
    const soundBtn = wrapper.get('[aria-label="Unmute game sound"]');
    expect(soundBtn.attributes('aria-pressed')).toBe('false');
    await soundBtn.trigger('click');
    expect(store.state.soundEnabled).toBe(true);

    // Keyboard navigation: start at (0,0), ArrowRight x2 -> (0,2), Enter to select, ArrowDown -> (1,2), Enter to swap
    await cells[0].trigger('keydown', { key: 'ArrowRight' });
    await nextTick();
    await cells[1].trigger('keydown', { key: 'ArrowRight' });
    await nextTick();
    await cells[2].trigger('keydown', { key: 'Enter' });
    await nextTick();
    expect(wrapper.findAll('[role="gridcell"]')[2].attributes('aria-selected')).toBe('true');

    await wrapper.findAll('[role="gridcell"]')[2].trigger('keydown', { key: 'ArrowDown' });
    await nextTick();
    await wrapper.findAll('[role="gridcell"]')[10].trigger('keydown', { key: 'Enter' });
    await nextTick();

    expect(store.state.moves).toBe(1);
    expect(store.state.score).toBeGreaterThanOrEqual(30);
    expect(store.state.bestScore).toBe(store.state.score);

    // Flush and verify a fresh store/mount restores exact score and moves
    store.flushSave();
    setActivePinia(createPinia());
    const restoredStore = useMatch3Store();
    expect(restoredStore.state.moves).toBe(1);
    expect(restoredStore.state.score).toBe(store.state.score);
  });

  it('shows Back to focus button and gentle 5-minute nudge without blocking play', async () => {
    vi.useFakeTimers();
    const wrapper = mount(GamesOverlay, {
      props: {
        accent: '#ffb26b',
        reducedMotion: true,
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });

    expect(wrapper.text()).toContain('Back to focus →');
    expect(wrapper.find('.games-nudge').exists()).toBe(false);

    vi.advanceTimersByTime(5 * 60 * 1000);
    await nextTick();
    expect(wrapper.find('.games-nudge').exists()).toBe(true);
    expect(wrapper.text()).toContain('Your focus is waiting whenever you’re ready.');

    await wrapper.get('.games-back-btn').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('clears Match-3 local save when Settings Reset is clicked', async () => {
    writeMatch3Save({
      board: createInitialBoard(),
      score: 120,
      moves: 3,
      bestScore: 120,
      gamesPlayed: 1,
      totalMatches: 9,
      lastPlayedAt: Date.now(),
      soundEnabled: false,
      hasStartedCurrentGame: true,
    });
    const match3Store = useMatch3Store();
    expect(match3Store.state.score).toBe(120);
    expect(window.localStorage.getItem(STORAGE_KEYS.match3)).not.toBeNull();

    const wrapper = mount(SettingsDrawer, {
      props: { open: true, accent: '#ffb26b' },
      global: { stubs: { Teleport: true } },
    });

    await wrapper.get('.danger-btn').trigger('click');
    expect(window.localStorage.getItem(STORAGE_KEYS.match3)).toBeNull();
    expect(match3Store.state.score).toBe(0);
    expect(match3Store.state.bestScore).toBe(0);
  });
});
