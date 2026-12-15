# Dune Rex

An open-world 3D desert game. You roam as a pixel T-rex, collect 15 golden eggs, jump cacti, climb rocks and fight off diving pterosaurs while day turns to night.

The game is one static page, `index.html`, plus self-hosted Three.js r128 and fonts in `vendor/`. It makes no third-party requests.

## Controls

| | Phone | PC |
|---|---|---|
| Run | Drag the left half of the screen | WASD / arrow keys |
| Look | Drag the right half | Drag with the mouse, scroll to zoom |
| Jump (press twice for a double jump) | JUMP button | Space |
| Dash | DASH button | Shift or E |
| Start / restart | Tap the button | Click, or press Enter |

When a red ring appears under you, a pterosaur is about to dive. Run out of the ring, or jump into the pterosaur to stomp it. Every third knockout gives back a heart, and resting in the oasis heals you.

## Develop

```bash
npm ci
npx playwright install chromium
npm run serve     # http://127.0.0.1:4173/
npm run check     # static checks
npm test          # Playwright play tests, desktop + mobile
```

CI (`.github/workflows/ci.yml`) runs the static checks, then the desktop and mobile play tests. On failure it uploads screenshots and traces. See `AGENTS.md` for how the play tests work.

Three.js and the fonts are vendored. To update them: download the new `three.min.js` from cdnjs, check its sha512 against cdnjs's SRI value, and bump the comment in `index.html`. Fonts are the latin subsets of Silkscreen and Rubik from Google Fonts (SIL OFL, licenses in `vendor/fonts/`).
