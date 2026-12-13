import { writeFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { startNewGame, step, waitForGame, waitForPlay } from "./helpers";

/**
 * The game lets go of the map's tiles it left (ADR-0115 B3c8d3, the browser's part of B3c8d): the page's JS heap after
 * a full GC, with the tiles in memory, at the start, on the east of the quay and back at the start. Far from the start's
 * part of the city its tiles are out and the heap is lower; back at the start it is where it was (no leak by the round
 * trip). The picture does not hold once the tiles of a teleport came in (`tilesAt` before it): a tile kept in the
 * hysteresis band does not want a traffic layer not in yet (v1657). The numbers go to the report's attachment `heap.json`
 * (`HEAP_OUT` writes them to a file too), the measure the steps of ADR-0115 compare against main.
 */
const START = { x: 319.6, z: -64.9 };
/** The east of the quay (QUAY of `tiles:measure`), past the start's tiles' unload radius. */
const QUAY = { x: 2800, z: 400 };
/** Frames drawn after the teleport while the picture must not hold. */
const STILL_FRAMES = 30;
/** How much the heap back at the start may be above the first one (noise of the GC and of the caches that grow once). */
const LEAK_SLACK = 1.1;

/** The page's JS heap after two full GCs, MB. */
const heap = async (page: Page): Promise<number> => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = (await cdp.send("Runtime.getHeapUsage")) as { usedSize: number };
  await cdp.detach();
  return Math.round((usedSize / 2 ** 20) * 10) / 10;
};

interface Stop {
  readonly heap: number;
  readonly ms: number;
  readonly content: readonly string[];
  readonly traffic: readonly string[];
  /** Frames the picture held after the teleport, the tiles round the point brought in before it. */
  readonly held: number;
}

/** The player to (x, z) with the tiles round it brought in first, then frames till the city drawn round her settles. */
const go = async (page: Page, x: number, z: number): Promise<Stop> => {
  const t0 = Date.now();
  // The tiles and the teleport in one task: no frame pumps round the old place between them and lets the new ones go.
  const before = await page.evaluate(
    async ([px, pz]) => {
      await window.__seki!.tilesAt(px!, pz!);
      window.__seki!.teleport(px!, pz!);
      return window.__seki!.tiles()!.heldFrames;
    },
    [x, z],
  );
  const drawn = await page.evaluate(() => window.__seki!.frames?.() ?? 0);
  await page.waitForFunction((n) => (window.__seki!.frames?.() ?? 0) >= n, drawn + STILL_FRAMES, { timeout: 120_000 });
  const tiles = (await page.evaluate(() => window.__seki!.tiles()))!;
  await step(page, 10);
  await page.waitForFunction(() => window.__seki!.citySettled(), null, { timeout: 240_000 });
  await step(page, 10);
  return { heap: await heap(page), ms: Date.now() - t0, content: tiles.content, traffic: tiles.traffic, held: tiles.heldFrames - before };
};

test("the tiles left go with their memory and the picture does not hold (ADR-0115 B3c8d3)", async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?seed=7&audio=off");
  await waitForGame(page);
  await startNewGame(page);
  await waitForPlay(page);
  expect(await page.evaluate(() => window.__seki!.tiles()), "the game streams its tiles").not.toBeNull();
  const start = await go(page, START.x, START.z);
  const quay = await go(page, QUAY.x, QUAY.z);
  const back = await go(page, START.x, START.z);
  const out = { start, quay, back };
  await test.info().attach("heap.json", { body: JSON.stringify(out, null, 1), contentType: "application/json" });
  if (process.env.HEAP_OUT) writeFileSync(process.env.HEAP_OUT, `${JSON.stringify(out)}\n`);
  console.log(`HEAP ${JSON.stringify({ start: [start.heap, start.ms, start.content.length], quay: [quay.heap, quay.ms, quay.content.length], back: [back.heap, back.ms, back.content.length] })}`);
  expect(errors).toEqual([]);
  // The start's tiles the quay does not want are out there, and back at the start the same tiles are in as at first.
  const gone = start.content.filter((id) => !quay.content.includes(id));
  expect(gone.length, `start ${start.content.join(" ")}, quay ${quay.content.join(" ")}`).toBeGreaterThan(0);
  expect(back.content).toEqual(start.content);
  expect(quay.heap).toBeLessThan(start.heap);
  expect(back.heap).toBeLessThan(start.heap * LEAK_SLACK);
  expect([start.held, quay.held, back.held], "frames held after the tiles came in (v1657)").toEqual([0, 0, 0]);
});
