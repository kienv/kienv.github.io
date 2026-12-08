# Onboard — Plan to reach the first 100 users

Handoff doc for an AI coding agent. Goal: fix the first-run experience, make the app shareable and installable, and get the first 100 real users.

## 1. What this app is

- **Name:** Onboard. **Live site:** https://kienv.github.io/
- **Repo:** https://github.com/kienv/kienv.github.io (public, MIT, `master` branch)
- **One-liner:** "A calm, time-aware start-of-day dashboard and Chrome New Tab extension."
- **Stack:** Vue 3 + Vite + Pinia + TypeScript; DOMPurify, Tiptap (rich text); Vitest; ESLint + Prettier.
  Build: `npm ci && npm run build` → `dist/`; pushes to `master` auto-deploy to GitHub Pages via `.github/workflows/deploy.yml`.
- **Data:** local-first. Goals, steps, notes, embeds, favourites and preferences live in `localStorage` under `onboard:v2:*` keys.
  Optional Google sign-in + sync via Firebase Auth + Cloud Firestore is **currently NOT configured in the deployed site**, so sign-in is disabled. Setup is documented in the repo README: create a Firebase project, enable Google in Authentication, create a Firestore database, deploy `firestore.rules`, copy `.env.example` to `.env.local`, set the five `VITE_*` values as repo Actions variables, add the site domain and `localhost` to Firebase authorized domains; for the extension also set `VITE_CHROME_EXTENSION_ID` and authorize `chrome-extension://<ID>`.
- **No analytics or tracking scripts.**
- **Features:** time-aware layered scenes (Dawn / Day / Dusk / Night / Auto) with parallax; photo backgrounds (curated collection, NASA APOD, or user Unsplash API key); clock 12/24h + greeting; weather via Open-Meteo (city search or geolocation only on user action, 15-min cache); Today's focus (goal + steps + progress bar + confetti + streak); quotes (favourites, auto-rotate); Notes (plain + rich text); focus Timer (15 / 25 / 50 min presets, alarm sounds); Breathe (4s inhale / 4s exhale); sandboxed Embed widget (iframe any URL); Buddy mascot with quips + "Play a trick"; fireflies; Settings (appearance, sync, widget toggles, Export / Import JSON, Reset).
- **A Chrome extension (Manifest V3, new-tab override) already exists in the repo** — installable today via "Load unpacked" from `dist/` — but it is **not published on the Chrome Web Store**.

## 2. Problems found (first-time-visitor review, 7 Dec 2026, desktop)

1. **No statement of purpose:** no tagline, About, Help or tour. A first-time visitor must guess what the app is for.
2. **Empty first run:** no focus, no notes, no embeds, no weather city, 0-day streak. Only a rotating quote is pre-filled. The dashboard looks unfinished.
3. **Greeting follows the scene, not the time:** at 10:08 AM with the default Dusk scene it said "GOOD EVENING". Auto mode picked Day correctly, so the bug is the greeting being derived from the scene.
4. **No way to share:** no share button / copy-link; the URL carries no state (scene and settings are not encoded); no footer, About, contact or source link anywhere.
5. **Dead sign-in:** "Continue with Google" is disabled ("Firebase is not configured"); data lives only in localStorage — clearing browser data loses everything.
6. **Confusing controls:** the dock "Scene" button opens no panel (duplicates the top scene switcher, only reveals a caption); Buddy's "Play a trick" button produced no visible change; the Notes mode control label is confusing (it showed "Plain text" as the pressed state for "Rich editor").
7. **Small inconsistencies:** fireflies stay visible in the bright Day scene; Breathe has no start/stop and just animates; Timer offers presets only, no custom duration.
8. **Mobile layout not verified** (review browser was fixed at 1920px): the nine-button dock, the large clock, and the side-by-side quote / breathe cards are the most likely to crowd or overflow on phones.

## 3. Implementation tasks (in priority order)

### P0 — First-run experience (biggest conversion lever)

- **3.1 Tagline.** Add one short line under the clock, e.g. "Your calm start to the day — focus, notes and time in one place." No marketing fluff.
- **3.2 First-visit onboarding.** A 3-step overlay tour (1 Today's focus, 2 Notes & widgets, 3 Scenes & settings) with a Skip button. Show once only (localStorage flag, e.g. `onboard:v2:onboarded`); add "Replay intro" in Settings.
- **3.3 Seed demo data on first visit only.** A sample focus ("Finish the quarterly report") with 3 steps (1 done), a short sample note ("Welcome to Onboard…"), one sample embed, and a weather prompt ("Set your city") instead of a blank widget. Seeded items must be cleared by Reset like everything else.
- **3.4 Intro animation.** Do not replay the "ONBOARD" letter animation on every reload — play it on first visit only; returning visitors go straight to the dashboard.
- **Acceptance:** a fresh browser profile sees the tagline + tour + seeded demo content; after dismissing, a reload shows the dashboard immediately with no intro animation; Reset clears seeded data.

### P0 — Sharing & discovery

- **3.5 Share button.** Add a share control in the dock that copies a link encoding the current scene + enabled widgets in the URL hash (e.g. `#scene=day&widgets=focus,notes,timer`). On load, parse the hash and apply it.
- **3.6 Footer / About.** Add a minimal footer (or an About section in Settings): what Onboard is, a link to the GitHub repo, and a feedback link (GitHub Issues).
- **3.7 SEO basics.** `<title>`, meta description, Open Graph tags (title / description / image). Verify the existing favicon renders.
- **3.8 Publish the extension.** Publish the existing Manifest V3 extension to the **Chrome Web Store** (and Firefox Add-ons if feasible): listing with 5 screenshots (desktop + mobile), a 30-second demo video/GIF, a plain description, and a privacy note (local-first, no tracking). This is the main distribution channel for a new-tab app.
- **Acceptance:** a shared link restores the sender's scene/widgets; the store listing is live; social preview cards render correctly.

### P1 — Sync: configure it or hide the dead button

- **3.9 Decide.** Either (a) configure Firebase per the README (Auth Google provider, Firestore, `firestore.rules`, `VITE_*` Actions variables, authorized domains incl. `localhost` and the extension ID) and enable Google sign-in + sync with a visible sync status in Settings; or (b) if not doing it now, hide the disabled "Continue with Google" button entirely until it is ready. **Do not ship a dead button.**
- **3.10 Data notice.** Add a small, honest notice in Settings: "Your data is stored in this browser only. Export a backup from Data → Export."
- **Acceptance:** either sign-in works end-to-end (sign in → data syncs → sign in on another browser → data appears), or no disabled sign-in button is visible.

### P1 — Bug fixes

- **3.11 Greeting from local time of day, not from the selected scene** (morning / afternoon / evening / night). The scene changes visuals only.
- **3.12 Dock "Scene" button** must open the scene switcher panel; remove it if it duplicates the top switcher.
- **3.13 Buddy "Play a trick":** implement a visible trick (e.g. Buddy flips/spins, changes expression, or shows a joke line) with a visible result; remove the button if no trick is implemented.
- **3.14 Notes mode toggle:** the label must show the action (e.g. "Switch to rich editor" while in plain mode), never the current state presented as if it were the action.
- **3.15 Polish:** hide or dim fireflies in the Day scene; add Start/Pause to Breathe; add a custom-duration input to the Timer alongside the presets.
- **Acceptance:** each item verified manually in the browser; add/extend Vitest tests where logic changed (greeting, URL-hash parsing, onboarding flag).

### P1 — Mobile

- **3.16 Responsive layout.** Dock scrolls horizontally on small screens; clock scales down; quote/breathe cards stack vertically; keep touch targets ≥ 44px (already a stated standard in the repo).
- **3.17 Verify at 360px and 768px widths** (Chrome DevTools device mode) and fix any overflow; add a mobile screenshot to the store listing.
- **Acceptance:** no horizontal overflow at 360px; all controls reachable and tappable.

### P2 — Retention (after the first 100 users, or if time allows)

- **3.18 Streak:** count a day only when the focus is completed; show the streak prominently (confetti on completion already exists).
- **3.19 Carry-over:** if yesterday's focus wasn't completed, offer "Carry over to today" on the next visit.
- **3.20 Keyboard shortcuts:** `?` help overlay, `N` new note, `F` focus the focus box. Document them in About/Help.
- **3.21 Privacy-friendly analytics** (e.g. Plausible, no cookies) to count users — optional; disclose it in the footer/privacy note. Do not add Google Analytics or anything that needs a consent banner unless the owner asks.

## 4. Definition of done for this plan

- `npm run build` passes (typecheck + build), `npm test` passes, no new lint errors.
- Fresh-profile check: tagline, tour, seeded demo, share link restores setup, greeting correct at 10 AM in every scene, no dead buttons, no overflow at 360px.
- Deployed to GitHub Pages via the existing workflow; verify the live site.

## 5. Getting the first 100 users (growth plan)

Goal: 100 real users — people who open the app at least twice, or install the extension.

**Week 1 — ship.** Complete P0 + P1 (§3.1–3.17). Publish the Chrome Web Store listing. Record a 30-second demo (GIF/video) showing the scenes + focus + timer.

**Week 2 — launch where new-tab / productivity people are.**
- Product Hunt launch (free) — "Onboard — a calm new-tab page".
- Hacker News "Show HN".
- Reddit: r/startpages, r/productivity, r/webdev, r/SideProject (follow each subreddit's self-promo rules; post the demo, not just a link).
- X / Threads: 30-second demo clip + a screenshot thread.
- The Chrome Web Store listing itself (search: "new tab", "calm dashboard").
- Personal network: friends, Vietnamese dev / productivity Facebook groups, the repo README + repo topics (`new-tab`, `dashboard`, `vue`, `productivity`).

**Week 3–4 — retention & word of mouth.**
- Feedback link (GitHub Issues); fix the top 3 reported issues within a week; post a short changelog in the repo.
- "Share your setup": the share link from 3.5 lets users post their scene — repost the best ones.
- One short post: "I built a calm new-tab page" — what it does, why local-first, what's next.

**Rough funnel:** 30 from Product Hunt / HN, 30 from Reddit / X, 20 from the Chrome Web Store, 20 from personal network & communities. Track only installs / active users via the store dashboard and (optional) Plausible; no personal data.

**Do not:** run paid ads yet, add tracking scripts, use dark patterns, or solicit fake reviews.

## 6. Notes for the implementing agent

- Do not change the visual style (calm, serif clock, layered scenes) — polish, don't redesign.
- Keep everything local-first by default; cloud sync is opt-in via Google sign-in only.
- Keep `prefers-reduced-motion` support and keyboard navigation working.
- If a task conflicts with the repo's existing `implement_plan/` directory, read that directory first and reconcile.
