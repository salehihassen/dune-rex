import { expect } from "@playwright/test";

/** Open the game with the ?test hook and fail on any page error. */
export async function openGame(page) {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  // CSP blocks show up as console errors, not page errors.
  page.on("console", m => { if (m.type() === "error" && /Content Security Policy|Refused to/i.test(m.text())) errors.push(m.text()); });
  await page.goto("/?test");
  await page.waitForFunction(() => window.__dr && window.THREE);
  await expect(page.locator("#ovStart")).toBeVisible();
  return errors;
}

/** Start a run the way a player would on this device, then hold off pterosaur attacks unless a test wants one. */
export async function startGame(page, { calm = true } = {}) {
  const touch = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  if (touch) await page.tap("#startBtn"); else await page.click("#startBtn");
  await expect(page.locator("#ovStart")).toBeHidden();
  await expect(page.locator("#ovEnd")).toBeHidden();
  await page.waitForFunction(() => window.__dr.playing);
  if (calm) await page.evaluate(() => { window.__dr.attackCD = 1e9; });
}

export const state = page => page.evaluate(() => {
  const d = window.__dr, P = d.P;
  return { x: P.x, y: P.y, z: P.z, vy: P.vy, onGround: P.onGround, jumps: P.jumps, dashT: P.dashT, dashCD: P.dashCD,
    hearts: P.hearts, score: d.score, eggsGot: d.eggsGot, playing: d.playing, camYaw: d.camYaw, camDist: d.camDist, muted: d.muted };
});

/** Wait for `seconds` of game time. The loop clamps frames to 50 ms, so on slow CI GPUs game time runs slower than wall time. */
export async function waitGame(page, seconds) {
  const t0 = await page.evaluate(() => window.__dr.clock);
  await page.waitForFunction(([t0, s]) => window.__dr.clock - t0 >= s, [t0, seconds]);
}

/** Wait for the dino to settle on the ground. */
export const landed = page => page.waitForFunction(() => window.__dr.P.onGround && Math.abs(window.__dr.P.vy) < 0.01);

/** Put the dino at a spot on the ground, standing still. */
export const placeDino = (page, x, z) => page.evaluate(([x, z]) => {
  const P = window.__dr.P;
  Object.assign(P, { x, z, y: window.__dr.groundAt(x, z), vx: 0, vy: 0, vz: 0, onGround: true, jumps: 0, dashT: 0, inv: 0 });
}, [x, z]);

/** The self-hosted pixel and body fonts actually loaded (not a silent fallback). */
export const fontsLoaded = page => page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([document.fonts.load("700 20px Silkscreen"), document.fonts.load("400 14px Rubik")]);
  return document.fonts.check("700 20px Silkscreen") && document.fonts.check("400 14px Rubik");
});
