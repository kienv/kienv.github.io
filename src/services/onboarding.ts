import { writeStorage } from '@/composables/useLocalStorage';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import { toLocalIsoDate } from '@/stores/goal';
import type { EmbedItem, GoalStep } from '@/types/onboard';

const DEMO_NOTE_TEXT =
  'Welcome to Onboard!\n\nUse this space for quick thoughts, meeting notes, or links. You can switch to the rich editor anytime.';

const DEMO_NOTE_HTML =
  '<p>Welcome to Onboard!</p><p>Use this space for quick thoughts, meeting notes, or links. You can switch to the rich editor anytime.</p>';

const DEMO_EMBED_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 16px;
        box-sizing: border-box;
        font-family: system-ui, -apple-system, sans-serif;
        color: #f6f7ff;
        background: radial-gradient(circle at top left, rgba(255, 191, 148, 0.25), rgba(16, 20, 48, 0.92));
      }
      .card {
        max-width: 300px;
        text-align: center;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 16px;
        letter-spacing: 0.04em;
      }
      p {
        margin: 0;
        font-size: 13px;
        line-height: 1.5;
        opacity: 0.88;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Sample embed</h1>
      <p>Keep a YouTube video, timer, or custom HTML widget right inside Onboard. Use + above to add your own.</p>
    </div>
  </body>
</html>`;

export function hasCompletedOnboarding(storage: Storage = window.localStorage): boolean {
  try {
    return Boolean(storage.getItem(STORAGE_KEYS.onboarded));
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(storage: Storage = window.localStorage): void {
  try {
    storage.setItem(STORAGE_KEYS.onboarded, '1');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Seeds sample dashboard data once on a fresh profile so first-time visitors
 * see how Focus, Notes, and Embeds work before customizing.
 */
export function seedFirstVisitDemoData(
  storage: Storage = window.localStorage,
  now: Date = new Date(),
): boolean {
  try {
    if (storage.getItem(STORAGE_KEYS.onboarded) || storage.getItem(STORAGE_KEYS.demoSeeded)) {
      return false;
    }

    const hasExistingUserData =
      Boolean(storage.getItem(STORAGE_KEYS.goal)) ||
      Boolean(storage.getItem(STORAGE_KEYS.notes)) ||
      Boolean(storage.getItem(STORAGE_KEYS.embeds));

    storage.setItem(STORAGE_KEYS.demoSeeded, '1');
    if (hasExistingUserData) {
      return false;
    }

    const demoSteps: GoalStep[] = [
      { id: 'demo-step-1', text: 'Gather key metrics and highlights', done: true },
      { id: 'demo-step-2', text: 'Draft executive summary', done: false },
      { id: 'demo-step-3', text: 'Review numbers with the team', done: false },
    ];

    writeStorage(
      STORAGE_KEYS.goal,
      {
        goal: 'Finish the quarterly report',
        goalDone: false,
        currentCompletionId: null,
        steps: demoSteps,
        history: [],
        goalDate: toLocalIsoDate(now),
        carryOverDismissedForDate: null,
      },
      2,
    );

    writeStorage(
      STORAGE_KEYS.notes,
      {
        text: DEMO_NOTE_TEXT,
        richHtml: DEMO_NOTE_HTML,
        mode: 'plain',
      },
      2,
    );

    const demoEmbeds: EmbedItem[] = [
      {
        id: 'demo-embed-1',
        name: 'Welcome widget',
        html: DEMO_EMBED_HTML,
        keepRunning: false,
        type: 'html',
      },
    ];

    writeStorage(
      STORAGE_KEYS.embeds,
      {
        items: demoEmbeds,
        activeIndex: 0,
      },
      2,
    );

    return true;
  } catch {
    return false;
  }
}
