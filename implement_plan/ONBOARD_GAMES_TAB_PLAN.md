# Onboard — Games tab plan (relaxing mini-games)

Handoff doc for an AI coding agent. Goal: add a "Games" tab to the dock with one relaxing match-3 game, so a stressed user can take a short, low-pressure break without leaving Onboard — and come back to work easily.

## 1. What this app is

- **Name:** Onboard. **Live site:** https://kienv.github.io/
- **Repo:** https://github.com/kienv/kienv.github.io (public, MIT, `master` branch)
- **Stack:** Vue 3 + Vite + Pinia + TypeScript; Vitest; ESLint + Prettier.
  Build: `npm ci && npm run build` → `dist/`; pushes to `master` auto-deploy to GitHub Pages via `.github/workflows/deploy.yml`.
- **Data:** local-first. Goals, steps, notes, embeds, favourites and preferences live in `localStorage` under `onboard:v2:*` keys.
  Firebase Auth/Firestore sync is **currently NOT configured in the deployed site** (the Google sign-in section in `src/components/SettingsDrawer.vue` is hidden behind `v-if="cloudSync.isConfigured"`). Do not add any Firebase dependency for this feature.
- **No analytics or tracking scripts.**
- **Relevant code:** `src/components/Dock.vue` (bottom dock), `src/App.vue` (shell, intro, footer), `src/stores/settings.ts` (widget toggles, `applyShareConfig()`), `src/services/onboarding.ts` and `src/services/shareLink.ts` (patterns to follow for small services), `src/migrations/` (storage migration pattern), `tests/` (Vitest specs, e.g. `tests/shareAndGreeting.spec.ts`).
- **Context:** the first-100-users plan (`implement_plan/Onboard.md`) was implemented by another agent in PR #21 (merged 8 Dec 2026): tagline, 3-step onboarding tour, seed demo data, share link with URL hash, footer/About, SEO tags, greeting-from-time, Buddy trick, notes label, fireflies/Breathe/Timer polish, mobile dock scrolling, streak + carry-over, keyboard shortcuts. Do not undo or duplicate that work. If a task here touches the same files (`Dock.vue`, `App.vue`, the settings store), read the current code first.
- **Read `implement_plan/` in the repo first** and reconcile with `ONBOARD_REDESIGN_PLAN_NEW.md` and `Onboard.md` if anything conflicts.

## 2. The feature (owner's brief, 8 Dec 2026)

- A **"Games" tab in the bottom dock** — a new dock entry, alongside the existing dock buttons.
- **One game to start: a relaxing match-3**, Candy Crush-like in feel but deliberately low-pressure: no timer, no lives, no fail state, no ads, no paywalls. Swap adjacent tiles, match 3+, gentle cascades. Soft colours, calm feel, matching Onboard's aesthetic.
- **Short sessions:** 3–5 minutes, pick up and put down. A clear **"Back to work"** way out.
- **State persistence (explicit owner requirement):** the in-progress game must survive closing the tab or browser — save the board, score and moves to `localStorage` and restore exactly on reopen, so a game is never lost.
- **Must not slow the app down:** lazy-load the game code so the dashboard's first load is unaffected.

## 3. Implementation tasks (in priority order)

### P0 — Games tab shell

- **3.1 Add a "Games" entry to `src/components/Dock.vue`:** icon + label, keyboard accessible, ≥ 44px touch target. Opens a Games panel/view; closing it returns to the dashboard. The dock already scrolls horizontally on ≤ 640px — keep that behaviour; the extra button must not cause overflow at 360px.
- **3.2 Game registry:** a small registry (e.g. `src/games/index.ts`) listing available games as `{ id, name, component, icon }`, so a second game can be added later without touching the dock. Ship with one game only.
- **3.3 Lazy loading:** load the game component via dynamic `import()` only when the Games tab is first opened. Compare build output before/after — the dashboard's initial bundle must not grow materially.
- **Acceptance:** Games appears in the dock; opening it loads the game on demand; closing returns to the dashboard; no new console errors; build passes.

### P0 — Match-3 game (relaxing)

- **3.4 Board:** 8×8 grid, 5–6 tile types that differ by **shape as well as colour** (colour-blind friendly). Click/tap or drag to swap adjacent tiles; only swaps that create a match are kept, others swap back.
- **3.5 Matching & cascades:** match 3+ clears tiles, tiles fall, new tiles drop in; chain reactions allowed. Score: 10 points per tile cleared, +bonus per cascade step. No timer, no move limit, no fail state. A "New game" button starts a fresh board; guarantee at least one possible move at all times — if no moves remain, reshuffle the board automatically (and say so briefly).
- **3.6 Feel:** gentle animations with CSS transforms; honour `prefers-reduced-motion` (instant swaps, no cascade animation). Sound off by default, with a mute toggle; never autoplay audio. No flashing, no "you failed" states, no streak-shaming.
- **3.7 "Back to work":** a visible button in the game header ("Back to focus →") that closes the Games tab and returns to the dashboard. Optional gentle nudge after ~5 minutes of continuous play ("Your focus is waiting whenever you're ready") — informational only, never blocks play.
- **Acceptance:** fully playable with mouse, touch and keyboard (arrow keys + Enter to select/swap); never a dead-end board; reduced-motion mode works.

### P0 — State persistence

- **3.8 Persist after every move (debounced, ≤ 300ms):** board, score, moves, best score, games played, last-played timestamp, under `onboard:v2:games:match3`. Follow the repo's existing storage patterns (Pinia stores in `src/stores/`, migration pattern in `src/migrations/`). Restore exactly on reopen — same board, same score.
- **3.9 Version the saved state** (e.g. `{ version: 1, ... }`) so future game changes can migrate or safely discard stale saves. A corrupt or missing save starts a fresh board — never crash.
- **3.10 Reset:** Settings → Reset must clear game saves like everything else; also add a "Reset game" control inside the Games tab.
- **Acceptance:** reload mid-game → same board and score; close the browser and reopen → same; corrupt `localStorage` value → fresh board, no crash; Reset clears it.

### P1 — Polish

- **3.11 Scene-aware styling:** the game panel should look right in all scenes (Dawn / Day / Dusk / Night) — either adapt to the current scene or use a neutral calm palette that works everywhere.
- **3.12 Stats:** a small, calm stats row — best score, games played, total matches. No leaderboards, no social prompts.
- **3.13 Mobile:** board scales to 360px width, tiles keep ≥ 44px touch targets, no horizontal overflow.
- **3.14 Tests:** put the game logic in a pure TS module (e.g. `src/games/match3/logic.ts`) separate from the Vue component, and add Vitest specs in `tests/` covering match detection, cascades, no-moves detection, and save/restore.
- **Acceptance:** tests pass; verified at 360px and 768px; no layout overflow.

### P2 — Later (do not build now)

- A second game (e.g. a calm memory-match) via the registry; optional sync of best scores only if/when Firebase is configured; a gentle daily challenge. None of these in this plan.

## 4. Definition of done

- `npm run build` passes (typecheck + build), `npm test` passes, no new lint errors.
- Fresh-profile check: Games tab in the dock; game plays; reload restores the board; Reset clears it; "Back to focus" returns to the dashboard; first load not slowed (compare build output); no overflow at 360px.
- Deployed to GitHub Pages via the existing workflow; verify the live site.

## 5. Notes for the implementing agent

- Do not redesign Onboard — polish, don't redesign. Match the calm visual style (serif clock, layered scenes).
- Keep everything local-first by default; no Firebase, no analytics, no tracking, no ads.
- Keep `prefers-reduced-motion` support and keyboard navigation working.
- Read `implement_plan/` in the repo first and reconcile with `ONBOARD_REDESIGN_PLAN_NEW.md` and `Onboard.md` if anything conflicts.
