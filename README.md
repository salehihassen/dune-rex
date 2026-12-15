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

## Hosting (Railway, dino.salehh.dev)

Railway builds the `Dockerfile`: a pinned Caddy image holding only `index.html`, `vendor/` and the `Caddyfile`. Because a Dockerfile is present, Railway uses it instead of Railpack, which would otherwise see `package.json` and build a Node app.

The Caddyfile:
- serves `/health` for Railway's health check
- sets a strict Content-Security-Policy that allows only this domain, and rejects framing
- sends `index.html` with `no-cache`, so a deploy reaches players immediately
- caches `vendor/` for a day

Only those three things go into the image (`.dockerignore` is an allowlist), so `package.json`, tests and docs return 404.

One-time setup in Railway (its own project, separate from the site):
1. Create a new project and choose Deploy from GitHub repo, then pick this repo (branch `main`). Railway finds the `Dockerfile` and builds it.
2. In the service settings, set the healthcheck path to `/health` and turn on "Wait for CI", so Railway deploys only after the GitHub Actions checks pass. Watch paths are optional: `index.html`, `vendor/**`, `Caddyfile`, `Dockerfile`.
3. In Settings > Networking, add the custom domain `dino.salehh.dev` and choose port `8080` if Railway asks for the target port. Railway shows a CNAME target and a TXT verification record.
4. Add both records at the DNS provider for `salehh.dev`. The domain won't verify without the TXT record. If the DNS is on Cloudflare with the proxy on, set SSL/TLS to Full. Railway issues the TLS certificate.

Caddy listens on `$PORT`, which Railway sets, and falls back to 8080 without it.

To update the vendored files: download the new `three.min.js` from cdnjs, check its sha512 against cdnjs's SRI value, and bump the comment in `index.html`. Fonts are the latin subsets of Silkscreen and Rubik from Google Fonts (SIL OFL, licenses in `vendor/fonts/`).
