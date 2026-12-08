import type { AsyncComponentLoader } from 'vue';

export interface GameEntry {
  id: string;
  name: string;
  subtitle: string;
  /** Two SVG path strings rendered in a 24x24 viewBox */
  icon: [string, string];
  component: AsyncComponentLoader;
}

export const GAMES: readonly GameEntry[] = [
  {
    id: 'match3',
    name: 'Calm Match',
    subtitle: 'Swap adjacent tiles · No timer, no pressure',
    icon: [
      'M4 5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm9 0a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5Z',
      'M4 14a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Zm12.5-1l3.5 3.5-3.5 3.5-3.5-3.5 3.5-3.5Z',
    ],
    component: () => import('@/games/match3/Match3Game.vue'),
  },
];

export function getGameById(id: string): GameEntry | undefined {
  return GAMES.find((game) => game.id === id);
}
