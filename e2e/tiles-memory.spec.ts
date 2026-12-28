import { writeFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { startNewGame, step, waitForGame, waitForPlay } from "./helpers";

/**
 * The game lets go of the map's tiles it left (ADR-0115 B3c8d3, the browser's part of B3c8d): the page's JS heap after
 * a full GC, with the tiles in memory, at the start, on the east of the quay and back at the start. Far from the start's
 * part of the city its tiles are out and the heap is lower; back at the start it is where it was (no leak by the round
 * trip). The picture does not hold once the tiles of a teleport came in (`tilesAt` before it): a tile kept in the
 * hysteresis band does not want a traffic layer not in yet (v1657). The numbers go to the report's attachment `heap.json`
 * (`HEAP_OUT` writes them to a file too), the measure the steps of ADR-0115 compare against main. Without the characters'
 * models (`models=off`): they are no tile's, and loading them took some 45 s and 160 MB of the heap.
 */
const START = { x: 319.6, z: -64.9 };
/** The east of the quay (QUAY of `tiles:measure`), past the start's tiles' unload radius. */
const QUAY = { x: 2800, z: 400 };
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
  /** From the call for the tiles to the heap measured; of it, the tiles brought in and the city settled after the teleport. */
  readonly ms: number;
  readonly tilesMs: number;
  readonly settleMs: number;
  readonly content: readonly string[];
  readonly traffic: readonly string[];
  /** Frames the picture held from the teleport till the city settled and a frame was drawn, the tiles round the point brought in before it. */
  readonly held: number;
  /** Frames drawn in that time (`frames()`: only those the GPU's pacer lets through, a few a second without a GPU). */
  readonly drawn: number;
}

/** The held and drawn frames so far. */
const counts = (page: Page) => page.evaluate(() => ({ held: window.__seki!.tiles()!.heldFrames, drawn: window.__seki!.frames?.() ?? 0 }));

/**
 * The player to (x, z) with the tiles round it brought in first, then frames till the city drawn round her settles:
 * the picture must not hold in any of them (v1657). The settling is the window, not a count of frames drawn, which
 * the pacer lets through at its own pace without a GPU (CI drew fewer than 30 in 2 min at the start).
 */
const go = async (page: Page, x: number, z: number): Promise<Stop> => {
  const t0 = Date.now();
  // The tiles and the teleport in one task: no frame pumps round the old place between them and lets the new ones go.
  const before = await page.evaluate(
    async ([px, pz]) => {
      await window.__seki!.tilesAt(px!, pz!);
      window.__seki!.teleport(px!, pz!);
      return { held: window.__seki!.tiles()!.heldFrames, drawn: window.__seki!.frames?.() ?? 0 };
    },
    [x, z],
  );
  const t1 = Date.now();
  await step(page, 10);
  await page.waitForFunction(() => window.__seki!.citySettled(), null, { timeout: 240_000 });
  // The quay settles in under half a second, on a slow server before the pacer lets a frame through (G-2038): the window lasts till one is drawn.
  await page.waitForFunction((drawn) => (window.__seki!.frames?.() ?? 0) > drawn, before.drawn, { timeout: 60_000 });
  await step(page, 10);
  const after = await counts(page);
  const t2 = Date.now();
  const tiles = (await page.evaluate(() => window.__seki!.tiles()))!;
  return { heap: await heap(page), ms: Date.now() - t0, tilesMs: t1 - t0, settleMs: t2 - t1, content: tiles.content, traffic: tiles.traffic, held: after.held - before.held, drawn: after.drawn - before.drawn };
};

test("the tiles left go with their memory and the picture does not hold (ADR-0115 B3c8d3)", async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?seed=7&audio=off&models=off");
  await waitForGame(page);
  await startNewGame(page);
  await waitForPlay(page);
  expect(await page.evaluate(() => window.__seki!.tiles()), "the game streams its tiles").not.toBeNull();
  // Each stop is logged and attached as it is measured: a run that stops on the way still says how far and how fast it got.
  const out: Record<string, Stop> = {};
  const at = async (name: string, x: number, z: number): Promise<Stop> => {
    const stop = await go(page, x, z);
    out[name] = stop;
    const { content, traffic, ...rest } = stop;
    console.log(`HEAP ${name} ${JSON.stringify({ ...rest, content: content.length, traffic: traffic.length })}`);
    return stop;
  };
  let start: Stop, quay: Stop, back: Stop;
  try {
    start = await at("start", START.x, START.z);
    quay = await at("quay", QUAY.x, QUAY.z);
    back = await at("back", START.x, START.z);
  } finally {
    await test.info().attach("heap.json", { body: JSON.stringify(out, null, 1), contentType: "application/json" });
    if (process.env.HEAP_OUT) writeFileSync(process.env.HEAP_OUT, `${JSON.stringify(out)}\n`);
  }
  expect(errors).toEqual([]);
  // The start's tiles the quay does not want are out there, and back at the start the same tiles are in as at first.
  const gone = start.content.filter((id) => !quay.content.includes(id));
  expect(gone.length, `start ${start.content.join(" ")}, quay ${quay.content.join(" ")}`).toBeGreaterThan(0);
  expect(back.content).toEqual(start.content);
  expect(quay.heap).toBeLessThan(start.heap);
  expect(back.heap).toBeLessThan(start.heap * LEAK_SLACK);
  expect([start.held, quay.held, back.held], "frames held after the tiles came in (v1657)").toEqual([0, 0, 0]);
  expect(Math.min(start.drawn, quay.drawn, back.drawn), "frames drawn while the city settled").toBeGreaterThan(0);
});
