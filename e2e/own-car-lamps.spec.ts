import { type Page, expect, test } from "@playwright/test";
import { newGame, step, takesMouse, teleport, waitForGame, waitForPlay } from "./helpers";

/**
 * The lamps of the car she drives (ADR-0134 stage 4) in the running game: the real keys through `BrowserInput` and the
 * loop's step to the renderer's own view of her car (`VehicleViews.own`). `[` flashes her left indicators (drawn), a
 * second `[` puts them out, `]` the right; the brake at speed lights her stops, held till she stands the reversing
 * lamp. What the stalk, the cancel and the pedal do is tested without a browser (engine/test/own-car-lamps,
 * vehicle-own-lamps; app/test/car-lamps); this spec is the wiring.
 */

const lamps = (page: Page) => page.evaluate(() => window.__seki!.ownLamps?.() ?? null);
const side = async (page: Page) => (await lamps(page))?.side;
/** Her car's speed over the ground (m/s). */
const speed = (page: Page) =>
  page.evaluate(() => {
    const sim = window.__seki!.session.sim;
    const v = [...sim.world].find((e) => e.id === sim.session.driving)?.velocity;
    return v ? Math.hypot(v.x, v.z) : 0;
  });

test("her car's lamps: [ and ] flash its indicators, a second press puts them out, the brake lights the stops", async ({ page }) => {
  // The start (some 40 s), the break-in's steps (some 80 s) and the loop's frames of about a second each under SwiftShader.
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Low quality and no character models (as smoke-play): the test is of the keys' way to the lamps, not the picture.
  await page.goto("/?seed=7&models=off&quality=low");
  await waitForGame(page);
  await takesMouse(page);
  await newGame(page);
  await waitForPlay(page);
  // The street of parked cars nearest the start (krakowskie-2-1, a sedan at 312.9, 47.9 in `PARKED_CARS`): the
  // simulation loads the chunk under her alone, so she goes there first; then the nearest sedan's door and its break-in.
  await teleport(page, 312, 44);
  await step(page, 3);
  await page.mouse.click(640, 360);
  expect(await page.evaluate(() => window.__seki!.seatInNearestCar())).toBe(true);
  await expect.poll(() => lamps(page), { timeout: 60_000 }).not.toBeNull();
  // Seated by the clip of getting in, before any key: in first, no reversing lamp (G-1841).
  expect((await lamps(page))?.reversing).toBe(false);

  await page.keyboard.press("BracketLeft");
  await expect.poll(() => side(page), { timeout: 30_000 }).toBe(-1);
  // The flasher is lit half of each 0.67 s: some frame draws it.
  await expect.poll(async () => (await lamps(page))?.drawn ?? 0, { timeout: 30_000 }).toBeGreaterThan(0);
  await page.keyboard.press("BracketLeft");
  await expect.poll(() => side(page), { timeout: 30_000 }).toBe(0);
  await page.keyboard.press("BracketRight");
  await expect.poll(() => side(page), { timeout: 30_000 }).toBe(1);

  // Off the mark by the debug step (the loop would take a minute of frames), then the brake held: the loop's next steps
  // light the stops. Held on till she stands (the debug step again), the box selects reverse: the reversing lamp.
  await page.evaluate(() => window.__seki!.step(90, { moveZ: 1 }));
  expect(await speed(page)).toBeGreaterThan(3);
  expect((await lamps(page))?.tail).toBeLessThan(1);
  await page.keyboard.down("KeyS");
  await expect.poll(async () => (await lamps(page))?.tail, { timeout: 30_000 }).toBe(1);
  await page.evaluate(() => window.__seki!.step(240, { moveZ: -1 }));
  await expect.poll(async () => (await lamps(page))?.reversing, { timeout: 30_000 }).toBe(true);
  await page.keyboard.up("KeyS");
  expect(errors).toEqual([]);
});
