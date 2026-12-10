import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { clearAllGameSaves, MATCH3_RESET_EVENT } from '@/services/gameSaves';
import {
  cloneBoard,
  createInitialBoard,
  ensurePlayableBoard,
  findMatches,
  getLevelTarget,
  isValidBoard,
  type Board,
} from '@/games/match3/logic';

export const MATCH3_SAVE_VERSION = 2;
export { MATCH3_RESET_EVENT };

export interface Match3SavedData {
  board: Board;
  score: number;
  moves: number;
  bestScore: number;
  gamesPlayed: number;
  totalMatches: number;
  lastPlayedAt: number | null;
  soundEnabled: boolean;
  hasStartedCurrentGame: boolean;
  level?: number;
  levelScore?: number;
  levelTargetScore?: number;
}

export interface Match3StorageEnvelope {
  version: number;
  data: Match3SavedData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function createDefaultMatch3State(rng: () => number = Math.random): Match3SavedData {
  return {
    board: createInitialBoard(rng),
    score: 0,
    moves: 0,
    bestScore: 0,
    gamesPlayed: 0,
    totalMatches: 0,
    lastPlayedAt: null,
    soundEnabled: false,
    hasStartedCurrentGame: false,
    level: 1,
    levelScore: 0,
    levelTargetScore: 300,
  };
}

export function parseMatch3Save(
  raw: string | null,
  rng: () => number = Math.random,
): { state: Match3SavedData; restored: boolean } {
  if (!raw) {
    return { state: createDefaultMatch3State(rng), restored: false };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      (parsed.version !== 1 && parsed.version !== MATCH3_SAVE_VERSION) ||
      !isRecord(parsed.data)
    ) {
      return { state: createDefaultMatch3State(rng), restored: false };
    }

    const d = parsed.data;
    if (
      !isValidBoard(d.board) ||
      !isNonNegativeInt(d.score) ||
      !isNonNegativeInt(d.moves) ||
      !isNonNegativeInt(d.bestScore) ||
      !isNonNegativeInt(d.gamesPlayed) ||
      !isNonNegativeInt(d.totalMatches)
    ) {
      return { state: createDefaultMatch3State(rng), restored: false };
    }

    const lastPlayedAt =
      d.lastPlayedAt === null
        ? null
        : typeof d.lastPlayedAt === 'number' &&
            Number.isFinite(d.lastPlayedAt) &&
            d.lastPlayedAt >= 0
          ? d.lastPlayedAt
          : null;

    if (d.lastPlayedAt !== null && lastPlayedAt === null) {
      return { state: createDefaultMatch3State(rng), restored: false };
    }

    const soundEnabled = typeof d.soundEnabled === 'boolean' ? d.soundEnabled : false;
    const hasStartedCurrentGame =
      typeof d.hasStartedCurrentGame === 'boolean' ? d.hasStartedCurrentGame : d.moves > 0;
    const level =
      isNonNegativeInt(d.level) && d.level >= 1 ? d.level : 1;
    const levelTargetScore =
      isNonNegativeInt(d.levelTargetScore) && d.levelTargetScore > 0
        ? d.levelTargetScore
        : getLevelTarget(level);
    const levelScore = isNonNegativeInt(d.levelScore)
      ? d.levelScore
      : d.score % levelTargetScore;

    const cloned = cloneBoard(d.board);
    // Keep the exact saved board unless it somehow became unplayable with zero moves
    const board =
      findMatches(cloned).length === 0 ? ensurePlayableBoard(cloned, rng).board : cloned;

    return {
      state: {
        board,
        score: d.score,
        moves: d.moves,
        bestScore: Math.max(d.bestScore, d.score),
        gamesPlayed: d.gamesPlayed,
        totalMatches: d.totalMatches,
        lastPlayedAt,
        soundEnabled,
        hasStartedCurrentGame,
        level,
        levelScore,
        levelTargetScore,
      },
      restored: true,
    };
  } catch {
    return { state: createDefaultMatch3State(rng), restored: false };
  }
}

export function loadMatch3Save(
  storage: Storage = window.localStorage,
  rng: () => number = Math.random,
): Match3SavedData {
  try {
    return parseMatch3Save(storage.getItem(STORAGE_KEYS.match3), rng).state;
  } catch {
    return createDefaultMatch3State(rng);
  }
}

export function writeMatch3Save(
  data: Match3SavedData,
  storage: Storage = window.localStorage,
): void {
  try {
    const payload: Match3StorageEnvelope = {
      version: MATCH3_SAVE_VERSION,
      data,
    };
    storage.setItem(STORAGE_KEYS.match3, JSON.stringify(payload));
  } catch {
    // Ignore quota or storage errors so gameplay never crashes
  }
}

export function clearMatch3Save(storage?: Storage): void {
  clearAllGameSaves(storage);
}
