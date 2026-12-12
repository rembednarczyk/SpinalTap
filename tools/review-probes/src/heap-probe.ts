/**
 * The heap probe of `pnpm lublin:pomiary` (ADR-0122 P1): a game over the map's tiles round the start, `steps` steps
 * at each leg (the start, then the quay's east), with or without the stream's `release` (ADR-0115 B3c8a), and the heap
 * after three full collections at the end. Read from the sources of one checkout (`root`) and written as JSON; run by
 * Vitest inside the checkout, one run a process (the heap is the process's). Replaces the probe each step of B3c8
 * wrote anew (`zz-mem-probe.test.ts`, decision of 12.12).
 */
import { readFile } from "node:fs/promises";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import type * as Core from "../../../packages/core/src/index.ts";
import type * as Tiles from "../../../packages/sim/src/content/lublin/tiles.ts";

/** The legs: the start (`START` of the tests) and the quay's east (the fixture of the tiles' registry). */
export const HEAP_LEGS = [
  { name: "START", x: 319.6, z: -64.9 },
  { name: "QUAY_EAST", x: 2800, z: 400 },
] as const;

export interface HeapProbeOptions {
  readonly root: string;
  readonly out: string;
  readonly release: boolean;
  readonly steps: number;
}

export interface HeapRun {
  readonly release: boolean;
  /** `heapUsed` after the collections, MB. */
  readonly heapMb: number;
  /** The content tiles held at the boot and after the legs. */
  readonly tilesBoot: number;
  readonly tilesAfter: number;
  /** The stream had no `release` option (a ref before B3c8a): the run with `release` is the run without. */
  readonly noRelease: boolean;
  readonly ms: number;
}

interface Session {
  readonly screen: string;
  readonly sim: { player(): { position: Core.Vec3; prevPosition: Core.Vec3 } | null };
  newGame(): void;
  step(input: unknown): void;
  render(alpha: number): void;
}

const until = async (what: string, ok: () => boolean): Promise<void> => {
  const end = performance.now() + 60_000;
  while (!ok()) {
    if (performance.now() > end) throw new Error(`heap probe: ${what} after a minute`);
    await new Promise((r) => setTimeout(r, 1));
  }
};

/** Runs the probe over the checkout at `root` and writes its `HeapRun` to `out`; `reset` gives a fresh module graph. */
export const runHeapProbe = async (o: HeapProbeOptions, reset: () => void): Promise<HeapRun> => {
  setFlagsFromString("--expose-gc");
  const gc = runInNewContext("gc") as () => void;
  const t0 = performance.now();
  const imp = async <T>(path: string): Promise<T> => (await import(join(o.root, path))) as T;
  const MAP = join(o.root, "packages/app/public/map");
  // The legs' heights over the whole city the setup installed, before the session's own graph.
  const { groundY } = await imp<{ groundY: (x: number, z: number) => number }>("packages/sim/src/content/lublin/terrain.ts");
  const legs = HEAP_LEGS.map((at) => ({ x: at.x, y: groundY(at.x, at.z), z: at.z }));
  const tiles = await imp<typeof Tiles>("packages/sim/src/content/lublin/tiles.ts");
  const port: Core.MapTilePort = {
    index: async () => JSON.parse(await readFile(join(MAP, "index.json"), "utf8")) as Core.MapTileIndex,
    load: async (id, layer) => JSON.parse(await readFile(join(MAP, `${id}.${layer}.json`), "utf8")) as unknown,
    routes: async () => JSON.parse(await readFile(join(MAP, "traffic-routes.json"), "utf8")) as unknown,
  };
  const held = await tiles.openMapTiles(port, HEAP_LEGS[0]);
  const tilesBoot = held.registry.tilesIn().length;
  const stream = new tiles.MapTileStream(held, port, { release: o.release });
  const noRelease = !("release" in tiles.MapTileStream.prototype);
  reset();
  const { EMPTY_INPUT } = await imp<typeof Core>("packages/core/src/index.ts");
  const { MemorySaveStore, SavePersistence } = await imp<{ MemorySaveStore: new () => object; SavePersistence: new (s: object) => object }>("packages/persistence/src/index.ts");
  const { createUiStore } = await imp<{ createUiStore: () => object }>("packages/ui/src/index.ts");
  const { FakeRender } = await imp<{ FakeRender: new () => object }>("packages/app/test/story-helpers.ts");
  const story = (await imp<{ STORY_SOURCE: unknown }>("packages/narrative/src/index.ts")).STORY_SOURCE;
  const { GameSession } = await imp<{ GameSession: new (deps: object) => Session }>("packages/app/src/game-session.ts");
  const deps = { render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story, seed: () => 41, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high", traffic: "high" };
  const s = new GameSession({ ...deps, tiles: stream });
  s.newGame();
  await until("the session is not playing", () => s.screen === "playing");
  for (const at of legs) {
    const p = s.sim.player()!;
    p.position = p.prevPosition = { ...at };
    s.render(0);
    await until(`the tiles round (${at.x}; ${at.z}) are not in`, () => stream.ready(at));
    for (let k = 0; k < o.steps; k++) {
      s.step(EMPTY_INPUT);
      s.render(0);
    }
  }
  for (let i = 0; i < 3; i++) gc();
  const heapMb = Math.round((process.memoryUsage().heapUsed / 1048576) * 10) / 10;
  const result: HeapRun = { release: o.release, heapMb, tilesBoot, tilesAfter: held.registry.tilesIn().length, noRelease, ms: Math.round(performance.now() - t0) };
  writeFileSync(o.out, JSON.stringify(result));
  return result;
};
