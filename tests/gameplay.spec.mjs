// Game rules, play-tested through the real loop. Runs in the desktop project only (see playwright.config.mjs); input differences live in desktop/mobile specs.
import { test, expect } from "@playwright/test";
import { openGame, startGame, state, landed, placeDino, waitGame } from "./helpers.mjs";

test("every egg can be reached: perches are within double-jump height", async ({ page }) => {
  await openGame(page);
  const rises = await page.evaluate(() => window.__dr.eggs.map(e => {
    let low = Infinity;
    for (let r = 2; r <= 6; r += 1) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2; low = Math.min(low, window.__dr.terrainH(e.x + Math.cos(a) * r, e.z + Math.sin(a) * r));
    }
    return e.y - 1.1 - low;   // eggs float 1.1 above whatever they sit on
  }));
  // Double jump peaks near 5 units; the ledge grab adds ~1.5. Keep a margin.
  for (const r of rises) expect(r).toBeLessThan(3.6);
});

test("double jump + ledge grab climbs a perch rock and collects its egg", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  const perch = await page.evaluate(() => {
    const d = window.__dr;
    const i = d.eggs.findIndex(e => d.solids.some(s => s.rock && s.x === e.x && s.z === e.z));
    const s = d.solids.find(s => s.x === d.eggs[i].x && s.z === d.eggs[i].z);
    return { i, x: s.x, z: s.z, r: s.r, top: s.top };
  });
  expect(perch.i).toBeGreaterThanOrEqual(0);
  // Take a run-up like a player would: start 6 units out, jump near the rock, double jump at the top of the arc.
  await placeDino(page, perch.x + perch.r + 6, perch.z);
  await page.evaluate(() => { window.__dr.camYaw = Math.PI / 2; });   // camera forward = (-sin yaw, -cos yaw) = -x
  await landed(page);
  await page.keyboard.down("w");
  await page.waitForFunction(p => window.__dr.P.x - p.x < p.r + 3.2, perch, { polling: 16 });
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__dr.P.vy < 4, null, { polling: 16 });
  await page.keyboard.press("Space");
  await page.waitForFunction(i => window.__dr.eggs[i].got, perch.i);
  await page.keyboard.up("w");
  expect((await state(page)).eggsGot).toBe(1);
});

/** Make the nearest pterosaur start a dive at the dino right now. */
async function summonAttack(page) {
  await page.evaluate(() => {
    const d = window.__dr;
    d.attackCD = 0;
    d.pteros.forEach(p => { p.cd = 0; p.pos.set(d.P.x + 12, d.P.y + 16, d.P.z + 8); p.cx = d.P.x; p.cz = d.P.z; });
  });
  await page.waitForFunction(() => window.__dr.attacker && window.__dr.attacker.state === "windup");
  await page.evaluate(() => { window.__dr.attackCD = 1e9; });   // no follow-up attacks during the test
}

test("a pterosaur attack is telegraphed with a ring, aim line and warning banner", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await summonAttack(page);
  await expect(page.locator("#warn")).toBeVisible();
  await expect(page.locator("#warnText")).toContainText("IN THE RING");
  expect(await page.evaluate(() => { const a = window.__dr.attacker; return a.marker.visible && a.line.visible; })).toBe(true);
});

test("jumping into a diving pterosaur stomps it without losing a heart", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  const before = await state(page);
  await summonAttack(page);
  const ptero = await page.evaluate(() => window.__dr.pteros.indexOf(window.__dr.attacker));
  await page.waitForFunction(() => {
    const d = window.__dr, a = d.attacker;
    return a && a.state === "dive" && a.pos.distanceTo({ x: d.P.x, y: d.P.y + 1.3, z: d.P.z }) < 8;
  }, null, { polling: 16 });
  await page.keyboard.press("Space");
  await page.waitForFunction(i => window.__dr.pteros[i].state === "stunned", ptero);
  const after = await state(page);
  expect(after.hearts).toBe(before.hearts);
  expect(after.score).toBe(before.score + 50);
});

test("running out of the locked ring dodges the dive", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  await summonAttack(page);
  await page.waitForFunction(() => window.__dr.attacker.locked);
  await page.keyboard.down("d");
  await page.waitForFunction(() => !window.__dr.attacker, null);
  await page.keyboard.up("d");
  expect((await state(page)).hearts).toBe(3);
});

test("standing still in the ring gets you hit", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  await summonAttack(page);
  await page.waitForFunction(() => window.__dr.P.hearts < 3);
});

test("night is lit: moonlight stays bright enough to see", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await page.evaluate(() => { window.__dr.dayT = 0.75; });
  await page.waitForFunction(() => window.__dr.nightness() > 0.9);
  await waitGame(page, 0.3);
  // Average brightness of the screen centre (the ground around the dino), from a real screenshot.
  const shot = await page.screenshot({ clip: { x: 440, y: 300, width: 400, height: 300 } });
  const lum = await page.evaluate(async b64 => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = new OffscreenCanvas(img.width, img.height), g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, img.width, img.height).data; let s = 0;
    for (let i = 0; i < px.length; i += 4) s += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
    return s / (px.length / 4);
  }, shot.toString("base64"));
  expect(lum).toBeGreaterThan(70);
});

test("collecting all 15 eggs wins the game", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  for (let i = 0; i < 15; i++) {
    await page.evaluate(i => { const e = window.__dr.eggs[i], P = window.__dr.P; Object.assign(P, { x: e.x, y: e.y - 1, z: e.z, vx: 0, vz: 0, vy: 0 }); }, i);
    await page.waitForFunction(i => window.__dr.eggs[i].got, i);
  }
  await expect(page.locator("#ovEnd")).toBeVisible();
  await expect(page.locator("#endTitle")).toHaveText("ALL EGGS HOME");
  await expect(page.locator("#sEggs")).toHaveText("15/15");
});

test("losing all hearts ends the run", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  for (let i = 0; i < 3; i++) await page.evaluate(() => { window.__dr.P.inv = 0; window.__dr.hurt(window.__dr.P.x + 1, window.__dr.P.z); });
  await expect(page.locator("#ovEnd")).toBeVisible();
  await expect(page.locator("#endTitle")).toHaveText("THE DUNES WIN");
});

test("the oasis heals", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await page.evaluate(() => { window.__dr.P.inv = 0; window.__dr.hurt(window.__dr.P.x + 1, window.__dr.P.z); });
  await landed(page);
  await placeDino(page, 70 + 14, -55);
  await page.waitForFunction(() => window.__dr.P.hearts === 3);
});
