<template>
  <div class="match3-root" :data-reduced-motion="reducedMotion ? 'true' : 'false'">
    <div class="match3-hud">
      <div class="match3-metrics" aria-label="Current game score and moves">
        <div class="metric-pill level-pill">
          <span class="metric-label">Level {{ store.state.level ?? 1 }}</span>
          <strong class="metric-value">{{ store.state.levelScore ?? 0 }} / {{ store.state.levelTargetScore ?? 300 }}</strong>
        </div>
        <div class="metric-pill">
          <span class="metric-label">Score</span>
          <strong class="metric-value">{{ store.state.score }}</strong>
        </div>
        <div class="metric-pill">
          <span class="metric-label">Moves</span>
          <strong class="metric-value">{{ store.state.moves }}</strong>
        </div>
        <span
          v-if="cascadeBadge"
          class="cascade-badge"
          :style="{ borderColor: accent, color: accent }"
        >
          {{ cascadeBadge }}
        </span>
      </div>

      <div class="match3-actions">
        <button
          type="button"
          class="press game-btn"
          :aria-pressed="store.state.soundEnabled"
          :aria-label="store.state.soundEnabled ? 'Mute game sound' : 'Unmute game sound'"
          @click="store.toggleSound()"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M11 5L6 9H3v6h3l5 4V5Z" />
            <path
              v-if="store.state.soundEnabled"
              d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
            />
            <path v-else d="M16 9l5 6M21 9l-5 6" />
          </svg>
          <span>{{ store.state.soundEnabled ? 'Sound on' : 'Sound off' }}</span>
        </button>

        <button type="button" class="press game-btn" @click="handleNewGame">New game</button>
        <button type="button" class="press game-btn game-btn-subtle" @click="handleResetGame">
          Reset game
        </button>
      </div>
    </div>

    <div v-if="levelComplete" class="level-celebration" role="status" aria-live="polite">
      <div v-if="!reducedMotion" class="level-confetti" aria-hidden="true">
        <span v-for="piece in levelConfetti" :key="piece.id" :style="piece.style" />
      </div>
      <strong>Level {{ levelComplete }} complete!</strong>
      <span>On to level {{ (store.state.level ?? 1) }} — at your own pace.</span>
    </div>

    <div
      ref="boardRef"
      role="grid"
      aria-label="Calm Match 8 by 8 puzzle board"
      class="match3-board"
      @pointermove="onBoardPointerMove"
      @pointerup="onBoardPointerUp"
      @pointerleave="clearDrag"
      @pointercancel="clearDrag"
    >
      <div class="match3-grid-layer">
        <button
          v-for="tile in orderedTiles"
          :key="tile.id"
          :ref="(el) => setTileRef(tile.row, tile.col, el)"
          type="button"
          role="gridcell"
          class="tile-btn"
          :class="{
            'is-selected': isSelected(tile.row, tile.col),
            'is-clearing': tile.clearing,
            'is-invalid': isInvalidPair(tile.row, tile.col),
          }"
          :style="tilePositionStyle(tile)"
          :tabindex="cursor.row === tile.row && cursor.col === tile.col ? 0 : -1"
          :aria-label="tileAriaLabel(tile)"
          :aria-selected="isSelected(tile.row, tile.col)"
          @click="onTileClick(tile.row, tile.col)"
          @pointerdown="onTilePointerDown($event, tile.row, tile.col)"
          @keydown="onTileKeyDown($event, tile.row, tile.col)"
        >
          <span
            class="tile-face"
            :style="{
              borderColor: isSelected(tile.row, tile.col) ? accent : 'rgba(255, 255, 255, 0.16)',
              boxShadow: isSelected(tile.row, tile.col)
                ? `0 0 0 2px ${accent}, 0 6px 18px ${TILE_META[tile.type].glow}`
                : `inset 0 1px 0 rgba(255, 255, 255, 0.14)`,
              color: TILE_META[tile.type].color,
            }"
          >
            <svg class="tile-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <!-- 0: Sun (circle + rays) -->
              <template v-if="tile.type === 0">
                <circle cx="16" cy="16" r="6.5" fill="currentColor" fill-opacity="0.92" />
                <path
                  d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M24.5 7.5l-2.1 2.1M9.6 22.4l-2.1 2.1"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </template>
              <!-- 1: Leaf (teardrop + vein) -->
              <template v-else-if="tile.type === 1">
                <path
                  d="M24 7C14 7 8 13 8 22c0 1.4.4 2.4 1.2 3.2.8.8 1.8 1.2 3.2 1.2 9 0 15-6 15-16.4 0-1.7-1.3-3-3.4-3Z"
                  fill="currentColor"
                  fill-opacity="0.9"
                />
                <path
                  d="M10.5 23.5c3.5-3.5 7-7 10.5-10.5"
                  stroke="#102520"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
              </template>
              <!-- 2: Raindrop / Diamond -->
              <template v-else-if="tile.type === 2">
                <path
                  d="M16 4.5L25.5 16 16 27.5 6.5 16 16 4.5Z"
                  fill="currentColor"
                  fill-opacity="0.9"
                />
                <path
                  d="M16 9.5L21 16l-5 6.5-5-6.5 5-6.5Z"
                  stroke="#132347"
                  stroke-width="1.6"
                  stroke-linejoin="round"
                />
              </template>
              <!-- 3: Blossom (4 petals) -->
              <template v-else-if="tile.type === 3">
                <circle cx="16" cy="9.5" r="4.5" fill="currentColor" fill-opacity="0.92" />
                <circle cx="16" cy="22.5" r="4.5" fill="currentColor" fill-opacity="0.92" />
                <circle cx="9.5" cy="16" r="4.5" fill="currentColor" fill-opacity="0.92" />
                <circle cx="22.5" cy="16" r="4.5" fill="currentColor" fill-opacity="0.92" />
                <circle cx="16" cy="16" r="3.2" fill="#2c1224" />
              </template>
              <!-- 4: Moon (crescent) -->
              <template v-else-if="tile.type === 4">
                <path
                  d="M21.5 22.8A9.5 9.5 0 0 1 13.2 6.5a9.5 9.5 0 1 0 12.3 12.3 9.4 9.4 0 0 1-4 4Z"
                  fill="currentColor"
                  fill-opacity="0.94"
                />
              </template>
              <!-- 5: Spark (4-point star) -->
              <template v-else>
                <path
                  d="M16 4l3.1 8.9L28 16l-8.9 3.1L16 28l-3.1-8.9L4 16l8.9-3.1L16 4Z"
                  fill="currentColor"
                  fill-opacity="0.94"
                />
              </template>
            </svg>
          </span>
        </button>
      </div>
    </div>

    <p class="match3-status" role="status" aria-live="polite">
      {{ statusText }}
    </p>

    <div class="match3-stats" aria-label="Match-3 statistics">
      <span
        >Best <strong>{{ store.state.bestScore }}</strong></span
      >
      <span class="stat-dot" aria-hidden="true">·</span>
      <span
        >Games <strong>{{ store.state.gamesPlayed }}</strong></span
      >
      <span class="stat-dot" aria-hidden="true">·</span>
      <span
        >Matches <strong>{{ store.state.totalMatches }}</strong></span
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import {
  areAdjacent,
  BOARD_SIZE,
  isValidMove,
  resolveMove,
  TILE_META,
  type Board,
  type Coord,
  type TileType,
} from '@/games/match3/logic';
import { playMatchNote } from '@/games/match3/sound';
import { useMatch3Store } from '@/stores/match3';

interface DisplayTile {
  id: number;
  type: TileType;
  row: number;
  col: number;
  clearing: boolean;
}

const props = defineProps<{
  accent: string;
  reducedMotion: boolean;
}>();

const store = useMatch3Store();

let nextTileId = 1;
function makeDisplayTiles(board: Board): DisplayTile[] {
  const list: DisplayTile[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      list.push({
        id: nextTileId++,
        type: board[r][c],
        row: r,
        col: c,
        clearing: false,
      });
    }
  }
  return list;
}

const tiles = ref<DisplayTile[]>(makeDisplayTiles(store.state.board));
const selected = ref<Coord | null>(null);
const cursor = ref<Coord>({ row: 0, col: 0 });
const isAnimating = ref(false);
const invalidPair = ref<[Coord, Coord] | null>(null);
const cascadeBadge = ref('');
const statusText = ref('Swap two adjacent tiles to match 3 or more.');
const levelComplete = ref<number | null>(null);
const levelConfetti = Array.from({ length: 16 }, (_, id) => ({
  id,
  style: {
    left: `${4 + ((id * 19) % 92)}%`,
    animationDelay: `${(id % 5) * 70}ms`,
    background: ['#ffd17a', '#7be3b5', '#8ab8ff', '#ff9ec4', '#c7a8ff'][id % 5],
  },
}));
const tileElements = new Map<string, HTMLButtonElement>();
const activeTimers = new Set<ReturnType<typeof setTimeout>>();

let dragStart: { row: number; col: number; x: number; y: number } | null = null;
const draggedTile = ref<{ row: number; col: number; dx: number; dy: number } | null>(null);
let suppressNextClick = false;
let isUnmounted = false;

const orderedTiles = computed(() =>
  [...tiles.value].sort((a, b) => a.row * BOARD_SIZE + a.col - (b.row * BOARD_SIZE + b.col)),
);

function setTileRef(row: number, col: number, el: Element | ComponentPublicInstance | null) {
  const key = `${row},${col}`;
  if (el instanceof HTMLButtonElement) {
    tileElements.set(key, el);
  } else {
    tileElements.delete(key);
  }
}

function tilePositionStyle(tile: DisplayTile): Record<string, string> {
  const drag = draggedTile.value;
  if (drag && drag.row === tile.row && drag.col === tile.col) {
    return {
      transform: `translate3d(calc(${tile.col * 100}% + ${drag.dx}px), calc(${tile.row * 100}% + ${drag.dy}px), 0)`,
      zIndex: '4',
    };
  }
  return {
    transform: `translate3d(${tile.col * 100}%, ${tile.row * 100}%, 0)`,
  };
}

function isSelected(row: number, col: number): boolean {
  return selected.value !== null && selected.value.row === row && selected.value.col === col;
}

function isInvalidPair(row: number, col: number): boolean {
  if (!invalidPair.value) return false;
  const [a, b] = invalidPair.value;
  return (a.row === row && a.col === col) || (b.row === row && b.col === col);
}

function tileAriaLabel(tile: DisplayTile): string {
  const name = TILE_META[tile.type].name;
  const sel = isSelected(tile.row, tile.col) ? ', selected' : '';
  return `Row ${tile.row + 1}, Column ${tile.col + 1}: ${name}${sel}`;
}

function waitMs(ms: number): Promise<void> {
  if (props.reducedMotion || ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      resolve();
    }, ms);
    activeTimers.add(id);
  });
}

function clearAllTimers() {
  for (const id of activeTimers) {
    clearTimeout(id);
  }
  activeTimers.clear();
}

function findTileAt(row: number, col: number): DisplayTile | undefined {
  return tiles.value.find((t) => t.row === row && t.col === col && !t.clearing);
}

function swapDisplayTiles(a: Coord, b: Coord) {
  const tileA = findTileAt(a.row, a.col);
  const tileB = findTileAt(b.row, b.col);
  if (!tileA || !tileB) return;
  tileA.row = b.row;
  tileA.col = b.col;
  tileB.row = a.row;
  tileB.col = a.col;
}

async function attemptSwap(a: Coord, b: Coord) {
  if (isAnimating.value || !areAdjacent(a, b)) return;
  selected.value = null;

  if (!isValidMove(store.state.board, a, b)) {
    statusText.value = 'That swap does not form a match of 3.';
    if (props.reducedMotion) {
      return;
    }
    isAnimating.value = true;
    invalidPair.value = [a, b];
    swapDisplayTiles(a, b);
    await waitMs(160);
    if (isUnmounted) return;
    swapDisplayTiles(a, b);
    await waitMs(160);
    if (isUnmounted) return;
    invalidPair.value = null;
    isAnimating.value = false;
    return;
  }

  const resolution = resolveMove(store.state.board, a, b);
  if (!resolution.valid) return;

  // Persist settled board & stats immediately (debounced <= 300ms) so closing tab never loses progress
  const completedLevel = store.recordMove({
    board: resolution.finalBoard,
    scoreDelta: resolution.totalScore,
    matchedCount: resolution.totalCleared,
  });
  if (completedLevel !== null) {
    levelComplete.value = completedLevel;
  }

  if (props.reducedMotion) {
    if (store.state.soundEnabled) {
      playMatchNote(resolution.steps.length);
    }
    tiles.value = makeDisplayTiles(resolution.finalBoard);
    statusText.value = resolution.reshuffled
      ? 'No moves left — board gently reshuffled.'
      : `Matched ${resolution.totalCleared} tiles (+${resolution.totalScore} pts).`;
    return;
  }

  isAnimating.value = true;
  swapDisplayTiles(a, b);
  await waitMs(150);
  if (isUnmounted) return;

  for (let i = 0; i < resolution.steps.length; i++) {
    const step = resolution.steps[i];
    const clearedKeys = new Set(step.cleared.map((c) => `${c.row},${c.col}`));

    for (const tile of tiles.value) {
      if (clearedKeys.has(`${tile.row},${tile.col}`)) {
        tile.clearing = true;
      }
    }

    if (store.state.soundEnabled) {
      playMatchNote(i + 1);
    }
    cascadeBadge.value = i > 0 ? `Cascade ×${i + 1}` : '';

    await waitMs(150);
    if (isUnmounted) return;

    // Build next display tile list with drop positions so existing tiles glide down
    const survivingByPos = new Map<string, DisplayTile>();
    for (const tile of tiles.value) {
      if (!tile.clearing) {
        survivingByPos.set(`${tile.row},${tile.col}`, tile);
      }
    }

    const nextDisplay: DisplayTile[] = [];
    const newTilesToAnimate: Array<{ tile: DisplayTile; targetRow: number }> = [];

    for (const drop of step.drops) {
      if (!drop.isNew) {
        const existing = survivingByPos.get(`${drop.fromRow},${drop.col}`);
        if (existing) {
          existing.row = drop.toRow;
          nextDisplay.push(existing);
        } else {
          nextDisplay.push({
            id: nextTileId++,
            type: drop.type,
            row: drop.toRow,
            col: drop.col,
            clearing: false,
          });
        }
      } else {
        const spawned: DisplayTile = {
          id: nextTileId++,
          type: drop.type,
          row: drop.fromRow,
          col: drop.col,
          clearing: false,
        };
        nextDisplay.push(spawned);
        newTilesToAnimate.push({ tile: spawned, targetRow: drop.toRow });
      }
    }

    tiles.value = nextDisplay;
    await nextTick();
    if (isUnmounted) return;

    if (newTilesToAnimate.length > 0) {
      await waitMs(20);
      if (isUnmounted) return;
      for (const item of newTilesToAnimate) {
        item.tile.row = item.targetRow;
      }
    }

    await waitMs(180);
    if (isUnmounted) return;
  }

  cascadeBadge.value = '';
  tiles.value = makeDisplayTiles(resolution.finalBoard);
  statusText.value = resolution.reshuffled
    ? 'No moves left — board gently reshuffled.'
    : `Matched ${resolution.totalCleared} tiles (+${resolution.totalScore} pts).`;
  isAnimating.value = false;
}

function selectOrSwap(row: number, col: number) {
  if (isAnimating.value) return;
  cursor.value = { row, col };

  if (!selected.value) {
    selected.value = { row, col };
    statusText.value = `Selected ${TILE_META[store.state.board[row][col]].name}. Choose an adjacent tile to swap.`;
    return;
  }

  if (selected.value.row === row && selected.value.col === col) {
    selected.value = null;
    statusText.value = 'Selection cleared.';
    return;
  }

  if (areAdjacent(selected.value, { row, col })) {
    void attemptSwap(selected.value, { row, col });
    return;
  }

  selected.value = { row, col };
  statusText.value = `Selected ${TILE_META[store.state.board[row][col]].name}. Choose an adjacent tile to swap.`;
}

function onTileClick(row: number, col: number) {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  selectOrSwap(row, col);
}

function onTilePointerDown(e: PointerEvent, row: number, col: number) {
  if (isAnimating.value || e.button > 0) return;
  dragStart = { row, col, x: e.clientX, y: e.clientY };
  draggedTile.value = { row, col, dx: 0, dy: 0 };
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}

function onBoardPointerMove(e: PointerEvent) {
  if (!dragStart || isAnimating.value) return;
  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  if (draggedTile.value) {
    draggedTile.value.dx = dx;
    draggedTile.value.dy = dy;
  }
}

function clearDrag() {
  dragStart = null;
  draggedTile.value = null;
}

function onBoardPointerUp(e: PointerEvent) {
  if (!dragStart) {
    clearDrag();
    return;
  }
  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  const threshold = 18;
  if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
    const origin = { row: dragStart.row, col: dragStart.col };
    suppressNextClick = true;
    const target: Coord =
      Math.abs(dx) >= Math.abs(dy)
        ? { row: origin.row, col: origin.col + (dx > 0 ? 1 : -1) }
        : { row: origin.row + (dy > 0 ? 1 : -1), col: origin.col };
    clearDrag();
    if (areAdjacent(origin, target)) {
      void attemptSwap(origin, target);
    }
  } else {
    clearDrag();
  }
}

async function moveCursor(nextRow: number, nextCol: number) {
  const row = Math.max(0, Math.min(BOARD_SIZE - 1, nextRow));
  const col = Math.max(0, Math.min(BOARD_SIZE - 1, nextCol));
  cursor.value = { row, col };
  await nextTick();
  tileElements.get(`${row},${col}`)?.focus();
}

function onTileKeyDown(e: KeyboardEvent, row: number, col: number) {
  switch (e.key) {
    case 'ArrowUp':
      e.preventDefault();
      void moveCursor(row - 1, col);
      break;
    case 'ArrowDown':
      e.preventDefault();
      void moveCursor(row + 1, col);
      break;
    case 'ArrowLeft':
      e.preventDefault();
      void moveCursor(row, col - 1);
      break;
    case 'ArrowRight':
      e.preventDefault();
      void moveCursor(row, col + 1);
      break;
    case 'Enter':
    case ' ':
      e.preventDefault();
      selectOrSwap(row, col);
      break;
    case 'Escape':
      if (selected.value) {
        e.preventDefault();
        e.stopPropagation();
        selected.value = null;
        statusText.value = 'Selection cleared.';
      }
      break;
  }
}

function handleNewGame() {
  clearAllTimers();
  isAnimating.value = false;
  invalidPair.value = null;
  cascadeBadge.value = '';
  selected.value = null;
  levelComplete.value = null;
  store.startNewGame();
  tiles.value = makeDisplayTiles(store.state.board);
  statusText.value = 'Fresh board ready whenever you are.';
}

function handleResetGame() {
  clearAllTimers();
  isAnimating.value = false;
  invalidPair.value = null;
  cascadeBadge.value = '';
  selected.value = null;
  levelComplete.value = null;
  store.resetAll();
  tiles.value = makeDisplayTiles(store.state.board);
  statusText.value = 'Saved game and stats cleared.';
}

// Keep visual board in sync if an external Reset happens (e.g. Settings -> Reset)
watch(
  () => store.state.board,
  (nextBoard) => {
    if (!isAnimating.value) {
      tiles.value = makeDisplayTiles(nextBoard);
    }
  },
);

function handlePageHide() {
  store.flushSave();
}

onMounted(() => {
  window.addEventListener('pagehide', handlePageHide);
  window.addEventListener('beforeunload', handlePageHide);
});

onUnmounted(() => {
  isUnmounted = true;
  clearAllTimers();
  store.flushSave();
  window.removeEventListener('pagehide', handlePageHide);
  window.removeEventListener('beforeunload', handlePageHide);
});
</script>

<style scoped>
.match3-root {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.match3-hud {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.match3-metrics {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.metric-pill {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.metric-label {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.78;
}

.metric-value {
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.level-pill {
  border-color: rgba(255, 255, 255, 0.22);
}

.level-celebration {
  position: relative;
  width: min(100%, 400px);
  min-height: 58px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.1);
  text-align: center;
  animation: level-win 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.level-celebration strong {
  font-size: 16px;
}

.level-celebration span {
  font-size: 12px;
  opacity: 0.82;
}

.level-confetti {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.level-confetti span {
  position: absolute;
  top: -8px;
  width: 6px;
  height: 10px;
  border-radius: 2px;
  opacity: 0;
  animation: level-confetti-fall 900ms ease-out forwards;
}

.cascade-badge {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.08);
}

.match3-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.game-btn {
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.game-btn-subtle {
  border-color: rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.84);
}

.match3-board {
  width: min(100%, 400px);
  aspect-ratio: 1;
  padding: 4px;
  border-radius: 18px;
  background: rgba(8, 10, 24, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.14);
  touch-action: none;
  user-select: none;
  overflow: hidden;
}

.match3-grid-layer {
  position: relative;
  width: 100%;
  height: 100%;
}

.tile-btn {
  position: absolute;
  top: 0;
  left: 0;
  width: 12.5%;
  height: 12.5%;
  min-width: 44px;
  min-height: 44px;
  padding: 3px;
  border: 0;
  background: transparent;
  color: #fff;
  display: grid;
  place-items: stretch;
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 140ms ease;
}

.tile-btn:focus-visible {
  outline: none;
}

.tile-btn:focus-visible .tile-face {
  outline: 2px solid #fff;
  outline-offset: -2px;
}

.tile-face {
  width: 100%;
  height: 100%;
  border-radius: 11px;
  border: 1.5px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  display: grid;
  place-items: center;
  transition:
    transform 150ms ease,
    border-color 150ms ease,
    box-shadow 150ms ease,
    background 150ms ease;
}

.tile-btn:hover .tile-face {
  background: rgba(255, 255, 255, 0.14);
}

.tile-btn.is-selected .tile-face {
  background: rgba(255, 255, 255, 0.18);
  transform: scale(1.06);
}

.tile-btn.is-clearing {
  opacity: 0;
  pointer-events: none;
}

.tile-btn.is-clearing .tile-face {
  transform: scale(0.55);
}

.tile-btn.is-invalid .tile-face {
  border-color: rgba(255, 160, 160, 0.7);
}

.tile-icon {
  width: 72%;
  height: 72%;
  display: block;
}

.match3-status {
  margin: 0;
  min-height: 20px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.82);
  text-align: center;
}

.match3-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.match3-stats strong {
  color: #fff;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.stat-dot {
  opacity: 0.45;
}

@keyframes level-win {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes level-confetti-fall {
  0% {
    opacity: 0;
    transform: translateY(-4px) rotate(0deg);
  }
  20% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateY(62px) rotate(180deg);
  }
}

.match3-root[data-reduced-motion='true'] .tile-btn,
.match3-root[data-reduced-motion='true'] .tile-face {
  transition: none !important;
}

.match3-root[data-reduced-motion='true'] .level-celebration,
.match3-root[data-reduced-motion='true'] .level-confetti {
  animation: none !important;
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .tile-btn,
  .tile-face {
    transition: none !important;
  }
}

@media (max-width: 440px) {
  .match3-hud,
  .match3-status,
  .match3-stats {
    padding-inline: 8px;
  }

  .match3-board {
    width: 352px;
    max-width: 100%;
    padding: 0;
    border: 0;
    border-radius: 14px;
  }

  .tile-btn {
    padding: 2px;
  }

  .tile-face {
    border-radius: 9px;
  }
}
</style>
