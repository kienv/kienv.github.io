# Onboard — Owner review, 10 Dec 2026 (report for the implementing agent)

Handoff doc for an AI coding agent. The owner (Kien) reviewed the live site and gave new
feedback. This doc records what was verified against the live site and the repo, what the
previous plans already cover, and the new tasks to implement.

## 1. What this app is

- **Name:** Onboard. **Live site:** https://kienv.github.io/
- **Repo:** https://github.com/kienv/kienv.github.io (public, MIT, `master` branch)
- **Stack:** Vue 3 + Vite + Pinia + TypeScript; Vitest; ESLint + Prettier.
  Build: `npm ci && npm run build` → `dist/`; pushes to `master` auto-deploy to GitHub Pages.
- **Data:** local-first in `localStorage` under `onboard:v2:*`. Firebase sync is NOT configured;
  the Google sign-in section is hidden behind `v-if="cloudSync.isConfigured"`. Do not add any
  Firebase dependency for this work.
- **No analytics or tracking scripts.**
- **Prior plans (read first, do not undo):**
  - `implement_plan/Onboard.md` — first-100-users plan (implemented in PR #21, merged 8 Dec 2026).
  - `implement_plan/ONBOARD_GAMES_TAB_PLAN.md` — Games tab plan (implemented 8 Dec 2026,
    commit `e059ec3`, "Add lazy-loaded Games tab with relaxing Match-3 game").
  - If anything here conflicts with `implement_plan/`, read that directory first and reconcile.

## 2. How this report was verified (10 Dec 2026)

- Live inspection of https://kienv.github.io/ in a 540 × 1170 viewport (mobile-sized),
  10 Dec 2026 09:26–09:27 ACDT. Nothing on the site was changed, except one test match-3
  swap (local only) and toggling the Timer widget on and back off.
- Repo read at HEAD `e059ec3` (master), including `src/components/RestReminderCountdown.vue`,
  `src/components/SettingsDrawer.vue`, `src/components/GamesOverlay.vue`,
  `src/games/match3/*`, `src/stores/settings.ts`, `src/components/ClockDisplay.vue`.
- Baseline check in a clean clone: `npm ci && npm run build` passes; `npm test` passes —
  **75 tests in 14 files** (60 at PR #21 + 15 new match-3 / Games-tab specs).

## 3. Conformance check: previous plans vs what is actually live

### 3.1 First-100-users plan (PR #21) — confirmed present

Tagline under the clock ("Your calm start to the day — focus, notes and time in one place.");
3-step onboarding tour overlay ("Welcome to Onboard", shown once via `onboard:v2:onboarded`,
"Replay intro" exists); seed demo data on first visit (sample focus "Finish the quarterly
report" with 3 steps, 1 done); greeting from local time of day (live: "GOOD MORNING" at
09:27 AM); share control in the dock with URL-hash restore (`applyShareConfig` in
`src/stores/settings.ts`); sign-in hidden when Firebase is unconfigured; Timer custom-duration
input alongside presets; streak + carry-over code present; keyboard shortcuts (`?` opens the
shortcuts modal); dock scrolls horizontally on small screens.

### 3.2 First-100-users plan — still open (NOT part of this report's tasks)

- Chrome Web Store publishing (needs a store account + listing assets) — unchanged.
- Explicit 360px-width no-overflow verification — the live check in this report used a
  540px-wide viewport; 360px is still unverified.

### 3.3 Games-tab plan — confirmed implemented

- Games entry in the dock (grid icon, between Breathe and Fireflies); game registry
  (`src/games/index.ts`); lazy loading (`defineAsyncComponent` for `GamesOverlay.vue`,
  dynamic `import()` for `Match3Game.vue`).
- Match-3 "Calm Match": 8×8 board, 6 tile types that differ by shape and colour (Sun, Moon,
  Leaf, Raindrop, Spark, Blossom); swap adjacent tiles, match 3+ clears with cascades;
  score 10 points per tile (verified live: one 3-tile match → Score 30, Moves 1, Matches 1);
  no timer, no move limit, no fail state; "New game" and "Reset game" buttons; stats row
  (Best / Games / Matches); sound off by default with a toggle; keyboard play (arrow keys +
  Enter, tiles focusable); `prefers-reduced-motion` support (transitions disabled);
  no-moves reshuffle in `src/games/match3/logic.ts`.
- State persistence: save under `onboard:v2:games:match3`, versioned (`MATCH3_SAVE_VERSION = 1`,
  corrupt or wrong-version saves are discarded safely), persisted debounced ≤ 300ms after
  each move; covered by `tests/match3.spec.ts` (save/restore specs).
- "Back to focus →" button in the Games dialog header (`src/components/GamesOverlay.vue`),
  plus the same button in the gentle 5-minute nudge ("Your focus is waiting whenever you're
  ready.", `NUDGE_DELAY_MS = 5 * 60 * 1000`).
- **Not re-verified in this pass:** reload-mid-game restore on the live site (code + tests
  cover it, but the live reload was not tested); board scaling at exactly 360px.

## 4. New owner feedback (10 Dec 2026) — tasks to implement

### Task A — Clock is too big; it crowds Today Focus (P0)

**Verified:** the clock digits use `font-size: clamp(120px, 14.5vw, 208px)`
(`src/components/ClockDisplay.vue`; mobile rule `clamp(72px, 24vw, 112px)`). At a 540px-wide
viewport the whole clock block ("GOOD MORNING" + time + tagline + date/city row) is ~290px,
about a quarter of the viewport, and the Today Focus card starts about halfway down the
screen. With only the default 3 steps, the card already overflows the fold: its
"1 of 3 steps" progress bar sits at the very bottom, partly covered by the dock, and the
quote below it is off-screen. A longer focus list forces even more scrolling.
**Related find:** long step titles are cut off on one line with an ellipsis
("Finish the quarterly repor…") instead of wrapping.
**Do:**
- Reduce the clock size (digits + surrounding block) so that, with the default 3-step
  focus, the Today Focus card's progress bar and the quote below it are visible without
  scrolling at a 540 × 1170 viewport. Keep the clock legible and the calm look — smaller,
  not cramped.
- Let step titles wrap (up to 2 lines) instead of single-line ellipsis truncation.
**Acceptance:** at 540 × 1170, default 3-step focus: clock + full Today Focus card +
progress bar + quote visible with no scrolling (dock excluded); a 6-step focus list still
shows at least the first 3 steps and the progress bar without scrolling; no regression at
desktop width; step titles wrap instead of truncating.

### Task B — The "next rest" pill must be tappable and open rest settings (P0)

**Verified:** the pill is `src/components/RestReminderCountdown.vue`, rendered in `App.vue`
only when the rest reminder is enabled (`breakReminderEnabled && breakReminderNextAt !== null`).
It shows "Next rest in MM:SS" with a clock icon, top-right, with calm/soon/urgent tone
colours. It is a plain `<div role="timer">` — **not a button, not clickable**. Today the
only route to rest settings is Settings gear → scroll down to "Widgets & Timer" — several
taps away. (In the default state the reminder is off, so there is no pill at all; the owner
saw it with the reminder enabled.)
**Current rest model** (`src/stores/settings.ts`): `breakReminderEnabled` (default off),
`breakReminderMinutes` (default 60, 1–1440), `breakReminderNotifications`,
`breakReminderNextAt` (timestamp, reset to now + interval whenever the interval changes).
Settings offers only an on/off checkbox, an interval-in-minutes input and a notifications
toggle. **There is no control to set or change the next rest time directly** — only the
interval, which restarts the countdown from now.
**Do:**
- Make the "Next rest in …" pill a real button (keyboard accessible, ≥ 44px touch target).
  One tap opens the rest settings directly.
- In the rest settings, add a way to change the next rest time itself (set/reschedule
  "next rest at …"), in addition to the existing on/off switch and interval. Changing the
  next rest time must update the pill's countdown immediately.
- Keep the pill's tone colours and the existing reminder behaviour (in-app + optional
  browser notifications).
**Acceptance:** with the reminder on, one tap on the pill opens the rest settings; from
there the owner can turn the reminder on/off, change the interval, and change the next
rest time; the pill updates immediately; with the reminder off, no pill is shown (unchanged).

### Task C — Merge rest settings into the Timer tab: one Timer place for Focus + Next Rest (P0)

**Verified:** the dock "Timer" is a widget toggle, not a full tab. When switched on, a
"Focus timer" panel appears in the lower "Inspiration and tools" section, below the quote —
below the fold, reached only by scrolling past Today Focus and the quote. Its entire
contents: "Session length" presets (15 / 25 / 50 min), a custom-minutes field with a "Set"
button, a large "25:00" display, "Start" and "Reset" buttons, and the hint "Pick a length,
then press start." It has no rest controls, no next-rest countdown, no break interval, and
no link to the rest setting. The owner's wife suggested merging: one shared Timer place
serving both the focus timer and the next rest.
**Do:**
- Extend the Timer panel so it has two sections: **Focus timer** (existing behaviour,
  unchanged) and **Next rest** (on/off, interval, next-rest time, and the live next-rest
  countdown — the same controls as Task B).
- Tapping the top-right "Next rest in …" pill opens/scrolls to the Timer panel's Next rest
  section (this is the one-tap path from Task B; the Settings drawer copy can stay as a
  second route, but the Timer panel is the primary one).
- Reuse the existing panel pattern (presets + custom value + Start/Reset, one countdown
  display per section). Keep the panel compact and calm.
**Acceptance:** one Timer panel shows both a focus countdown and a next-rest countdown;
all rest controls (on/off, interval, next-rest time) are changeable there; tapping the pill
lands on the rest section; focus-timer behaviour is unchanged; the panel still fits its
place in the layout without new overflow at 540px width.

### Task D — Make the match-3 game smoother, and add levels + per-level targets (P1)

**Verified:** the game is present and playable ("Calm Match", 8×8, 6 tile types). One test
swap responded immediately with no visible stutter, but smoothness was **not** measured
frame-by-frame, and the owner perceives it as not smooth enough. Current animation:
CSS `transform` transitions, 210ms `cubic-bezier(0.22, 1, 0.36, 1)` on tiles and 150ms
ease on tile faces (`src/games/match3/Match3Game.vue`); `translate3d` positioning.
**Verified missing:** there are no levels (no level number anywhere), no per-level targets
or goals, no move limit, no timer, no win/lose state — endless play only. "Reset game"
and "New game" buttons already exist — do not add another reset.
**Owner feedback added after the first draft (same review, 10 Dec 2026):** dragging a tile
does not feel smooth, and there are no effects at all when a level is won.
**Do:**
- Profile the game animations on a real device/browser and smooth them: keep movement
  transform-only (no layout thrash), consistent easing, no dropped frames on swap/cascade/
  refill. Fix whatever the profile shows; do not just change the duration numbers blindly.
  Keep `prefers-reduced-motion` behaviour (instant swaps, no cascade animation).
- Add **levels** with **per-level targets/goals** (e.g. reach a target score, or clear a
  target number of a tile type, within a move budget the level defines). Show the current
  level and the level target clearly in the game header. Completing a level advances to the
  next one with a calm, non-blocking message.
- Add smooth **drag-and-drop animation**: when the owner drags a tile, the tile follows
  the pointer/finger smoothly (transform-only, no lag), and on release it drops/animates
  into its new place, flowing into the swap/cascade animation. If drag is not yet
  implemented, add it alongside the existing click/keyboard swap — do not remove those.
- Add **win / level-complete celebration effects**: when a level target is reached, show
  celebratory effects (e.g. gentle confetti or a tile sparkle/burst, plus an animated win
  message) so the win feels exciting. Keep the effects tasteful and in line with the calm
  style — joyful, not loud — and respect `prefers-reduced-motion` (no flashing effects,
  keep a calm static message instead).
- Hard constraint from the original brief, unchanged: **no fail state, no timer, no lives,
  no ads, no paywalls.** A level target is a goal to reach, never a "you failed" screen —
  if the target is not reached, play simply continues (endless calm play stays available).
  Keep the existing "Reset game" and "New game" buttons and the stats row.
**Acceptance:** animations feel smooth on a real device (no visible jank on swap/cascade/
refill); dragging a tile is smooth — the tile follows the pointer/finger and the drop
animates into place; levels exist with a visible level number and target; reaching a target
advances the level and shows celebration effects; no fail state, timer, lives or ads were
introduced; existing persistence still works (board/score/moves survive reload, including
mid-level); tests added for level progression and target detection.

## 5. Definition of done for this report

- `npm run build` passes (typecheck + build), `npm test` passes (currently 75 tests in
  14 files — add specs for the new behaviour: pill tap → settings, next-rest time change,
  Timer panel rest section, level progression/targets), no new lint errors.
- Manual checks on the live site after deploy: Task A at 540 × 1170 and desktop; Tasks B–C
  with the reminder on and off; Task D played through at least one level; reload mid-game
  restores the board; no overflow at 360px (still outstanding from the earlier plan — check
  it while here).
- Deployed to GitHub Pages via the existing workflow; verify the live site.

## 6. Notes for the implementing agent

- Do not redesign Onboard — polish, don't redesign. Match the calm visual style (serif
  clock, layered scenes).
- Keep everything local-first by default; no Firebase, no analytics, no tracking, no ads.
- Keep `prefers-reduced-motion` support and keyboard navigation working.
- Do not break the PR #21 features (§3.1) or the Games plan features (§3.3) — this report
  adds to them.
- The owner's words for the rest work: the next-rest pill should show its settings "easily"
  in one tap, and the Timer tab should serve both the focus timer and the next rest.
