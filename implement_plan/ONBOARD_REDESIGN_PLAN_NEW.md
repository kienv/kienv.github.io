# Onboard: Redesign and Modernisation Plan

Hand this whole file to an AI coding assistant. It is written to be self-contained: context, findings, target design, feature specs, APIs, and an ordered task list with acceptance criteria.

> **Prompt to start with:** "Read `ONBOARD_REDESIGN_PLAN.md` fully. Work through the phases in order. After each phase, summarise what changed, run the checks listed for that phase, and stop for my review before starting the next. Ask me about anything in the 'Open decisions' section before assuming."

---

## Revision log

- **Rev 1:** review findings, target architecture, design spec, feature specs, phased task list.
- **Rev 2 (this version):** adds the **motion design** (mood crossfade, pointer parallax, clouds, shooting stars, entrance / clock-tick / confetti / pop animations, hover and press feedback) and the **new interactive features** (focus timer, breathe panel, add/remove steps, 12/24h clock toggle, °C/°F toggle, quote favourite, notes word count). Sections changed: 3, 4.1, 4.5, **4.5a (new)**, 4.6, 4.7, 4.8, 4.9, **4.10 (new)**, 5.1, **5.10 to 5.12 (new)**, 6, 7, 10, 11. If you already started implementing from Rev 1, re-read those sections only.

---

## 1. Context

**Project:** "Onboard", a personal start-of-day dashboard. It is deployed two ways from one repo:
1. A GitHub Pages site at `https://kienv.github.io/`
2. A Chrome new-tab extension (loaded unpacked; `manifest.json` overrides `newtab` with `index.html`)

**Repo:** `https://github.com/kienv/kienv.github.io` (branch `master`, ~25 commits, last real feature work May 2021; later commits are a side game and a test page).

**What it does today:** full-screen Unsplash photo background with optional canvas effects (fireflies, particles, stars, bars, boxes); clock + date; embedded weather widget; daily goal with checkbox and trophy; rotating quotes; Google-search popup; rich-text notes (CKEditor); and an "Embed" widget that stores named HTML snippets and renders them.

### 1.1 Current repo contents

| Path | What it is |
|---|---|
| `index.html` | Shell for a compiled Vue app (`<div id="app">`) + Google Analytics tag + CDN CSS |
| `css/app.2cd72390.css`, `js/app.73134cc0.js`, `js/chunk-vendors.0e219cf0.js` (+ `.map` files) | Compiled Vue CLI/webpack output. **The original source is not in the repo.** |
| `defaultbg.json` | ~6 KB list of curated Unsplash photos (id, url, author, location) |
| `quotes/quote1..8.json` | Quote data (`QUOTE`, `AUTHOR`, `GENRE`), loaded randomly at runtime |
| `quotes/full.json` (15.6 MB), `quotes.csv` | **Not referenced by the app**; dead weight |
| `manifest.json` | Chrome extension **Manifest V2**, permissions `activeTab`, `storage`, `topSites` (none are used) |
| `popup.html`, `onboard.png`, `favicon.ico`, `img/trophy.*.png` | Extension popup and assets |
| `test.html` | Unrelated Tesseract.js camera-OCR experiment, publicly deployed |
| `dan_game/` | Unrelated axolotl mini-game; has a client-side "password" (`12345678`, `123456`), a stray `axolotl - Copy.gif`, 1.6 MB assets |

### 1.2 Recovering the source

The `.map` files contain the original sources. Extract them before anything else:

```python
# python3 extract_src.py   (run from the repo root)
import json, os
m = json.load(open('js/app.73134cc0.js.map'))
for s, c in zip(m['sources'], m.get('sourcesContent', [])):
    if not c or 'node_modules' in s or s.startswith('webpack:///webpack/'):
        continue
    name = s.replace('webpack:///', '').split('?')[0]
    if name.startswith('./'):          # compiled duplicates; keep the raw 'src/...' entries
        continue
    os.makedirs(os.path.dirname('recovered/' + name) or 'recovered', exist_ok=True)
    open('recovered/' + name, 'w').write(c)
```

Recovered files (all under `src/`): `App.vue`, `main.js`, `mixins/appMixin.js`, `effects/{Firefly,Particle,Star,Bar,Box}.vue`, `plugins/clock/{Clock,Clock1}.vue`, `plugins/weather/Weather.vue`, `plugins/quotes/Quotes.vue`, `plugins/goal/Goal.vue`, `plugins/note/Note.vue`, `plugins/embed/Cembed.vue`, `plugins/gsearch/Gsearch.vue`, `assets/trophy.png`. Note: `main.js` and `appMixin.js` may only appear in the compiled form in some builds; if missing, read them from the bundle.

### 1.3 Current tech stack (from the bundle)

Vue **2.6.12**, `unsplash-js`, CKEditor 5 **balloon** build, `vue-tippy`, `vue-js-toggle-button`, `ckeditor5-vue`, `inspirational-quotes` (imported but quotes actually load from `/quotes/quoteN.json`), jQuery (`window.$.getJSON` for `defaultbg.json`), SCSS. External CDN assets: Line Awesome 1.3.0 CSS, animate.css 3.5.1, Google Font **Dosis**, Google Analytics (`gtag`, id in `index.html`).

### 1.4 Current persistence (localStorage keys)

`appData` (settings + background list), `goalData`, `gsearchData`, `cembedData`, and the note plugin's key (check `Note.vue`; probably `noteData`). **Preserve and migrate these**; the user has real data in them.

---

## 2. Findings to fix (from the code review)

Severity: **H** high, **M** medium, **L** low.

### Security
- **H**: A hard-coded Unsplash `accessKey` is in `App.vue` (top of file, `createApi({ accessKey: ... })`) and in the public bundle. Rotate it, remove it from the repo, and stop shipping a key to browsers (see section 6.2).
- **H**: `Cembed.vue` renders user HTML with `v-html` (also the embed *title*); `Quotes.vue` uses `v-html` for the author. Embedded content can run scripts in the app's origin (it can read all localStorage). Render embeds in a sandboxed iframe (section 5.7); render quote text as plain text.
- **M**: `dan_game` "password" is client-side only; it protects nothing.
- **L**: Google Analytics on a personal new-tab page. Remove, or replace with something privacy-friendly and disclose it.

### Correctness
- **M**: Embed widget: hiding the panel only slides it off-screen (negative `left`), and switching embeds only toggles `v-show`. **All embeds stay mounted, so audio/video keeps playing in the background.** Fix per section 5.7.
- **M**: Manifest V2 extension. Chrome has phased out MV2, so the README install steps likely no longer work. Migrate to MV3 (section 8). MV3 extension pages also forbid remotely hosted scripts, so the Google Analytics tag and any CDN `<script>` must go (CSS from CDN should be bundled too).
- **M**: `Goal.vue`: un-checking "done" pops the last completed goal if its text matches, which can delete an earlier duplicate entry. Dates are stored as `YYYY-M-D` (not zero-padded; sorts wrong). Use ISO `YYYY-MM-DD` and store a stable id per completion.
- **L**: Timers (`setInterval` in Clock, Quotes, Goal, effects) are never cleared on destroy.
- **L**: Deep watchers write the whole `appData` (including image arrays) to localStorage on every change; debounce and store only settings.
- **L**: `Weather.vue` has an unused `weatherData`/clock stub and just embeds a third-party iframe hard-wired to Adelaide.
- **L**: 22 `console.log` calls in the source, some logging whole arrays.

### Performance
- `quotes/full.json` 15.6 MB and `quotes.csv` are unused: delete. Quote JSONs should be lazy-loaded.
- `chunk-vendors` is ~1.1 MB, mostly CKEditor. Lazy-load the editor only when the Notes panel first opens.
- Source maps (~3.3 MB) are committed to production; stop publishing them (keep locally).
- Background images are requested at `max(innerWidth, 2100) x max(innerHeight, 1200)` regardless of screen. Request a size matching viewport x devicePixelRatio.

### Accessibility
- No ARIA attributes, no `alt`, no `prefers-reduced-motion` handling; icon-only buttons depend on hover tooltips; `outline: none` on most controls; global `button { width:200px; height:25px; margin:20px }` leaks into every button; text over photos has no scrim.

---

## 3. Target architecture

**Recommended:** rebuild on **Vue 3 + Vite + TypeScript (optional) + Pinia**, with source committed to the repo and a GitHub Actions build that deploys `dist/` to GitHub Pages. The same `dist/` is also the Chrome extension (MV3) payload.

```
/ (repo root)
  package.json, vite.config.ts, tsconfig.json, .gitignore, LICENSE, README.md
  index.html                  # Vite entry (no CDN scripts, no analytics by default)
  public/
    manifest.json             # MV3
    icons/ (16,32,48,128)
    data/quotes/              # trimmed, lazy-loaded quote JSON
    data/backgrounds.json     # curated list (replaces defaultbg.json)
  src/
    main.ts
    App.vue
    styles/ tokens.css, base.css, glass.css
    stores/ settings.ts, goal.ts, notes.ts, embeds.ts, quotes.ts, weather.ts, background.ts
    composables/ useLocalStorage.ts, useClock.ts, useMood.ts, useReducedMotion.ts
    components/
      TopBar.vue  SearchBar.vue  SceneSwitch.vue
      Hero.vue  ClockDisplay.vue  InfoChips.vue
      FocusCard.vue  QuoteCard.vue  SidePanel.vue  NotesPanel.vue  EmbedPanel.vue
      Dock.vue
      scene/ SceneBackdrop.vue  Ridges.vue  Stars.vue  Fireflies.vue  PhotoBackground.vue
    services/ weather.ts, nasaApod.ts, unsplash.ts (optional), quotes.ts
    migrations/ legacyStorage.ts
  tests/ (Vitest + Playwright)
  .github/workflows/deploy.yml
  legacy/                     # old compiled bundle, for reference only (or delete)
```

Keep `dan_game/` and `test.html` out of the app: move them to separate repos (or `/labs/` excluded from the extension build). Delete `quotes/full.json`, `quotes.csv`, the duplicate `axolotl - Copy.gif`.

---

## 4. Design spec (new look)

A working interactive prototype exists as a Claude "Design" canvas ("Onboard Redesign", two artboards: desktop 1440x960 and phone 390x844). If the implementing AI cannot open it, use this section as the spec.

### 4.1 Concept

A calm, time-aware, **gently alive** dashboard. The background is a **layered landscape scene** that changes with the time of day (Dawn, Day, Dusk, Night) and crossfades between moods, with drifting clouds, shooting stars, and pointer parallax. It has a large serif clock, frosted-glass panels, and **one accent colour per scene**. Widgets are interactive and reward use (confetti, pops, a focus timer, a breathing guide). All motion is subtle, never blocks interaction, and switches off for `prefers-reduced-motion`. Photo backgrounds remain an option (section 5.6), always under a legibility scrim.

### 4.2 Typography
- Display / clock / quote: **Instrument Serif** (regular + italic), Google Fonts. **Self-host** the font files (extension CSP and offline use).
- UI: **DM Sans** 400/500/700, self-hosted.
- Clock: 208px at desktop (`clamp` down on narrow), line-height 0.92, letter-spacing -0.02em, blinking colon (2s, `steps(1)`), small italic AM/PM suffix (40px).
- Section labels: 13px, weight 700, letter-spacing 0.18em, uppercase.
- Greeting: 15px, weight 500, letter-spacing 0.2em, uppercase.
- Focus text: 28px/500. Quote: 34px italic serif (25px on phone).
- Body UI text minimum 15px; secondary 13px minimum.

### 4.3 Glass surface (all panels)
```css
.glass {
  background: rgba(12,14,30,.42);
  backdrop-filter: blur(22px) saturate(140%);
  -webkit-backdrop-filter: blur(22px) saturate(140%);
  border: 1px solid rgba(255,255,255,.2);
  box-shadow: 0 24px 60px rgba(0,0,0,.28);
}
```
Dark glass (not white glass) is deliberate: white text must keep >= 4.5:1 contrast on any scene or photo.

### 4.4 Scene palettes (design tokens)

| Mood | Sky (180deg gradient stops) | Orb position (left/top) | Orb colour / glow | Ridges far / mid / near / front | Mist | Stars | Accent |
|---|---|---|---|---|---|---|---|
| **dawn** | `#2a2860 0%, #6c4d9a 38%, #d98aa0 68%, #ffbd8c 100%` | 68% / 60% | `radial #fff1d2 > #ffd7a3 55% > #ffb98a`; glow `0 0 140px 60px rgba(255,190,140,.55)` | `#7a5a9c / #52407f / #31295a / #181532` | `rgba(255,190,150,.22)` | 0.35 | `#ffbf94` |
| **day** | `#1b4f94 0%, #3f84c6 45%, #8dc3e6 78%, #cfe8f3 100%` | 74% / 18% | `radial #fffbe6 > #fff0b0 60% > #ffe58a`; glow `0 0 120px 50px rgba(255,244,190,.5)` | `#6a9bb8 / #437a93 / #2a5a70 / #153644` | `rgba(220,240,250,.25)` | 0 | `#ffe28a` |
| **dusk** (default) | `#1a1c4a 0%, #5b3a85 36%, #d4607f 66%, #ffb06a 100%` | 64% / 58% | `radial #fff0cf > #ffc98a 55% > #ff9b6b`; glow `0 0 150px 70px rgba(255,150,110,.5)` | `#7c4a86 / #4f356f / #2c2250 / #151230` | `rgba(255,150,120,.2)` | 0.5 | `#ffb26b` |
| **night** | `#050816 0%, #10173d 45%, #243368 100%` | 78% / 16% | `radial #ffffff > #e6ecff 60% > #c4d0ff`; glow `0 0 100px 40px rgba(170,190,255,.35)` | `#2a3668 / #1c2552 / #111844 / #080b22` | `rgba(120,140,220,.14)` | 1 | `#a9bcff` |

Greetings: dawn "Good morning", day "Good day", dusk "Good evening", night "Still up?" (append the user's name only if they set one in Settings; **do not hard-code a name**).

**Auto mode (add this):** a fifth option "Auto" picks the mood from local time: 05:00-08:00 dawn, 08:00-16:00 day, 16:00-19:00 dusk, otherwise night. Default to Auto in the real app; the prototype defaults to Dusk only for review.

### 4.5 Scene layers (back to front)
1. Sky: **four stacked gradient layers**, one per mood (the table above); only the active one has `opacity: 1`, the others `0`, with `transition: opacity 1.4s ease`. (CSS cannot animate between two gradients directly, so crossfade layers instead.)
2. Stars: 40 dots in the top ~52%, 1-3px, opacity 0.4-0.9, layer opacity from the table (deterministic positions, e.g. `x=((i*37+11)%97)%, y=((i*53+7)%52)%`).
3. Sun/moon orb: 170px circle (130px on phone), centred on the orb position, with glow.
4. Four ridge silhouettes, **each in its own SVG** so each can move at its own parallax depth (section 4.10). Every SVG is `position:absolute; left:0; top:0; width:100%; height:calc(100% + 56px)` (the extra 56px means a parallax shift never exposes the bottom edge), `viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice"`, `transform-origin: 50% 100%`, and its path `fill` has `transition: fill 1.4s ease`:
   - far: `M0 560 C120 520 220 470 340 500 C460 530 520 440 660 420 C800 400 880 470 1000 480 C1120 490 1260 420 1440 470 L1440 900 L0 900 Z`
   - mid: `M0 640 C140 600 260 560 380 590 C520 625 600 540 760 540 C900 540 1000 610 1140 600 C1260 592 1350 560 1440 585 L1440 900 L0 900 Z`
   - near: `M0 720 C160 690 300 660 440 690 C580 720 680 650 840 660 C1000 670 1100 730 1240 715 C1330 705 1390 690 1440 700 L1440 900 L0 900 Z`
   - front: `M0 800 C200 770 380 790 560 780 C760 768 900 810 1100 800 C1260 792 1360 770 1440 780 L1440 900 L0 900 Z`
5. Mist: bottom 46%; a flat `background-color: <mist>` (with `transition: background-color 1.4s ease`) masked by `mask-image: linear-gradient(to top, #000, transparent)` (plus the `-webkit-` prefix). A mask is used instead of a gradient background so the colour can animate between moods.
6. Scrims: top 300px `rgba(6,8,24,.34) -> 0`; bottom 220px `rgba(6,8,24,.5) -> 0`.
7. Fireflies (toggle): 16 dots, 5px, `#fff3b0` with glow, in the lower 56-94%, `floaty` keyframes (9s base, durations 7-14s, negative delays). **Disabled under `prefers-reduced-motion`.**

### 4.5a Scene motion (added in Rev 2)

Extra scene layers and behaviour. Final z-order, back to front: sky layers, stars, **shooting stars**, orb, **clouds**, the four ridges, mist, scrims, fireflies, UI.

- **Shooting stars:** 3 streaks, each 140x2px (110x2px on phone), `border-radius: 2px`, `background: linear-gradient(270deg, rgba(255,255,255,0), #fff)`, rotated -24deg. One 9s-class cycle (durations 11s / 13s / 15s, delays 1s / 5s / 8s) in which the streak is visible for only the first ~7% of the cycle, moving `translate(-420px, 190px)` (phone: `-320px, 145px`) while fading out, then waits invisibly for the rest. Positions in the top 6-22% band: desktop `left/top` 62%/8%, 86%/22%, 48%/14%; phone 70%/6%, 92%/16%, 55%/11%. Layer opacity per mood: dawn 0.25, day 0, dusk 0.5, night 1 (transition 1.4s).
- **Clouds:** 4 on desktop, 3 on phone. SVG `viewBox="0 0 120 48"`, path `M18 42 C2 42 0 22 18 21 C20 6 42 2 52 15 C60 3 88 5 90 22 C110 20 118 42 98 42 Z`, `fill: currentColor`. Widths 110-230px (phone 100-150px), tops 9% / 14% / 20% / 30%, individual opacity 0.55-0.9. Drift left to right by animating `left` from `-24%` to `104%` linearly over 110-190s (phone 90-150s), with **negative animation delays** so they start spread across the sky. Layer opacity and colour per mood, both transitioning 1.4s: dawn 0.55 `#ffd9d0`, day 0.9 `#ffffff`, dusk 0.5 `#ffb5c4`, night 0.16 `#8a9ad8`.
- **Orb:** its position moves between moods (`left` and `top` transition 1.6s `cubic-bezier(.4,0,.2,1)`). An inner element "breathes" `scale 1 -> 1.06 -> 1` over 7s, ease-in-out, infinite. The brand dot in the header uses the same breathing animation.
- **Accent colour changes** (brand dot, badges, buttons, progress fills, ring) transition `background 1s ease` so a mood change feels continuous.
- **Mood switch buttons:** active pill background/colour transition 0.4s.

### 4.6 Layout (desktop, 1440 wide; fluid, wraps below ~1000px)
- Padding 28px 44px 140px (room for the dock). Flex column, gap 34px.
- **Header row** (wraps): brand (accent dot + "ONBOARD" 13px caps), **search** (glass pill, 46px, flex 1 1 320px, max 520px), **scene switch** (glass segmented control: Dawn / Day / Dusk / Night / Auto; each >= 44px tall; active = accent background with `#14122b` text; `aria-pressed`).
- **Main** (flex-wrap, gap 36px):
  - **Left (flex 1 1 560px):** greeting, clock (a real `<button>` that toggles 12h/24h, see 5.1) with a thin **seconds bar** under it (3px high, 360px wide, accent fill), chips row (date chip, plus a **weather chip that is a `<button>`** toggling °C/°F; both glass pills now 44px tall for touch), **Focus card** (max-width 640px).
  - **Right (max 420px):** **Quote card**, then a **side panel** that shows exactly one of Notes, Embed, **Timer** or **Breathe** (switched from the dock; the panel is hidden when none is active). Swapping panels re-plays a short 0.45s rise-in on the new content.
- **Dock** (glass pill, centred, 28px from bottom, z-index above content): **eight** buttons in this order: Focus, Quote, Notes, Embed, **Timer**, **Breathe**, Fireflies, Scene. Each is a real `<button>` 68x58, icon (22px stroke SVG) + 12px label, `aria-pressed` for toggles. Focus/Quote toggle their cards; Notes/Embed/Timer/Breathe switch the side panel (clicking the active one closes it); Fireflies toggles the effect; Scene cycles the mood. While the timer runs, the Timer button's label shows the remaining time (`mm:ss`) instead of "Timer". The dock has `max-width: calc(100% - 24px)` and `overflow-x: auto` so it scrolls sideways on narrow screens instead of overflowing. Icons (24x24 stroke paths): timer = circle `M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16Z` + hands `M12 8v4l3 2M10 2h4`; breathe = two waves `M3 9c3 0 3-3 6-3s3 3 6 3 3-3 6-3` and `M3 17c3 0 3-3 6-3s3 3 6 3 3-3 6-3`.
- **Caption** bottom-left: "<Mood> scene" (or photo credit in photo mode), 13px, text-shadow.

### 4.7 Layout (phone, 390 wide)
Padding 24px 20px 0. Header: brand + scene switch (buttons >= 44px). Search bar 46px. Greeting, clock 124px, date + weather chips. Focus card (compact: goal + progress, no task list). Quote card (25px). Dock fixed near bottom (5 buttons x 64px). **Embed opens as a glass sheet above the dock** (view + prev/next; add/edit can be added in the sheet in the real app). Use real breakpoints and flex-wrap, **not** `transform: scale(.75)` as the current app does.

**Phone subset (what the prototype does and does not include).** Included: scene crossfade, clouds, shooting stars, orb breathing, fireflies, entrance animations, clock tick + seconds bar, 12/24h and °C/°F toggles, goal confetti, quote favourite, embed sheet (prev/next only), 5-button dock (Focus, Quote, Embed, Fireflies, Scene). **Not on the phone prototype:** pointer parallax (no pointer; optional device-tilt later), the Timer and Breathe panels, adding/removing steps, notes, and embed add/edit, purely because the 844px layout is already full above the dock. In the real app, give these a home (for example bottom sheets opened from a "More" dock button) so phone users are not missing features; this is open decision 15.

### 4.8 Components, behaviour, and states

**Focus card** (glass, radius 24px, padding 24px 26px):
- Header: "TODAY'S FOCUS" label + streak badge (accent background).
- Goal row: 48px circle toggle (`aria-pressed`, accent fill + check when done) + text input (28px, underlined; strike-through when done). Completion shows "Nice work. Today's focus is complete."
- Step list (new): each step is a row with a full-width 44px toggle button (22px square checkbox + label, label ellipsised) and a separate 44px round **remove** button (x icon, `aria-label="Remove step <text>"`). Strike-through when done. New rows play a 0.45s rise-in.
- **Add-step row** under the list: a 44px pill text input ("Add a step", Enter adds) and a 44px round accent "+" button. Trim input, ignore empty, cap at 120 characters.
- **Celebration:** marking the goal done, or completing the **last remaining step**, fires the confetti burst from the centre of the goal checkbox (section 4.10); un-completing never fires it. The checkmark icon uses the `pop` animation when it appears.
- Progress bar (`role="progressbar"`, accent fill) + "N of M steps".
- **Data model:** `{ goal: string, goalDone: boolean, steps: {id, text, done}[], history: {id, goal, date: 'YYYY-MM-DD'}[] }`. Streak = consecutive days (local time) with a completed goal ending today/yesterday. Un-completing removes exactly the history entry created for that completion (by id), fixing the old bug.

**Quote card:** quote mark icon in accent, quote text (serif italic), author (15px, 500), and two 44px round outlined buttons: **favourite** (heart, `aria-pressed`, filled with the accent and `pop`-animated when on; favourites are stored per quote) and **next quote**. When the quote changes, the text and author play the fade-in animation (4.10). Quote text and author are rendered as **text**, never HTML. Auto-rotate interval is a setting (default 6 min).

**Notes panel:** a plain `<textarea>` by default (label "Notes"; header status text shows a live **word count** plus "saved on this device", e.g. "12 words · saved on this device"). Offer the rich editor (CKEditor or a lighter one such as Tiptap) as an opt-in, **lazy-loaded** on first open. Migrate existing HTML notes from the old storage key.

**Embed panel:** see section 5.7. **Timer panel** and **Breathe panel:** see 5.10 and 5.11.

**Search:** pill input with search icon; Enter opens `https://www.google.com/search?q=<encodeURIComponent(query)>` in a new tab (the old code did not URL-encode; fix). Allow `/` to focus it (single key handler on `document`, ignored when typing in an input). Consider a search-engine choice in Settings.

**Settings (re-add; the prototype omitted it):** drawer or popover from the dock/gear with: name (optional), background mode (Scenes / Photos), photo subject query, auto-rotate minutes for background / effects / quotes (0 = off), show/hide each widget, temperature unit and location for weather, **12/24-hour clock**, **motion** (parallax on/off, fireflies on/off, a "Reduce motion" override that also respects the OS setting), **timer default length** (15 / 25 / 50 min) and chime on/off, reset-to-defaults, export/import data (JSON).

### 4.9 Accessibility requirements (acceptance criteria)
- All interactive elements are real `<button>`, `<a>`, `<input>` + `<label>`; no click handlers on `div`/`span`.
- Icon-only buttons have `aria-label`; decorative SVG has `aria-hidden="true"`.
- Touch targets >= 44x44px.
- Text contrast >= 4.5:1 (3:1 for 24px+); verify on all four scenes **and** with photos.
- Visible focus ring on every control (`outline: 2px solid #fff; outline-offset: 2px`; never `outline: none` without a replacement).
- `prefers-reduced-motion: reduce` disables **all** decorative motion: fireflies, shooting stars, clouds, orb breathing, the colon blink, entrance / tick / pop / confetti animations, hover lifts, parallax, the breathing circle's scaling (keep its text cue), and rotating effects; crossfades become instant. The full list and implementation are in 4.10.
- The new controls need accessible names and states: clock button, weather-unit button, remove-step buttons, favourite (`aria-pressed`), timer (4.10, 5.10).
- Modals/panels: Escape closes, focus is returned to the opener; the dock has `aria-label`.
- `<html lang="en">`, one `<h1>` (visually hidden is fine), landmark regions (`header`, `main`, `nav`).

---

## 5. Feature specs

### 5.1 Clock and date
`useClock()` composable: ticks every second from one shared `setInterval`, cleared on unmount. Format with `Intl.DateTimeFormat` (respect the user's 12/24h preference; default to 12h with AM/PM as designed). Date chip: weekday, day, month (e.g. "Wednesday 25 November"). Do not store the current time in global state that triggers app-wide re-renders; keep it local to the clock component.

### 5.2 Mood / scene
`useMood()` returns the active palette (from the table in 4.4) as CSS custom properties applied to the scene root (`--sky`, `--ridge-far`, ..., `--accent`). In Auto mode re-evaluate every minute. Transition between moods with a 1.2s CSS transition on colours (skipped for reduced motion).

### 5.3 Greeting
Greeting by mood (section 4.4). Append `, <name>` only if set.

### 5.4 Weather (replace the WillyWeather iframe)
- **Source:** Open-Meteo (no API key; free for non-commercial use; check its terms/limits page before release and add attribution if required).
- **Request:**
  `https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`
- Optional Australian model endpoint exists (Open-Meteo "BoM API" docs); evaluate it for Australian locations.
- **Location:** user chooses a city (geocoding via Open-Meteo's geocoding endpoint; verify its current URL/terms) or allows browser geolocation (ask only on user action). Store lat/lon in settings. **Do not hard-code Adelaide**.
- **UI:** the weather chip: icon + temperature + short condition (e.g. "18° Clear"); optional popover with today's high/low. Map WMO `weather_code` to icon + label.
- **Reliability:** cache the last good response in localStorage with a timestamp (15 minute TTL); show cached data with a subtle "updated HH:MM" on failure; never block rendering on the request; timeout after 8s.
- Units: Celsius/Fahrenheit setting.

### 5.5 Quotes
- **Do not depend on a live quote API.** The app already ships its own data. Use a local dataset: keep a trimmed, de-duplicated JSON in `public/data/quotes/` (e.g. 500-2,000 quotes), lazy-loaded in chunks. Delete `full.json` and `quotes.csv`.
- Record `{ text, author, genre? }`. Avoid HTML; strip any in the data.
- Optional "quote of the day" from ZenQuotes: free tier is limited to 5 requests per IP per 30 seconds, requires a visible link back to zenquotes.io, and the CORS header needed for browser calls requires a paid key, so it would need a proxy. Not recommended for the static site. Quotable (`/quotes/random`, 180 req/min/IP) is free, but its public hosting status was not confirmed; if used, treat it as optional with a local fallback.

### 5.6 Backgrounds
Two modes, user-selectable (Settings), default **Scenes**:

1. **Scenes (default, zero network):** the generated landscape from section 4.5.
2. **Photos:** a sourced image under a legibility scrim, with a credit line bottom-left.
   - Always draw a scrim (`linear-gradient` top and bottom, as in 4.5 steps 6) so text meets contrast.
   - Request size matching the viewport x devicePixelRatio.
   - Preload the next image; crossfade 1-3s (skip fade on reduced motion).
   - **Sources (in order of preference):**
     - **Curated list** `public/data/backgrounds.json` (the existing `defaultbg.json` entries, with credit fields). Works offline-ish and has no key.
     - **NASA APOD:** `https://api.nasa.gov/planetary/apod?api_key=<KEY>&count=25`. Free key from api.nasa.gov (`DEMO_KEY` is for testing only). Keep only `media_type === "image"`; show the `copyright` credit when present (entries without it are generally NASA public domain); prefer `hdurl` when the viewport is large. **Caveat:** the official NASA repo says it will be archived on 2026-12-01 and the service is moving to a new endpoint. Verify the live endpoint before building on it.
     - **Unsplash (keep as an optional mode):** requires a key and attribution (photographer + Unsplash link with UTM, as the app already does) and hotlinking the provided URLs. **Never ship the key in client code**: route calls through a small serverless proxy (e.g. Cloudflare Worker) that holds the key, or let users paste their own key in Settings (stored locally). Rotate the currently exposed key.
     - **Pexels:** free API, but the Pexels API page states new key issuance is currently paused, so do not plan on it unless that changes.
   - Cache the fetched list in localStorage (24h) so new tabs are instant.
   - Failure behaviour: fall back to Scenes silently.

### 5.7 Embed widget (important behaviour change)
**Current behaviour:** closing the panel slides it off-screen (negative `left`), and next/prev only hides inactive embeds with `v-show`, so **every embed stays mounted and keeps running (e.g. music keeps playing)**.

**Required behaviour:**
- Render **only the active embed, and only while the panel is open**; unmounting the iframe stops playback.
- Add a per-embed checkbox **"Keep running when hidden"** (default **off**). Embeds with it on stay mounted (hidden with CSS, not destroyed) while the panel is closed or another embed is shown.
- Render each embed inside a sandboxed iframe, **not** with `v-html` into the app DOM:
  ```html
  <iframe sandbox="allow-scripts allow-popups allow-presentation"
          referrerpolicy="no-referrer" :srcdoc="embed.html" title="Embed: <name>"></iframe>
  ```
  Do **not** add `allow-same-origin` together with `allow-scripts` (that would let the embed escape the sandbox). Show the note "Embeds run in a sandboxed frame."
- Panel header: embed name (ellipsised), then four 44px icon buttons: Add, Edit, Previous, Next (all with `aria-label`). Empty state: "No embeds yet" with an Add button.
- Add/Edit form: Name (input), Content (monospace textarea, "HTML or embed code"), buttons Save (accent), Delete (edit only; confirm), Cancel. Validate: non-empty name and content; show inline errors (not just a shake animation).
- Data: `{ id, name, html, keepRunning }[]` plus the active index, stored under the migrated `cembedData` key; keep the old `{ name, data }` format readable during migration.
- Titles are rendered as text.

### 5.8 Notes
Keep the existing notes content (migrate). Plain textarea by default; optional lazy-loaded rich editor. Sanitise any stored HTML on load (DOMPurify) before rendering. Debounce saves (300 ms).

### 5.9 Effects
Keep the five canvas effects (Firefly, Particle, Star, Bar, Box) as an optional "Effects" setting that can layer over **photo** mode; in **Scene** mode the built-in stars/fireflies replace them. Pause all canvas animation when the tab is hidden (`visibilitychange`) and when reduced motion is on.

---

## 6. Data and migration

1. **Storage layer:** one `useLocalStorage<T>(key, default)` composable with try/catch around `JSON.parse`/`setItem`, schema version field, and debounced writes. Namespace new keys `onboard:v2:*`.
2. **Migration (`migrations/legacyStorage.ts`):** on first run, read legacy keys (`appData`, `goalData`, `gsearchData`, `cembedData`, notes key), map to the new schema, write the new keys, and keep the old ones until the user confirms (or for one release). Never delete user data silently.
   - Goal: `completedGoal[{goal,date:'YYYY-M-D'}]` -> `history[{id,goal,date:'YYYY-MM-DD'}]`.
   - Embeds: `{name,data}` -> `{id,name,html,keepRunning:false}`.
3. **Export/Import:** Settings buttons to download and restore all data as JSON (versioned).
4. **Do not store image arrays in settings**; keep a separate cache key with a TTL.

---

## 7. Phases, tasks, and checks

Work phase by phase and stop for review after each.

### Phase 0: Recover and baseline
- [ ] Run the extraction script (1.2); commit `recovered/` on a branch or keep locally.
- [ ] Create a branch `redesign`. Scaffold Vite + Vue 3 (+ TS, Pinia, Vitest, Playwright, ESLint, Prettier).
- [ ] Move old bundle to `legacy/` (or delete after Phase 7).
- **Check:** `npm run dev` serves a blank shell; `npm run build` succeeds.

### Phase 1: Security and cleanup (do first, independent of the design)
- [ ] Remove the hard-coded Unsplash key from source and history going forward; **rotate the key** (user action: tell them).
- [ ] Remove `v-html` for quotes; sanitise any remaining HTML.
- [ ] Delete `quotes/full.json`, `quotes.csv`, `axolotl - Copy.gif`; move `dan_game/` and `test.html` out of the app.
- [ ] Remove Google Analytics (or make it opt-in and disclosed).
- **Check:** `grep -r "accessKey\|googletagmanager\|v-html"` in `src/` returns nothing unexpected; repo size drops by ~16+ MB.

### Phase 2: Foundations
- [ ] Design tokens in `styles/tokens.css` (palettes from 4.4 as CSS variables), `glass.css`, `base.css` (reset, focus ring, reduced-motion rules, scoped button styles; **no global `button` sizing**).
- [ ] Self-host Instrument Serif and DM Sans (woff2).
- [ ] Storage composable + legacy migration + export/import.
- **Check:** unit tests for migration (old fixtures -> new schema); no console errors.

### Phase 3: Scene and shell
- [ ] `SceneBackdrop` (sky, stars, orb, ridges, mist, scrims, fireflies) driven by `useMood()` incl. Auto.
- [ ] `TopBar` (brand, search, scene switch), `Hero` (greeting, clock, chips), `Dock`.
- [ ] Responsive layout (desktop spec 4.6, phone spec 4.7), no `transform: scale` hacks.
- **Check:** visual comparison against the prototype at 1440x960 and 390x844 for all four moods; keyboard-only navigation works; reduced motion honoured.

### Phase 4: Widgets
- [ ] `FocusCard` with steps, streak, fixed undo bug, ISO dates.
- [ ] `QuoteCard` with local dataset + lazy loading + rotation.
- [ ] `NotesPanel` (textarea default, lazy rich editor option).
- [ ] `EmbedPanel` per 5.7 (sandbox, unmount on hide, keep-running option).
- [ ] Search per 4.8.
- [ ] Weather per 5.4.
- [ ] Settings drawer per 4.8.
- **Check:** unit tests for streak calculation, embed visibility logic (closing the panel unmounts the iframe unless `keepRunning`), quote loader; Playwright: add an embed, switch, close/reopen.

### Phase 5: Backgrounds
- [ ] Photo mode with scrim, credit line, preload/crossfade, cache, fallback to Scenes.
- [ ] Curated list + NASA APOD source (+ optional Unsplash via proxy/user key).
- **Check:** with the network blocked, the app still shows a scene; contrast check passes on 10 sample photos (automate with a simple luminance sampler under the scrim).

### Phase 6: Extension (MV3) and deploy
- [ ] `public/manifest.json` (see section 8); build output works when loaded unpacked in Chrome and when served from GitHub Pages.
- [ ] GitHub Actions: build on push to `main`/`master`, deploy `dist/` to Pages.
- **Check:** load unpacked in Chrome; new tab opens the app; no CSP errors in the console; Lighthouse (Pages build) Performance >= 90, Accessibility >= 95, Best Practices >= 95.

### Phase 7: Repo hygiene
- [ ] README: screenshots, features, install (Pages + Chrome extension), data/privacy (what is stored locally, what third-party requests are made: Open-Meteo, NASA, etc.), credits and licences (**credit the original open-source "Onboard" project if this derives from it; check its licence**).
- [ ] Repo description + topics; LICENSE; `.gitignore` (no source maps, no `dist/`).
- [ ] Remove `legacy/` once the migration is verified.
- **Check:** fresh clone -> `npm ci && npm run build` works; README steps are accurate.

---

## 8. Chrome extension (MV3) manifest

```json
{
  "manifest_version": 3,
  "name": "Onboard",
  "description": "A calm new-tab dashboard that helps you keep focus on work.",
  "version": "2.0.0",
  "author": "Kien Vu",
  "chrome_url_overrides": { "newtab": "index.html" },
  "action": { "default_title": "Onboard", "default_popup": "popup.html", "default_icon": "icons/icon-48.png" },
  "icons": { "16": "icons/icon-16.png", "32": "icons/icon-32.png", "48": "icons/icon-48.png", "128": "icons/icon-128.png" },
  "permissions": [],
  "host_permissions": ["https://api.open-meteo.com/*", "https://geocoding-api.open-meteo.com/*", "https://api.nasa.gov/*"]
}
```
Notes: request only what is used (the old `activeTab`, `storage`, `topSites` were unused; add `storage` only if you switch to `chrome.storage.sync` for cross-device settings). No remote scripts: bundle everything. The default MV3 CSP applies; do not use `eval` or inline scripts. Embeds use `srcdoc` sandboxed iframes: verify they still load in the extension context (some providers block framing; that is a provider limitation, say so in the README).

---

## 9. Constraints and "do not" list
- **Do not** commit API keys or tokens. Use `.env` locally; the proxy holds server-side keys.
- **Do not** use `v-html`/`innerHTML` with user or remote data (except through the sandboxed embed iframe or after sanitising).
- **Do not** use remote scripts (CDN `<script>`), analytics by default, or global `button` styles.
- **Do not** delete user data during migration.
- **Do not** hard-code a person's name or city anywhere.
- **Do not** use `allow-same-origin` with `allow-scripts` on the embed iframe.
- Keep dependencies minimal; avoid adding a UI framework (the design is small enough for plain CSS + tokens).

---

## 10. Open decisions (ask the owner before assuming)
1. **Vue 3 + Vite rebuild** (recommended) vs. incremental fixes to the Vue 2 source?
2. Default background: **Scenes** (recommended) or **Photos**?
3. Keep an Unsplash mode? If yes: serverless proxy, or user-supplied key?
4. Keep the five canvas effects, or only the built-in scene stars/fireflies?
5. Keep rich-text notes (CKEditor, large) or switch to a textarea / lighter editor?
6. Analytics: remove entirely, or keep an opt-in privacy-friendly option?
7. Where should `dan_game` and `test.html` go (separate repos, or deleted)?
8. Weather location: city search, browser geolocation, or both? Default units?
9. Is cross-device sync wanted (`chrome.storage.sync`), or local-only?
10. Does the owner want the greeting to include their name (setting)?

---

## 11. Sources and verification notes
- Open-Meteo (no key, non-commercial): https://open-meteo.com/ , terms: https://open-meteo.com/en/terms , pricing/limits: https://open-meteo.com/en/pricing. Confirm limits and attribution before release.
- NASA APOD: https://github.com/nasa/apod-api (see archive notice, parameters `count`, `media_type`, `copyright`).
- ZenQuotes: https://docs.zenquotes.io/?p=101 (5 requests/IP/30s on free tier; attribution; CORS needs a key).
- Quotable: https://github.com/lukePeavey/quotable (public hosting status unconfirmed).
- Pexels API: https://www.pexels.com/en-US/api (new key issuance paused at time of review).
- Unsplash API: attribution and hotlinking rules apply; current rate limits were **not** verified in this review.
- API terms and availability change; re-check each before building on it.
- The prototype uses **sample content** (weather "18° Clear", a 4-day streak, example tasks and notes, embed samples: a "Focus music" player and "Sprint board"). Replace all of it with real data.
