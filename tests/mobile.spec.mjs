// Thumb controls on a phone-sized touch screen.
import { test, expect } from "@playwright/test";
import { openGame, startGame, state, landed, waitGame, fontsLoaded } from "./helpers.mjs";

test("tapping Start dismisses both cards and shows thumb controls", async ({ page }) => {
  const errors = await openGame(page);
  await expect(page.locator("#howTouch")).toBeVisible();
  await expect(page.locator("#ovEnd")).toBeHidden();   // regression: [hidden] used to lose to display:grid
  await startGame(page);
  await expect(page.locator("#controls")).toBeVisible();
  await expect(page.locator("#keys")).toBeHidden();
  expect(await fontsLoaded(page)).toBe(true);
  expect(errors).toEqual([]);
});

test("Jump and Dash buttons work, one tap = one jump", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  await page.tap("#bJump");
  await page.waitForFunction(() => !window.__dr.P.onGround);
  expect((await state(page)).jumps).toBe(1);
  await landed(page);
  await page.tap("#bDash");
  await page.waitForFunction(() => window.__dr.P.dashCD > 0);
});

test("left-thumb stick runs while the right thumb taps Jump", async ({ page }) => {
  await openGame(page);
  await startGame(page);
  await landed(page);
  const s0 = await state(page);
  const cdp = await page.context().newCDPSession(page);
  const jump = await page.locator("#bJump").boundingBox();
  const stick = { x: 80, y: 600, id: 1 }, held = { ...stick, y: 550 };
  const J = { x: jump.x + jump.width / 2, y: jump.y + jump.height / 2, id: 2 };
  const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [stick]);
  await touch("touchMove", [held]);
  await expect(page.locator("#stick")).toBeVisible();
  await waitGame(page, 0.5);
  await touch("touchStart", [held, J]);
  await page.waitForFunction(() => !window.__dr.P.onGround);
  await touch("touchEnd", [held]);
  await touch("touchEnd", []);
  const s1 = await state(page);
  expect(Math.hypot(s1.x - s0.x, s1.z - s0.z)).toBeGreaterThan(2);
  await expect(page.locator("#stick")).toBeHidden();
});
