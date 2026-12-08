import type { PanelId, SceneSelection } from '@/types/onboard';

const VALID_SCENES: ReadonlySet<SceneSelection> = new Set(['auto', 'dawn', 'day', 'dusk', 'night']);
const VALID_PANELS: ReadonlySet<Exclude<PanelId, null>> = new Set([
  'notes',
  'embed',
  'timer',
  'breathe',
]);

export interface ShareConfig {
  sceneSelection: SceneSelection;
  showFocus: boolean;
  showQuote: boolean;
  activePanel: PanelId;
}

export type ParsedShareConfig = Partial<ShareConfig>;

/**
 * Encodes the active scene and enabled widgets into a URL hash string
 * such as `#scene=day&widgets=focus,notes,timer`.
 */
export function encodeShareHash(config: ShareConfig): string {
  const params = new URLSearchParams();
  params.set('scene', config.sceneSelection);

  const widgets: string[] = [];
  if (config.showFocus) widgets.push('focus');
  if (config.showQuote) widgets.push('quote');
  if (config.activePanel) widgets.push(config.activePanel);

  params.set('widgets', widgets.length > 0 ? widgets.join(',') : 'none');
  return `#${params.toString().replace(/%2C/gi, ',')}`;
}

/**
 * Parses a URL hash (e.g. `#scene=day&widgets=focus,notes,timer`) into
 * partial dashboard settings. Returns null when no recognized share params exist.
 */
export function parseShareHash(hash: string): ParsedShareConfig | null {
  const raw = hash.trim().replace(/^#/, '');
  if (!raw) return null;

  const params = new URLSearchParams(raw);
  const result: ParsedShareConfig = {};
  let hasAny = false;

  const scene = params.get('scene')?.trim().toLowerCase();
  if (scene && VALID_SCENES.has(scene as SceneSelection)) {
    result.sceneSelection = scene as SceneSelection;
    hasAny = true;
  }

  if (params.has('widgets')) {
    const rawWidgets = (params.get('widgets') ?? '').trim().toLowerCase();
    hasAny = true;
    if (!rawWidgets || rawWidgets === 'none') {
      result.showFocus = false;
      result.showQuote = false;
      result.activePanel = null;
    } else {
      const tokens = rawWidgets
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      result.showFocus = tokens.includes('focus');
      result.showQuote = tokens.includes('quote');
      const panelToken = tokens.find((t) => VALID_PANELS.has(t as Exclude<PanelId, null>));
      result.activePanel = (panelToken as Exclude<PanelId, null> | undefined) ?? null;
    }
  }

  return hasAny ? result : null;
}

export function buildShareUrl(config: ShareConfig, currentHref: string): string {
  const hash = encodeShareHash(config);
  const url = new URL(currentHref);
  url.hash = hash;
  return url.toString();
}
