# ⲠⲀ ϪⲞⲘ — A magical invitation

A complete Arabic RTL invitation for the deacons' conference, built with Vue 3 Composition API, TypeScript, Vite, GSAP, SVG, Canvas and Web Audio. Enter a name, receive an owl-delivered envelope, open its wax seal, and watch an original carved wand write the personalized letter in glowing ink.

The original Arabic and Coptic invitation content is preserved. Conference dates and location are read-only. Names and RSVP responses stay in browser session memory: there is no registration, analytics, external RSVP request or connected organizer database. Refreshing clears that memory.

## Run locally

Use Node.js `^22.18.0` or `>=24.12.0` and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To preview on a phone on the same network, run `npm run dev -- --host 0.0.0.0` and use the computer's local network address.

```sh
npm run typecheck
npm run build
npm run preview
```

`npm run build` runs `vue-tsc --noEmit` before creating the production `dist/` directory. `npm run preview` serves that build for a final local check.

## Experience and implementation

The scene state machine in `src/composables/useInvitation.ts` follows:

```text
INTRO → NAME_ENTRY → OWL_DELIVERY → ENVELOPE → OPENING → WRITING → COMPLETED → RSVP
```

Scene guards prevent repeated delivery/opening triggers. Replay restarts delivery and writing with the current name; change-name returns to the entry form. Empty and whitespace-only names are rejected, and multiple-word Arabic and English names are supported.

The writing system waits for `document.fonts.ready`, measures actual rendered line positions with DOM `Range.getClientRects()`, and reveals complete, naturally shaped text through SVG masks. Arabic characters are never split into individual DOM elements. A GSAP timeline synchronizes the wand tip with each line's reveal boundary, gives the visitor's name a slower golden accent and underline, and recalculates geometry after resizing.

Canvas dust and trails use bounded particle counts, lower mobile frame rates, and hidden-tab pausing. The interface uses safe-area spacing, dynamic viewport units and vertical scrolling for long content. System reduced-motion settings shorten transitions and reveal the letter immediately; the skip control also completes the writing. Keyboard users can submit a name with Enter and open the envelope using its button.

Audio is synthesized locally with the Web Audio API: ambience, wind, wings, paper, seal and magic cues require no downloaded soundtrack. Playback begins only after visitor interaction, and the sound control can mute it. Every interaction works with sound disabled. Fonts are bundled locally through Fontsource: Amiri, Aref Ruqaa and Noto Sans Coptic; the page does not depend on Google Fonts at runtime.

## Project layout

```text
src/
  components/       Scene illustrations, parchment, writing, RSVP and controls
  composables/      Scene state, writing timeline, audio and canvas particles
  data/invitation.ts
  services/rsvp.ts
  assets/           Global invitation styles and bundled asset imports
public/
  art/              Original castle artwork and provenance
  textures/         Original parchment SVG
tests/              Desktop and touch/mobile Playwright coverage
artifacts/          Test reports, traces and scene screenshots
```

## Change conference information

Edit the text fields in `src/data/invitation.ts`, preserving UTF-8 encoding and the exact Coptic title `ⲠⲀ ϪⲞⲘ`. Dates are Arabic text, so update their day names, numerals and year together. Review the entry screen, letter, document title and any repeated conference labels after changing the title or subtitle. Rebuild and check the full letter on narrow and wide screens after copy changes.

## Connect a real RSVP backend

`src/services/rsvp.ts` defines the adapter contract:

```ts
interface RSVPService {
  submit(response: {
    name: string
    answer: 'yes' | 'no'
    answeredAt: string
  }): Promise<{ destination: 'local' | 'server' }>
}
```

The default adapter records only the latest response in session memory and returns `{ destination: 'local' }`. The invitation explicitly tells visitors their response is not sent to the conference committee.

To connect Google Sheets, Firebase or another service, replace `rsvpService.submit` with a request to your own server or serverless endpoint. The endpoint should validate inputs, apply appropriate access/rate controls, and write to the destination using server-side credentials. Never put a Sheets service-account key, Firebase admin credential or other secret in the client bundle or a `VITE_*` environment variable.

Return `{ destination: 'server' }` only after the server confirms a successful write. Add pending/disabled-button and failure/retry handling to the RSVP flow, and show organizer-delivery success only after that promise resolves successfully. Update the local-only note to reflect the real adapter and its confirmed result. A network error must leave the response unconfirmed rather than showing a success celebration.

## Deploy

**Vercel:** import the repository, select the Vite framework preset, use `npm run build` as the build command and `dist` as the output directory. Select a Node version compatible with `package.json`. This version needs no environment variables or backend.

**Netlify:** import the repository. The included `netlify.toml` sets `npm run build`, publishes `dist`, and caches hashed assets. Select a compatible Node version in the site's build settings.

Both deploy the same static output. If a real RSVP endpoint is later added, configure its server-side secrets in the hosting provider and update the adapter's endpoint accordingly.

## Checks and screenshots

The production build and both browser acceptance tests pass. The tests cover the complete desktop sequence, wand and ink alignment, live resizing, both local RSVP responses, replay, skipping, mute persistence, and Arabic/English names up to 100 characters at 320px, 390px and 768px widths. No browser console errors, missing external assets, or RSVP network writes were observed. Rerun after changes:

```sh
npm run test:e2e
```

The Playwright configuration starts or reuses Vite on `http://localhost:5173`, uses installed Chrome when found on Windows and otherwise Edge, and tests desktop plus a touch/mobile viewport. Override the browser channel when needed:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome' # or 'msedge'
npm run test:e2e
```

The selected browser must be installed. Reports go to `artifacts/playwright-report`, failure traces and screenshots to `artifacts/test-results`, and captured invitation scenes to `artifacts/screenshots`. Mobile emulation does not replace a final check on iPhone Safari and the actual WhatsApp/Instagram in-app browsers.

## Artwork and attribution

The original castle environment is saved at `public/art/moonlit-hall.jpg`. It was created with the built-in ImageGen tool and optimized to a 237 KB JPEG. The exact generation prompt and provenance are recorded in [public/art/ARTWORK.md](public/art/ARTWORK.md).

The parchment texture at `public/textures/parchment.svg`, animated candles and carved wand are original code-native SVG artwork. The snowy owl adapts and extends the white-feather SVG construction in the supplied invitation. All audio is synthesized; no movie soundtrack or franchise artwork is included. Font packages include their respective open-source license files in `node_modules/@fontsource/`.

