// Keyboard + mouse play on a PC browser.
import { test, expect } from "@playwright/test";
import { openGame, startGame, state, landed, waitGame, fontsLoaded } from "./helpers.mjs";

test("start card shows keyboard controls and Enter starts the game", async ({ page }) => {
  const errors = await openGame(page);
  await expect(page.locator("#howKeys")).toBeVisible();
  await expect(page.locator("#howTouch")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.locator("#ovStart")).toBeHidden();
  await expect(page.locator("#keys")).toBeVisible();
  await expect(page.locator("#controls")).toBeHidden();
  expect(await page.evaluate(() => window.__dr.playing)).toBe(true);
  expect(await fontsLoaded(page)).toBe(true);
  expect(errors).toEqual([]);
});

test("WASD runs, Space jumps and double jumps, Shift dashes", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  const s0 = await state(page);

  await page.keyboard.down("w");
  await waitGame(page, 0.7);
  await page.keyboard.up("w");
  const s1 = await state(page);
  expect(Math.hypot(s1.x - s0.x, s1.z - s0.z)).toBeGreaterThan(4);   // ~10.5 u/s top speed

  await landed(page);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => !window.__dr.P.onGround && window.__dr.P.y > 0.5 + window.__dr.groundAt(window.__dr.P.x, window.__dr.P.z));
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__dr.P.jumps === 2);
  await landed(page);

  await page.keyboard.press("Shift");
  await page.waitForFunction(() => window.__dr.P.dashCD > 0);
  await page.keyboard.press("e");   // E is the alternate dash key; cooldown means this one is ignored
});

test("arrow keys run too and do not scroll the page", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  const s0 = await state(page);
  await page.keyboard.down("ArrowLeft");
  await waitGame(page, 0.5);
  await page.keyboard.up("ArrowLeft");
  const s1 = await state(page);
  expect(Math.hypot(s1.x - s0.x, s1.z - s0.z)).toBeGreaterThan(2.5);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("mouse drag turns the camera and the wheel zooms", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  const s0 = await state(page);
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(800, 330, { steps: 8 });
  await page.mouse.up();
  const s1 = await state(page);
  expect(Math.abs(s1.camYaw - s0.camYaw)).toBeGreaterThan(0.3);

  await page.mouse.wheel(0, 300);
  await page.waitForFunction(d0 => window.__dr.camDist > d0, s0.camDist);
});

test("Space after clicking Sound jumps and does not toggle sound again", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  await page.click("#mute");
  expect((await state(page)).muted).toBe(true);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => !window.__dr.P.onGround);
  expect((await state(page)).muted).toBe(true);
  await expect(page.locator("#mute")).toHaveText("SOUND OFF");
});

test("Enter on the end card starts a new run", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await page.evaluate(() => window.__dr.endGame(false));
  await expect(page.locator("#ovEnd")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#ovEnd")).toBeHidden();
  expect((await state(page)).hearts).toBe(3);
});
