import { computed } from 'vue';
import type { MoodId, MoodPalette, SceneSelection } from '@/types/onboard';

export const MOOD_ORDER: MoodId[] = ['dawn', 'day', 'dusk', 'night'];

export const MOOD_PALETTES: Record<MoodId, MoodPalette> = {
  dawn: {
    id: 'dawn',
    label: 'Dawn',
    greetingPrefix: 'Good morning',
    sky: 'linear-gradient(180deg,#2a2860 0%,#6c4d9a 38%,#d98aa0 68%,#ffbd8c 100%)',
    orbLeft: '68%',
    orbTop: '60%',
    orbLeftSm: '72%',
    orbTopSm: '58%',
    orbBg: 'radial-gradient(circle,#fff1d2 0%,#ffd7a3 55%,#ffb98a 100%)',
    orbGlow: '0 0 140px 60px rgba(255,190,140,.55)',
    orbGlowSm: '0 0 110px 44px rgba(255,190,140,.55)',
    ridgeFar: '#7a5a9c',
    ridgeMid: '#52407f',
    ridgeNear: '#31295a',
    ridgeFront: '#181532',
    mist: 'rgba(255,190,150,.22)',
    starsOpacity: 0.35,
    shootOpacity: 0.25,
    cloudOpacity: 0.55,
    cloudColor: '#ffd9d0',
    accent: '#ffbf94',
  },
  day: {
    id: 'day',
    label: 'Day',
    greetingPrefix: 'Good day',
    sky: 'linear-gradient(180deg,#1b4f94 0%,#3f84c6 45%,#8dc3e6 78%,#cfe8f3 100%)',
    orbLeft: '74%',
    orbTop: '18%',
    orbLeftSm: '78%',
    orbTopSm: '14%',
    orbBg: 'radial-gradient(circle,#fffbe6 0%,#fff0b0 60%,#ffe58a 100%)',
    orbGlow: '0 0 120px 50px rgba(255,244,190,.5)',
    orbGlowSm: '0 0 90px 36px rgba(255,244,190,.5)',
    ridgeFar: '#6a9bb8',
    ridgeMid: '#437a93',
    ridgeNear: '#2a5a70',
    ridgeFront: '#153644',
    mist: 'rgba(220,240,250,.25)',
    starsOpacity: 0,
    shootOpacity: 0,
    cloudOpacity: 0.9,
    cloudColor: '#ffffff',
    accent: '#ffe28a',
  },
  dusk: {
    id: 'dusk',
    label: 'Dusk',
    greetingPrefix: 'Good evening',
    sky: 'linear-gradient(180deg,#1a1c4a 0%,#5b3a85 36%,#d4607f 66%,#ffb06a 100%)',
    orbLeft: '64%',
    orbTop: '58%',
    orbLeftSm: '74%',
    orbTopSm: '60%',
    orbBg: 'radial-gradient(circle,#fff0cf 0%,#ffc98a 55%,#ff9b6b 100%)',
    orbGlow: '0 0 150px 70px rgba(255,150,110,.5)',
    orbGlowSm: '0 0 120px 50px rgba(255,150,110,.5)',
    ridgeFar: '#7c4a86',
    ridgeMid: '#4f356f',
    ridgeNear: '#2c2250',
    ridgeFront: '#151230',
    mist: 'rgba(255,150,120,.2)',
    starsOpacity: 0.5,
    shootOpacity: 0.5,
    cloudOpacity: 0.5,
    cloudColor: '#ffb5c4',
    accent: '#ffb26b',
  },
  night: {
    id: 'night',
    label: 'Night',
    greetingPrefix: 'Still up?',
    sky: 'linear-gradient(180deg,#050816 0%,#10173d 45%,#243368 100%)',
    orbLeft: '78%',
    orbTop: '16%',
    orbLeftSm: '80%',
    orbTopSm: '12%',
    orbBg: 'radial-gradient(circle,#ffffff 0%,#e6ecff 60%,#c4d0ff 100%)',
    orbGlow: '0 0 100px 40px rgba(170,190,255,.35)',
    orbGlowSm: '0 0 80px 30px rgba(170,190,255,.35)',
    ridgeFar: '#2a3668',
    ridgeMid: '#1c2552',
    ridgeNear: '#111844',
    ridgeFront: '#080b22',
    mist: 'rgba(120,140,220,.14)',
    starsOpacity: 1,
    shootOpacity: 1,
    cloudOpacity: 0.16,
    cloudColor: '#8a9ad8',
    accent: '#a9bcff',
  },
};

export function resolveMoodFromTime(date: Date): MoodId {
  const hour = date.getHours();
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 16) return 'day';
  if (hour >= 16 && hour < 19) return 'dusk';
  return 'night';
}

export function formatGreeting(moodId: MoodId, userName: string): string {
  const trimmed = userName.trim();
  const base = MOOD_PALETTES[moodId].greetingPrefix;
  if (!trimmed) return base;
  if (moodId === 'night') return `Still up, ${trimmed}?`;
  return `${base}, ${trimmed}`;
}

/**
 * Formats greeting from local time of day (morning / afternoon / evening / night),
 * independent of whichever visual scene is selected.
 */
export function formatGreetingForTime(date: Date, userName: string): string {
  const hour = date.getHours();
  const trimmed = userName.trim();

  if (hour >= 5 && hour < 12) {
    return trimmed ? `Good morning, ${trimmed}` : 'Good morning';
  }
  if (hour >= 12 && hour < 17) {
    return trimmed ? `Good afternoon, ${trimmed}` : 'Good afternoon';
  }
  if (hour >= 17 && hour < 21) {
    return trimmed ? `Good evening, ${trimmed}` : 'Good evening';
  }
  return trimmed ? `Still up, ${trimmed}?` : 'Still up?';
}

export function useMood(selection: () => SceneSelection, now: () => Date) {
  const activeMoodId = computed<MoodId>(() => {
    const sel = selection();
    return sel === 'auto' ? resolveMoodFromTime(now()) : sel;
  });

  const palette = computed<MoodPalette>(() => MOOD_PALETTES[activeMoodId.value]);

  const cssVars = computed<Record<string, string>>(() => ({
    '--accent': palette.value.accent,
    '--ridge-far': palette.value.ridgeFar,
    '--ridge-mid': palette.value.ridgeMid,
    '--ridge-near': palette.value.ridgeNear,
    '--ridge-front': palette.value.ridgeFront,
    '--mist': palette.value.mist,
  }));

  return { activeMoodId, palette, cssVars };
}
