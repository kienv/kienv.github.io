export const BOARD_SIZE = 8;
export const TILE_TYPE_COUNT = 6;
export const POINTS_PER_TILE = 10;
export const CASCADE_BONUS_STEP = 15;

export function getLevelTarget(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 300 + (safeLevel - 1) * 150;
}

export function didCompleteLevel(levelScore: number, target: number): boolean {
  return levelScore >= target;
}

export function getNextLevel(level: number): number {
  return Math.max(1, Math.floor(level) + 1);
}

export type TileType = 0 | 1 | 2 | 3 | 4 | 5;
export type Board = TileType[][];

export interface Coord {
  row: number;
  col: number;
}

export interface MovePair {
  a: Coord;
  b: Coord;
}

export interface TileDrop {
  fromRow: number;
  toRow: number;
  col: number;
  type: TileType;
  isNew: boolean;
}

export interface CascadeStepResult {
  cleared: Coord[];
  clearedCount: number;
  scoreDelta: number;
  nextBoard: Board;
  drops: TileDrop[];
}

export interface MoveResolution {
  valid: boolean;
  steps: CascadeStepResult[];
  finalBoard: Board;
  totalCleared: number;
  totalScore: number;
  reshuffled: boolean;
}

export interface TileMeta {
  type: TileType;
  name: string;
  color: string;
  glow: string;
}

export const TILE_META: readonly TileMeta[] = [
  { type: 0, name: 'Sun', color: '#ffd17a', glow: 'rgba(255, 209, 122, 0.35)' },
  { type: 1, name: 'Leaf', color: '#7be3b5', glow: 'rgba(123, 227, 181, 0.35)' },
  { type: 2, name: 'Raindrop', color: '#8ab8ff', glow: 'rgba(138, 184, 255, 0.35)' },
  { type: 3, name: 'Blossom', color: '#ff9ec4', glow: 'rgba(255, 158, 196, 0.35)' },
  { type: 4, name: 'Moon', color: '#c7a8ff', glow: 'rgba(199, 168, 255, 0.35)' },
  { type: 5, name: 'Spark', color: '#ff9b7a', glow: 'rgba(255, 155, 122, 0.35)' },
] as const;

export function isValidTileType(value: unknown): value is TileType {
  return (
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < TILE_TYPE_COUNT
  );
}

export function isValidBoard(value: unknown): value is Board {
  if (!Array.isArray(value) || value.length !== BOARD_SIZE) return false;
  return value.every(
    (row) =>
      Array.isArray(row) && row.length === BOARD_SIZE && row.every((cell) => isValidTileType(cell)),
  );
}

export function isValidCoord(coord: Coord): boolean {
  return (
    Number.isInteger(coord.row) &&
    Number.isInteger(coord.col) &&
    coord.row >= 0 &&
    coord.row < BOARD_SIZE &&
    coord.col >= 0 &&
    coord.col < BOARD_SIZE
  );
}

export function areAdjacent(a: Coord, b: Coord): boolean {
  if (!isValidCoord(a) || !isValidCoord(b)) return false;
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function swapTiles(board: Board, a: Coord, b: Coord): Board {
  const next = cloneBoard(board);
  const temp = next[a.row][a.col];
  next[a.row][a.col] = next[b.row][b.col];
  next[b.row][b.col] = temp;
  return next;
}

function randomTile(rng: () => number): TileType {
  const raw = Math.floor(rng() * TILE_TYPE_COUNT);
  return Math.max(0, Math.min(TILE_TYPE_COUNT - 1, raw)) as TileType;
}

/**
 * Finds all coordinates belonging to any horizontal or vertical run of 3+ identical tiles.
 */
export function findMatches(board: Board): Coord[] {
  const matched = new Set<string>();

  // Horizontal runs
  for (let r = 0; r < BOARD_SIZE; r++) {
    let runStart = 0;
    for (let c = 1; c <= BOARD_SIZE; c++) {
      if (c < BOARD_SIZE && board[r][c] === board[r][runStart]) {
        continue;
      }
      if (c - runStart >= 3) {
        for (let k = runStart; k < c; k++) {
          matched.add(`${r},${k}`);
        }
      }
      runStart = c;
    }
  }

  // Vertical runs
  for (let c = 0; c < BOARD_SIZE; c++) {
    let runStart = 0;
    for (let r = 1; r <= BOARD_SIZE; r++) {
      if (r < BOARD_SIZE && board[r][c] === board[runStart][c]) {
        continue;
      }
      if (r - runStart >= 3) {
        for (let k = runStart; k < r; k++) {
          matched.add(`${k},${c}`);
        }
      }
      runStart = r;
    }
  }

  return Array.from(matched).map((key) => {
    const [row, col] = key.split(',').map(Number);
    return { row, col };
  });
}

export function isValidMove(board: Board, a: Coord, b: Coord): boolean {
  if (!areAdjacent(a, b)) return false;
  if (board[a.row][a.col] === board[b.row][b.col]) return false;
  const swapped = swapTiles(board, a, b);
  return findMatches(swapped).length > 0;
}

export function findValidMoves(board: Board): MovePair[] {
  const moves: MovePair[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c + 1 < BOARD_SIZE && isValidMove(board, { row: r, col: c }, { row: r, col: c + 1 })) {
        moves.push({ a: { row: r, col: c }, b: { row: r, col: c + 1 } });
      }
      if (r + 1 < BOARD_SIZE && isValidMove(board, { row: r, col: c }, { row: r + 1, col: c })) {
        moves.push({ a: { row: r, col: c }, b: { row: r + 1, col: c } });
      }
    }
  }
  return moves;
}

export function hasValidMoves(board: Board): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c + 1 < BOARD_SIZE && isValidMove(board, { row: r, col: c }, { row: r, col: c + 1 })) {
        return true;
      }
      if (r + 1 < BOARD_SIZE && isValidMove(board, { row: r, col: c }, { row: r + 1, col: c })) {
        return true;
      }
    }
  }
  return false;
}

export function calculateStepScore(clearedCount: number, cascadeStep: number): number {
  if (clearedCount <= 0) return 0;
  const bonus = cascadeStep > 1 ? (cascadeStep - 1) * CASCADE_BONUS_STEP : 0;
  return clearedCount * POINTS_PER_TILE + bonus;
}

/**
 * Clears all current matches on the board, drops remaining tiles down, and spawns new tiles at the top.
 * Returns null when there are no matches on the board.
 */
export function applyCascadeStep(
  board: Board,
  cascadeStep = 1,
  rng: () => number = Math.random,
): CascadeStepResult | null {
  const cleared = findMatches(board);
  if (cleared.length === 0) return null;

  const clearedSet = new Set(cleared.map((coord) => `${coord.row},${coord.col}`));
  const nextBoard: Board = Array.from({ length: BOARD_SIZE }, () =>
    Array<TileType>(BOARD_SIZE).fill(0),
  );
  const drops: TileDrop[] = [];

  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeRow = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      if (!clearedSet.has(`${r},${c}`)) {
        const tile = board[r][c];
        nextBoard[writeRow][c] = tile;
        drops.push({
          fromRow: r,
          toRow: writeRow,
          col: c,
          type: tile,
          isNew: false,
        });
        writeRow -= 1;
      }
    }

    const emptyAbove = writeRow + 1;
    for (let r = writeRow; r >= 0; r--) {
      const tile = randomTile(rng);
      nextBoard[r][c] = tile;
      drops.push({
        fromRow: r - emptyAbove,
        toRow: r,
        col: c,
        type: tile,
        isNew: true,
      });
    }
  }

  return {
    cleared,
    clearedCount: cleared.length,
    scoreDelta: calculateStepScore(cleared.length, cascadeStep),
    nextBoard,
    drops,
  };
}

function buildDeterministicPlayableBoard(): Board {
  // Periodic pattern with no 3-in-a-row, plus one guaranteed valid swap at (0,0)<->(0,1)
  const board: Board = Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => ((r * 2 + c) % TILE_TYPE_COUNT) as TileType),
  );
  // Ensure (0,0) and (0,1) swap creates a vertical match in column 0 or horizontal match in row 0:
  // Pattern has row 0: 0,1,2,3,4,5,0,1 and row 1: 2,3,4,5,0,1,2,3 and row 2: 4,5,0,1,2,3,4,5
  // Set (0,1)=2, (1,0)=2, (2,0)=2 -> swapping (0,0) and (0,1) places 2 at (0,0), matching (1,0) & (2,0).
  board[0][1] = 2;
  board[1][0] = 2;
  board[2][0] = 2;
  // Make sure we didn't create a horizontal match on row 0 or vertical match on col 1
  board[0][2] = 3;
  board[0][3] = 4;
  return board;
}

function buildBoardWithoutMatches(rng: () => number): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () =>
    Array<TileType>(BOARD_SIZE).fill(0),
  );

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const forbidden = new Set<TileType>();
      if (c >= 2 && board[r][c - 1] === board[r][c - 2]) {
        forbidden.add(board[r][c - 1]);
      }
      if (r >= 2 && board[r - 1][c] === board[r - 2][c]) {
        forbidden.add(board[r - 1][c]);
      }
      const candidates: TileType[] = [];
      for (let t = 0; t < TILE_TYPE_COUNT; t++) {
        if (!forbidden.has(t as TileType)) {
          candidates.push(t as TileType);
        }
      }
      const pickIndex = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
      board[r][c] = candidates[Math.max(0, pickIndex)];
    }
  }
  return board;
}

/**
 * Creates a fresh 8x8 board with no immediate matches and at least one valid move.
 */
export function createInitialBoard(rng: () => number = Math.random): Board {
  for (let attempt = 0; attempt < 60; attempt++) {
    const board = buildBoardWithoutMatches(rng);
    if (findMatches(board).length === 0 && hasValidMoves(board)) {
      return board;
    }
  }
  return buildDeterministicPlayableBoard();
}

/**
 * Reshuffles tiles into a valid board with no immediate matches and at least one valid move.
 */
export function reshuffleBoard(board: Board, rng: () => number = Math.random): Board {
  const flat: TileType[] = board.flat();
  for (let attempt = 0; attempt < 40; attempt++) {
    const pool = [...flat];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const candidate: Board = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      candidate.push(pool.slice(r * BOARD_SIZE, (r + 1) * BOARD_SIZE));
    }
    if (findMatches(candidate).length === 0 && hasValidMoves(candidate)) {
      return candidate;
    }
  }
  return createInitialBoard(rng);
}

export function ensurePlayableBoard(
  board: Board,
  rng: () => number = Math.random,
): { board: Board; reshuffled: boolean } {
  if (hasValidMoves(board)) {
    return { board, reshuffled: false };
  }
  return { board: reshuffleBoard(board, rng), reshuffled: true };
}

export function resolveMove(
  board: Board,
  a: Coord,
  b: Coord,
  rng: () => number = Math.random,
): MoveResolution {
  if (!isValidMove(board, a, b)) {
    return {
      valid: false,
      steps: [],
      finalBoard: cloneBoard(board),
      totalCleared: 0,
      totalScore: 0,
      reshuffled: false,
    };
  }

  let working = swapTiles(board, a, b);
  const steps: CascadeStepResult[] = [];
  let totalCleared = 0;
  let totalScore = 0;
  let cascadeStep = 1;

  while (cascadeStep <= 50) {
    const step = applyCascadeStep(working, cascadeStep, rng);
    if (!step) break;
    steps.push(step);
    totalCleared += step.clearedCount;
    totalScore += step.scoreDelta;
    working = step.nextBoard;
    cascadeStep += 1;
  }

  const playable = ensurePlayableBoard(working, rng);
  return {
    valid: true,
    steps,
    finalBoard: playable.board,
    totalCleared,
    totalScore,
    reshuffled: playable.reshuffled,
  };
}
