import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyCascadeStep,
  areAdjacent,
  BOARD_SIZE,
  calculateStepScore,
  createInitialBoard,
  ensurePlayableBoard,
  findMatches,
  findValidMoves,
  didCompleteLevel,
  getLevelTarget,
  getNextLevel,
  hasValidMoves,
  isValidMove,
  reshuffleBoard,
  resolveMove,
  type Board,
  type TileType,
} from '@/games/match3/logic';
import {
  MATCH3_SAVE_VERSION,
  loadMatch3Save,
  parseMatch3Save,
  writeMatch3Save,
} from '@/games/match3/storage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { useMatch3Store } from '@/stores/match3';

function makeBoard(rows: number[][]): Board {
  return rows.map((r) => r.map((v) => v as TileType));
}

function makeNoMatchBaseBoard(): Board {
  // Repeating pattern without any 3-in-a-row horizontally or vertically
  return Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => ((r * 2 + c) % 6) as TileType),
  );
}

function makeDeadlockBoard(): Board {
  // Alternating 6-type Latin-like pattern where no adjacent swap can create 3-in-a-row.
  // Row shift of 3 ensures neither row neighbors nor column neighbors create 3 identical tiles.
  const board = Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => ((r * 3 + c) % 6) as TileType),
  );
  return board;
}

describe('Match-3 pure game logic', () => {
  it('defines per-level targets and detects level completion', () => {
    expect(getLevelTarget(1)).toBe(300);
    expect(getLevelTarget(2)).toBe(450);
    expect(getNextLevel(1)).toBe(2);
    expect(didCompleteLevel(299, 300)).toBe(false);
    expect(didCompleteLevel(300, 300)).toBe(true);
  });
  it('creates a valid 8x8 initial board with no immediate matches and at least one valid move', () => {
    const board = createInitialBoard();
    expect(board).toHaveLength(BOARD_SIZE);
    board.forEach((row) => expect(row).toHaveLength(BOARD_SIZE));
    expect(findMatches(board)).toHaveLength(0);
    expect(hasValidMoves(board)).toBe(true);
    expect(findValidMoves(board).length).toBeGreaterThan(0);
  });

  it('detects horizontal, vertical, and intersecting L/T matches without duplicates', () => {
    const board = makeNoMatchBaseBoard();
    // Create an L-shape of type 5 at (2,2), (2,3), (2,4), (3,2), (4,2)
    board[2][2] = 5;
    board[2][3] = 5;
    board[2][4] = 5;
    board[3][2] = 5;
    board[4][2] = 5;
    // Keep surrounding neighbors distinct so no accidental extra match occurs
    board[1][2] = 1;
    board[2][1] = 1;
    board[2][5] = 2;
    board[5][2] = 2;

    const matches = findMatches(board);
    expect(matches).toHaveLength(5);
    const keys = new Set(matches.map((m) => `${m.row},${m.col}`));
    expect(keys).toEqual(new Set(['2,2', '2,3', '2,4', '3,2', '4,2']));
  });

  it('validates adjacency and swap legality accurately', () => {
    const board = makeNoMatchBaseBoard();
    // Place two 4s at (0,0) and (0,1), and a 4 at (1,2) so swapping (0,2)<->(1,2) makes row 0 match 4-4-4
    board[0][0] = 4;
    board[0][1] = 4;
    board[0][2] = 1;
    board[1][2] = 4;
    board[0][3] = 2;
    board[1][0] = 2;
    board[1][1] = 3;
    board[2][2] = 5;

    expect(areAdjacent({ row: 0, col: 2 }, { row: 1, col: 2 })).toBe(true);
    expect(areAdjacent({ row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
    expect(areAdjacent({ row: 0, col: 0 }, { row: 0, col: 2 })).toBe(false);

    expect(isValidMove(board, { row: 0, col: 2 }, { row: 1, col: 2 })).toBe(true);
    expect(isValidMove(board, { row: 4, col: 4 }, { row: 4, col: 5 })).toBe(false);
    expect(isValidMove(board, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(false);
  });

  it('applies gravity drops and computes cascade step scoring with bonuses', () => {
    const board = makeNoMatchBaseBoard();
    board[7][0] = 3;
    board[7][1] = 3;
    board[7][2] = 3;
    // Remember tiles above row 7 in columns 0,1,2
    const aboveCol0 = board[6][0];
    const aboveCol1 = board[6][1];
    const aboveCol2 = board[6][2];

    const step = applyCascadeStep(board, 1, () => 0.99);
    expect(step).not.toBeNull();
    expect(step!.clearedCount).toBe(3);
    expect(step!.scoreDelta).toBe(30);
    // Row 6 tiles dropped into row 7
    expect(step!.nextBoard[7][0]).toBe(aboveCol0);
    expect(step!.nextBoard[7][1]).toBe(aboveCol1);
    expect(step!.nextBoard[7][2]).toBe(aboveCol2);
    // New tile spawned at top row 0 with rng returning 0.99 -> tile type 5
    expect(step!.nextBoard[0][0]).toBe(5);
    expect(step!.drops.some((d) => d.isNew && d.toRow === 0 && d.col === 0)).toBe(true);

    expect(calculateStepScore(3, 1)).toBe(30);
    expect(calculateStepScore(4, 2)).toBe(55); // 4*10 + 15
    expect(calculateStepScore(3, 3)).toBe(60); // 3*10 + 30
  });

  it('resolves multi-step cascades after a valid swap', () => {
    // Construct a controlled board where swapping (2,0)<->(2,1) clears row 2 cols 0..2,
    // dropping row 1 cols 0..2 (all 4s? wait, place 4s at (0,0), (1,0), (3,0)? No, let's make horizontal cascade)
    const board = makeNoMatchBaseBoard();
    // Row 2: [5, 0, 5, 5, ...] -> wait: swap (2,0)<->(2,1) puts 5 at (2,1)? No, put 5 at (2,0), (2,2), (2,3) and (1,1)=5, swap (1,1)<->(2,1)
    board[2][0] = 5;
    board[2][2] = 5;
    board[2][3] = 5;
    board[1][1] = 5;
    board[2][1] = 1;
    // Above the cleared row 2 cells (cols 0,2,3 -> wait cols 1,2,3!):
    // When row 2 cols 1,2,3 clear, row 1 cols 1,2,3 drop into row 2.
    // Put 2s at (1,2), (1,3), and (0,1) -> wait (1,1) was swapped with (2,1)=1, so (1,1) is 1.
    // Put 2s at (1,0), (1,2), (1,3) and (2,0)=2? Better: put (2,0)=2? No (2,0) is 5! So clear (2,1),(2,2),(2,3) ->
    // Put 2 at (2,0), 2 at (1,2), 2 at (1,3) -> wait after drop, row 2 has (2,0)=2, (2,2)=2, (2,3)=2, missing (2,1)!
    // Put 2 at (1,1) before swap? No, (1,1) gets swapped to (2,1).
    // Easy: put (2,0)=5, (2,1)=5, (2,2)=5 after swap (3,2)<->(2,2), and drop (1,0)=2, (1,1)=2, (1,2)=2!
    const cascadeBoard = makeNoMatchBaseBoard();
    cascadeBoard[2][0] = 5;
    cascadeBoard[2][1] = 5;
    cascadeBoard[2][2] = 1;
    cascadeBoard[3][2] = 5;
    // Above (2,0),(2,1),(2,2) sit (1,0),(1,1),(1,2): set all three to 2! Wait - that would be an initial match on row 1!
    // Instead, set (1,0)=2, (1,1)=2, (0,2)=2 and (1,2)=4; wait (1,2) doesn't clear, (2,2) clears so (1,2) drops to (2,2), not (1,2).
    // Even simpler: vertical cascade in col 2!
    // Set (0,2)=4, (1,2)=4, (5,2)=4, and clear (2,2),(3,2),(4,2) via horizontal match!
    // No wait, (2,2)=1,(3,2)=5,(4,2) -> put (2,0)=5,(2,1)=5,(3,2)=5, swap (2,2)<->(3,2) clears (2,0..2).
    // Vertical match in col 2: set (0,2)=4, (1,2)=4, (3,2)=1 (from swap), and (4,2)=4 -> Wait: (3,2) was 5 before swap, becomes 1 after swap;
    // if (0,2)=4, (1,2)=4, (2,2) clears, (1,2) drops to (2,2) and (0,2) drops to (1,2), still only two 4s unless (3,2)=4!
    // So set (3,2)=5, (4,2)=4, (5,2)=4? Still (3,2)=1 blocks!
    // Let's make row 2 col 0,1,2 match AND drop two 2s from (1,0),(1,1) to meet (2,3)=2!
    // Row 2: [5, 5, 1, 2, 0, 1, 2, 3], Row 3 col 2 = 5, Row 1: [2, 2, 4, 3, 4, 5, 0, 1] -> wait (2,0),(2,1),(2,2) clear -> (1,0)=2->(2,0), (1,1)=2->(2,1), still (2,2) is 4!
    // Put 2 at (1,1), (1,2), and (2,0)=2! Wait (2,0) is cleared, so put 2 at (2,3) and clear (2,1),(2,2),(2,3)? No, put 2 at (2,4)? No, clear (2,1),(2,2),(2,3) -> (1,1)=2->(2,1), (1,2)=2->(2,2), (1,3)=2 would already match row 1!
    // Put 2 at (2,0), (1,1), (1,2), and clear (2,1), (2,2), (2,3)!
    const cb = makeNoMatchBaseBoard();
    cb[1][0] = 0; // avoid pre-existing match on row 1
    cb[2][0] = 2;
    cb[2][1] = 5;
    cb[2][2] = 5;
    cb[2][3] = 1;
    cb[3][3] = 5;
    cb[1][1] = 2;
    cb[1][2] = 2;
    cb[1][3] = 4;
    // Prevent accidental match in col 0 or row 1
    cb[0][1] = 0;
    cb[0][2] = 1;
    cb[3][0] = 3;
    cb[4][0] = 4;

    // Rotating RNG avoids spawning 3 identical tiles in a row on refill
    let idx = 0;
    const seq = [0.05, 0.25, 0.45, 0.65, 0.85];
    const rotatingRng = () => {
      const v = seq[idx % seq.length];
      idx += 1;
      return v;
    };

    const res = resolveMove(cb, { row: 2, col: 3 }, { row: 3, col: 3 }, rotatingRng);
    expect(res.valid).toBe(true);
    expect(res.steps.length).toBeGreaterThanOrEqual(2);
    expect(res.steps[0].clearedCount).toBe(3);
    expect(res.steps[1].clearedCount).toBe(3);
    expect(res.totalScore).toBeGreaterThanOrEqual(30 + 45);
    expect(findMatches(res.finalBoard)).toHaveLength(0);
    expect(hasValidMoves(res.finalBoard)).toBe(true);
  });

  it('detects deadlock boards and reshuffles into a playable board', () => {
    const deadlock = makeDeadlockBoard();
    expect(findMatches(deadlock)).toHaveLength(0);
    expect(hasValidMoves(deadlock)).toBe(false);

    const ensured = ensurePlayableBoard(deadlock);
    expect(ensured.reshuffled).toBe(true);
    expect(findMatches(ensured.board)).toHaveLength(0);
    expect(hasValidMoves(ensured.board)).toBe(true);

    const reshuffled = reshuffleBoard(deadlock);
    expect(findMatches(reshuffled)).toHaveLength(0);
    expect(hasValidMoves(reshuffled)).toBe(true);
  });

  it('rejects invalid moves cleanly without mutating the input board', () => {
    const board = makeBoard(makeNoMatchBaseBoard());
    const snapshot = JSON.stringify(board);
    const res = resolveMove(board, { row: 0, col: 0 }, { row: 0, col: 1 });
    expect(res.valid).toBe(false);
    expect(res.steps).toHaveLength(0);
    expect(res.totalScore).toBe(0);
    expect(JSON.stringify(board)).toBe(snapshot);
  });
});

describe('Match-3 save & restore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves and restores exact board, score, moves, and stats under onboard:v2:games:match3', () => {
    const board = createInitialBoard();
    writeMatch3Save({
      board,
      score: 185,
      moves: 4,
      bestScore: 320,
      gamesPlayed: 3,
      totalMatches: 14,
      lastPlayedAt: 1733640000000,
      soundEnabled: true,
      hasStartedCurrentGame: true,
    });

    const raw = window.localStorage.getItem(STORAGE_KEYS.match3);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).version).toBe(MATCH3_SAVE_VERSION);

    const restored = loadMatch3Save();
    expect(restored.board).toEqual(board);
    expect(restored.score).toBe(185);
    expect(restored.moves).toBe(4);
    expect(restored.bestScore).toBe(320);
    expect(restored.gamesPlayed).toBe(3);
    expect(restored.totalMatches).toBe(14);
    expect(restored.lastPlayedAt).toBe(1733640000000);
    expect(restored.soundEnabled).toBe(true);
  });

  it('falls back safely to a fresh playable board on corrupt, invalid, or wrong-version saves', () => {
    const badPayloads = [
      null,
      '{not valid json',
      '123',
      JSON.stringify({ version: 99, data: { board: createInitialBoard() } }),
      JSON.stringify({
        version: 1,
        data: {
          board: [[0, 1]],
          score: 0,
          moves: 0,
          bestScore: 0,
          gamesPlayed: 0,
          totalMatches: 0,
          lastPlayedAt: null,
        },
      }),
      JSON.stringify({
        version: 1,
        data: {
          board: createInitialBoard().map((r) => r.map(() => 99)),
          score: 0,
          moves: 0,
          bestScore: 0,
          gamesPlayed: 0,
          totalMatches: 0,
          lastPlayedAt: null,
        },
      }),
      JSON.stringify({
        version: 1,
        data: {
          board: createInitialBoard(),
          score: -5,
          moves: 0,
          bestScore: 0,
          gamesPlayed: 0,
          totalMatches: 0,
          lastPlayedAt: null,
        },
      }),
    ];

    for (const payload of badPayloads) {
      const parsed = parseMatch3Save(payload);
      expect(parsed.restored).toBe(false);
      expect(parsed.state.board).toHaveLength(BOARD_SIZE);
      expect(parsed.state.score).toBe(0);
      expect(parsed.state.moves).toBe(0);
      expect(hasValidMoves(parsed.state.board)).toBe(true);
    }
  });

  it('persists debounced moves within 300ms and resets cleanly', () => {
    vi.useFakeTimers();
    const store = useMatch3Store();
    const nextBoard = createInitialBoard();

    store.recordMove({
      board: nextBoard,
      scoreDelta: 45,
      matchedCount: 3,
      now: 1733640123456,
    });

    // Not written synchronously before debounce
    expect(window.localStorage.getItem(STORAGE_KEYS.match3)).toBeNull();

    vi.advanceTimersByTime(300);
    const saved = loadMatch3Save();
    expect(saved.score).toBe(45);
    expect(saved.moves).toBe(1);
    expect(saved.bestScore).toBe(45);
    expect(saved.gamesPlayed).toBe(1);
    expect(saved.totalMatches).toBe(3);
    expect(saved.board).toEqual(nextBoard);

    // Starting a new game keeps bestScore and stats
    store.startNewGame();
    vi.advanceTimersByTime(300);
    const afterNew = loadMatch3Save();
    expect(afterNew.score).toBe(0);
    expect(afterNew.moves).toBe(0);
    expect(afterNew.bestScore).toBe(45);
    expect(afterNew.gamesPlayed).toBe(1);

    // Full reset removes save and zeroes stats
    store.resetAll();
    expect(window.localStorage.getItem(STORAGE_KEYS.match3)).toBeNull();
    expect(store.state.bestScore).toBe(0);
    expect(store.state.gamesPlayed).toBe(0);
  });

  it('advances levels when the per-level score target is reached', () => {
    const store = useMatch3Store();
    store.state.level = 1;
    store.state.levelScore = 280;
    store.state.levelTargetScore = 300;

    const completed = store.recordMove({
      board: createInitialBoard(),
      scoreDelta: 30,
      matchedCount: 3,
    });

    expect(completed).toBe(1);
    expect(store.state.level).toBe(2);
    expect(store.state.levelScore).toBe(0);
    expect(store.state.levelTargetScore).toBe(450);
  });
});
