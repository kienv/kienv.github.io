import { ref } from 'vue';
import { defineStore } from 'pinia';
import {
  cloneBoard,
  createInitialBoard,
  didCompleteLevel,
  getLevelTarget,
  getNextLevel,
  type Board,
} from '@/games/match3/logic';
import {
  clearMatch3Save,
  createDefaultMatch3State,
  loadMatch3Save,
  MATCH3_RESET_EVENT,
  writeMatch3Save,
  type Match3SavedData,
} from '@/games/match3/storage';
import { MATCH3_IMPORT_EVENT } from '@/services/gameSaves';

const SAVE_DEBOUNCE_MS = 250;

export const useMatch3Store = defineStore('match3', () => {
  const state = ref<Match3SavedData>(loadMatch3Save());
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  let resetListenerAttached = false;

  function cancelPendingSave() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
  }

  function flushSave() {
    cancelPendingSave();
    writeMatch3Save(state.value);
  }

  function scheduleSave() {
    cancelPendingSave();
    saveTimer = setTimeout(() => {
      saveTimer = null;
      writeMatch3Save(state.value);
    }, SAVE_DEBOUNCE_MS);
  }

  function recordMove(params: {
    board: Board;
    scoreDelta: number;
    matchedCount: number;
    now?: number;
  }) {
    const { board, scoreDelta, matchedCount, now = Date.now() } = params;
    if (!state.value.hasStartedCurrentGame) {
      state.value.gamesPlayed += 1;
      state.value.hasStartedCurrentGame = true;
    }
    state.value.board = cloneBoard(board);
    state.value.score += scoreDelta;
    state.value.moves += 1;
    state.value.totalMatches += matchedCount;
    state.value.bestScore = Math.max(state.value.bestScore, state.value.score);
    state.value.lastPlayedAt = now;
    const level = state.value.level ?? 1;
    const target = state.value.levelTargetScore ?? getLevelTarget(level);
    state.value.level = level;
    state.value.levelTargetScore = target;
    state.value.levelScore = (state.value.levelScore ?? 0) + scoreDelta;
    let completedLevel: number | null = null;
    if (didCompleteLevel(state.value.levelScore, target)) {
      completedLevel = level;
      const nextLevel = getNextLevel(level);
      state.value.level = nextLevel;
      state.value.levelScore = 0;
      state.value.levelTargetScore = getLevelTarget(nextLevel);
    }
    scheduleSave();
    return completedLevel;
  }

  function updateBoardOnly(board: Board) {
    state.value.board = cloneBoard(board);
    scheduleSave();
  }

  function startNewGame() {
    state.value.board = createInitialBoard();
    state.value.score = 0;
    state.value.moves = 0;
    state.value.level = 1;
    state.value.levelScore = 0;
    state.value.levelTargetScore = getLevelTarget(1);
    state.value.hasStartedCurrentGame = false;
    state.value.lastPlayedAt = Date.now();
    scheduleSave();
  }

  function toggleSound() {
    state.value.soundEnabled = !state.value.soundEnabled;
    scheduleSave();
  }

  function resetAll() {
    cancelPendingSave();
    state.value = createDefaultMatch3State();
    clearMatch3Save();
  }

  function reloadFromStorage() {
    cancelPendingSave();
    state.value = loadMatch3Save();
  }

  function attachResetListener() {
    if (resetListenerAttached || typeof window === 'undefined') return;
    resetListenerAttached = true;
    window.addEventListener(MATCH3_RESET_EVENT, () => {
      cancelPendingSave();
      state.value = createDefaultMatch3State();
    });
    window.addEventListener(MATCH3_IMPORT_EVENT, () => {
      cancelPendingSave();
      state.value = loadMatch3Save();
    });
  }

  attachResetListener();

  return {
    state,
    flushSave,
    scheduleSave,
    recordMove,
    updateBoardOnly,
    startNewGame,
    toggleSound,
    resetAll,
    reloadFromStorage,
  };
});
