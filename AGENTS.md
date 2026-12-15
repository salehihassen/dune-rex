# AGENTS.md

Dune Rex is a single-page 3D browser game: the game lives in `index.html` (inline CSS + JS), with Three.js r128 and the fonts self-hosted in `vendor/`. There is no build step. It deploys to Railway as a Caddy Docker image (see README > Hosting) behind a CSP that allows only its own origin, so never add a CDN, Google Fonts or any other third-party URL. `npm run check` rejects them. It must stay playable on a phone (touch) and on a PC (keyboard + mouse).

## Play-test before you finish your turn

Reading the code is not enough. Many bugs here only show up when the game runs: an overlay that won't dismiss, a button that never fires, an egg nobody can reach, a ledge you can't climb. Whenever you change gameplay, controls, UI or the world, **play-test the change before ending your turn** whenever the environment allows it:

1. `npm run check` runs the static checks (the script parses, required elements exist, the `[hidden]` rule is present, no external URLs, vendored files exist).
2. `npm test` runs the Playwright play tests for desktop (keyboard + mouse) and mobile (Pixel 7 touch).
3. **Add or update a test that plays the mechanic you touched.** Drive it with real input (`page.keyboard`, `page.mouse`, `page.tap`, CDP touch events for multitouch) and assert on game state, the way `tests/gameplay.spec.mjs` does. A new mechanic gets a new test.
4. For visual changes such as lighting, HUD, overlays or effects, take a screenshot (`page.screenshot`) and look at it. If the change affects both form factors, check desktop and phone sizes.

If you can't play-test (no browser, no network for the CDN, a sandbox without WebGL), say so plainly in your final message and list what went unverified. Don't report a gameplay change as working when you only read the code.

## How the tests drive the game

- Opening `/?test` exposes `window.__dr`, a small hook with the player `P`, `input`, `eggs`, `pteros`, `solids`, `clock`, setters for `attackCD`, `dayT` and `camYaw`, and helpers (`hurt`, `endGame`, `groundAt`). It doesn't exist without `?test`. Extend it when a test needs more state, and keep it read-mostly.
- **Wait on game time or game state, never wall-clock time.** Each frame is clamped to 50 ms, and CI renders WebGL in software (SwiftShader) at about 5–10 fps, so the game runs slower than real time. Use `waitGame(page, seconds)` or `page.waitForFunction(...)` from `tests/helpers.mjs`, not `waitForTimeout`.
- `startGame(page)` holds pterosaur attacks off (`attackCD = 1e9`) so movement tests stay deterministic. Pterosaur tests summon an attack explicitly.
- The world layout comes from a fixed seed (`mulberry32(20261213)`), so egg and rock positions are stable across runs. Changing world generation can move eggs, so re-run the reachability tests.

## Gameplay rules worth protecting

- Every egg must be reachable. A double jump peaks around 5 units and the ledge grab adds about 1.5; egg perches are capped at `PERCH_MAX` (3.2) above the surrounding ground.
- A pterosaur dive must always be telegraphed by its ring, aim line and warning banner. Only one pterosaur attacks at a time. The ring locks before impact so the player can run out of it. Jumping into it stomps it, and dashing into it smashes it.
- Night must stay readable. A test checks screen brightness at night.
- Overlays rely on `[hidden]{display:none!important}`. Any element with its own `display` needs that rule, so don't remove it.
- Changes to `Caddyfile`, `Dockerfile` or `vendor/` must be checked against the built image, not only `scripts/serve.mjs`. The local server sends no CSP.
- Touch buttons listen to touch, pointer and mouse events with a 120 ms de-dupe. One tap must equal one jump.

## Commands

```bash
npm ci && npx playwright install chromium   # first time
npm run serve                                # http://127.0.0.1:4173/  (add ?test for the hook)
npm run check                                # static checks
npm test                                     # all play tests
npm run test:desktop | npm run test:mobile   # one form factor
docker build -t dune-rex . && docker run --rm -e PORT=8080 -p 8080:8080 dune-rex   # the production image
BASE_URL=http://127.0.0.1:8080 npx playwright test -g "Start"   # play-test that image (catches CSP breakage)
```
