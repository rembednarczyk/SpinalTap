import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { freeze, gameState, startNewGame, step, teleport, waitForPlay } from "./helpers";

/**
 * ADR-0127 stage 2: letting go of the Alchemia pavilion's ladder (`content/alchemia/pavilion.ts`)
 * 3 m over the ground shows the drop from “Jumping Down” and lands as before. The game runs it in
 * the browser end to end: on the rungs by walking into the foot, up, the jump button, the flight,
 * the landing. With `SHOTS` set the frame 0.25 s into the drop goes there (`ladder-drop.png`), seen
 * from the side, for the eye; the pose itself is checked in `packages/engine/test/ladder-off-clips.test.ts`.
 */

/** The pavilion's ladder (`PAVILION_LADDER`): its line, the ground at its foot and the roof, facing east onto the wall. */
const LADDER = { key: "alchemia-pavilion", x: 424.1, z: -1.25, bottom: -0.786, top: 3.85 } as const;
const EAST = Math.PI / 2;
/** Let go this high over the ground (metres): over the 1.5 m of the drop, under the 4.04 m of the way out over the top. */
const HEIGHT = 3;

test("letting go of the Alchemia pavilion's ladder high shows the drop and lands", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/?seed=3&models=off");
  await startNewGame(page);
  await waitForPlay(page);
  await freeze(page);
  await step(page, 1, { toggleCamera: true });
  // West of the foot, facing the wall: walking on puts her on the rungs.
  await teleport(page, LADDER.x - 0.9, LADDER.z, EAST, 0, LADDER.bottom);
  await step(page, 5);
  await step(page, 30, { moveZ: 1 });
  expect((await gameState(page)).climbing).toBe(LADDER.key);
  for (let i = 0; i < 30 && ((await gameState(page)).player?.y ?? 0) - LADDER.bottom < HEIGHT; i++) await step(page, 10, { moveZ: 1 });
  const on = await gameState(page);
  expect(on.climbing).toBe(LADDER.key);
  expect(on.player!.y - LADDER.bottom).toBeGreaterThanOrEqual(HEIGHT);
  expect(on.player!.y).toBeLessThan(LADDER.top - 0.6);
  // Seen from the south-west, level with the drop.
  const y = on.player!.y;
  await page.evaluate(([a, b]) => window.__seki!.view(a!, b!), [{ x: LADDER.x - 3.5, y: y - 0.2, z: LADDER.z - 4 }, { x: LADDER.x - 0.6, y: y - 0.2, z: LADDER.z }] as const);
  await step(page, 1, { jump: true });
  await step(page, 14);
  const off = await gameState(page);
  expect(off.climbing).toBeNull();
  expect(off.airborne).toBe(true);
  // Pushed off the wall, falling: the simulation's drop is the same as before the clip.
  expect(off.player!.x).toBeLessThan(LADDER.x - 0.2);
  expect(off.player!.y).toBeLessThan(y);
  if (process.env.SHOTS) {
    const drawn = await page.evaluate(() => window.__seki!.frames!());
    await page.waitForFunction((n) => window.__seki!.frames!() >= n + 2, drawn, { timeout: 30_000 });
    const png = await page.evaluate(() => window.__seki!.capture!());
    writeFileSync(join(process.env.SHOTS, "ladder-drop.png"), Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
  }
  // On the ground west of the ladder, standing.
  await step(page, 60);
  const landed = await gameState(page);
  expect(landed.airborne).toBe(false);
  expect(landed.climbing).toBeNull();
  expect(Math.abs(landed.player!.y - LADDER.bottom)).toBeLessThan(0.3);
  expect(landed.hp).toBeGreaterThan(0);
});
