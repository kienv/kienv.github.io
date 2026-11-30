export type MoodId = 'dawn' | 'day' | 'dusk' | 'night';
export type SceneSelection = MoodId | 'auto';
export type PanelId = 'notes' | 'embed' | 'timer' | 'breathe' | null;
export type BackgroundMode = 'scenes' | 'photos';
export type PhotoSource = 'curated' | 'nasa' | 'unsplash';
export type LegacyEffectType = 'Firefly' | 'Particle' | 'Star' | 'Bar' | 'Box';
export type SearchEngine = 'google' | 'duckduckgo' | 'bing' | 'brave';
export type MotionPreference = 'system' | 'reduce' | 'allow';
export type TempUnit = 'C' | 'F';

export interface MoodPalette {
  id: MoodId;
  label: string;
  greetingPrefix: string;
  sky: string;
  orbLeft: string;
  orbTop: string;
  orbLeftSm: string;
  orbTopSm: string;
  orbBg: string;
  orbGlow: string;
  orbGlowSm: string;
  ridgeFar: string;
  ridgeMid: string;
  ridgeNear: string;
  ridgeFront: string;
  mist: string;
  starsOpacity: number;
  shootOpacity: number;
  cloudOpacity: number;
  cloudColor: string;
  accent: string;
}

export interface GoalStep {
  id: string;
  text: string;
  done: boolean;
}

export interface CompletedGoalEntry {
  id: string;
  goal: string;
  date: string; // YYYY-MM-DD (local date)
}

export interface EmbedItem {
  id: string;
  name: string;
  html: string;
  keepRunning: boolean;
  type?: 'html' | 'youtube';
  youtubeId?: string;
}

export interface QuoteItem {
  text: string;
  author: string;
  genre?: string;
}

export interface PhotoBackgroundItem {
  id: string;
  url: string;
  description?: string;
  link?: string;
  author?: string;
  username?: string;
  location?: {
    name?: string | null;
  } | null;
  source?: PhotoSource;
}

export interface WeatherLocation {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

export interface WeatherSnapshot {
  temperatureC: number;
  highC: number | null;
  lowC: number | null;
  weatherCode: number;
  condition: string;
  fetchedAt: number; // epoch ms
  locationName: string;
}
