# Onboard

A calm, time-aware start-of-day dashboard and Chrome New Tab extension.

## Features

- **Time-aware layered scenes:** Dawn, Day, Dusk, Night, and Auto (time-of-day) landscapes with crossfading skies, drifting clouds, shooting stars, fireflies, and subtle pointer parallax.
- **Optional photo backgrounds:** Curated offline collection, NASA Astronomy Picture of the Day (APOD), or user-supplied Unsplash API key, rendered beneath legibility scrims with photo credits and 24-hour caching.
- **Clock & greeting:** 12-hour / 24-hour toggleable serif clock with seconds bar, date chip, and optional personalised greeting.
- **Weather:** Open-Meteo current conditions and daily high/low with city search, browser geolocation (only on user action), °C / °F toggle, and 15-minute local cache.
- **Today's focus:** Daily goal with step checklist, add/remove steps, progress bar, confetti celebration, and local ISO-date streak tracking.
- **Quotes:** Local, lazy-loaded quote chunks with favourite heart persistence and configurable auto-rotation.
- **Notes, Focus Timer, Breathe, & Sandboxed Embeds:**
  - Plain-text notes with live word count and optional lazy-loaded rich-text editor.
  - 15 / 25 / 50 min focus timer with SVG progress ring and optional gentle completion chime.
  - 4-second inhale / 4-second exhale breathing guide.
  - Sandboxed `<iframe sandbox="allow-scripts allow-popups allow-presentation">` embeds that unmount when closed unless **Keep running when hidden** is enabled. (Note: third-party sites that block framing via `X-Frame-Options` or `frame-ancestors` cannot load inside iframes due to provider restrictions.)
- **Accessibility & motion:** Keyboard-navigable controls, visible focus rings, `>= 44x44px` touch targets, and full `prefers-reduced-motion` support (plus an in-app Reduce Motion override).

## Development

```bash
npm ci
npm run dev      # Start local Vite dev server
npm test         # Run unit & component tests
npm run build    # Typecheck and build dist/
```

## Install as a Chrome Extension (Manifest V3)

1. Run `npm ci && npm run build` (or download a release build of `dist/`).
2. Open [chrome://extensions/](chrome://extensions/) in Google Chrome.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `dist/` directory.
5. Open a new tab to launch Onboard.

## GitHub Pages

Pushes to `master` or `main` automatically build `dist/` and deploy it via `.github/workflows/deploy.yml`.

## Data & Privacy

- By default, goals, steps, notes, embeds, favourite quotes, and preferences are stored locally in `localStorage` under `onboard:v2:*` keys (with automatic non-destructive migration from legacy keys). Legacy keys are retained after migration.
- Optional Google sign-in syncs settings, the last search, goals/history, notes, embeds, quote favourites, and weather location through Firebase Authentication and Cloud Firestore. Image/weather caches stay on the device. When both local and cloud copies exist for a new account, Onboard asks which copy to use; choosing cloud data first saves a local backup.
- To enable cloud sync, create a Firebase project, enable Google in Authentication, create a Firestore database, and deploy `firestore.rules`. Copy `.env.example` to `.env.local` and fill in the Firebase Web App values. Add the deployed site domain and `localhost` to Firebase Authentication's authorized domains. For GitHub Pages builds, set the five `VITE_*` values as repository Actions variables. For the Chrome extension, set `VITE_CHROME_EXTENSION_ID` to its stable extension ID, add `chrome-extension://<ID>` to Firebase's authorized domains, and keep the hosted sign-in URL in `public/offscreen.js` and its matching manifest CSP source aligned with the deployed site. Never commit `.env.local`.
- Firestore documents are isolated by Firebase user ID. Google sign-in and sync are unavailable until Firebase is configured.
- No analytics or tracking scripts are included.
- Optional network requests are made only when enabled/configured:
  - **Open-Meteo** (`api.open-meteo.com`, `geocoding-api.open-meteo.com`) for weather when a city or location is set.
  - **NASA APOD** (`api.nasa.gov`) or **Unsplash** (`api.unsplash.com`, using your own key) when Photo background mode is selected.
  - **Firebase Authentication / Cloud Firestore** when Google sign-in is enabled.

## Credits & Fonts

- Self-hosted open-source fonts: **Instrument Serif** and **DM Sans** (SIL Open Font License 1.1).
- Built with Vue 3, Vite, Pinia, DOMPurify, and Tiptap.
