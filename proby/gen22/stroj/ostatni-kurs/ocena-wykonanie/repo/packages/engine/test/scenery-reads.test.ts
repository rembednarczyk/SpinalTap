import type { RenderPort } from "@seki/core";
import { type ChunkDef, ScenerySync, WORLD_CHUNKS, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { heldTable } from "../src/renderer/held-table";
import { GAME_SCENERY } from "../src/renderer/scenery-held";
import { SIGN_REACH } from "../src/renderer/signage-plan";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * The engine reads the chunks' props round the player only (ADR-0115 C2): the renderer reads none when made, then those of
 * the far ring the map city holds (the signage, the stand-ins) and their neighbours within the signs' reach, and a chunk
 * off the map's tiles (W-3's hall) with the tile's chunk under it. The port passes on the views of a few chunks only.
 */

const START = { x: 319.6, z: -64.9 };
const NABRZEZE = { x: 2690, z: 100 };
const PASSED = new Set(["stare-miasto-0-0", "nabrzeze-1-1"]);
const W3 = "nabrzeze-w3";

const someOf = (renderer: BabylonRenderer): RenderPort =>
  ({
    spawn: (id, view, t) => PASSED.has(GAME_SCENERY.locate(id)?.chunk ?? "") && renderer.spawn(id, view, t),
    despawn: (id, reason) => PASSED.has(GAME_SCENERY.locate(id)?.chunk ?? "") && renderer.despawn(id, reason),
  }) as Partial<RenderPort> as RenderPort;

/** Syncs till nothing changes (two slots a sync after the first). */
const settle = (sync: ScenerySync, at: { x: number; z: number }) => {
  let before: string | null = null;
  for (let i = 0; i < 40 && before !== sync.slots().join(); i++) {
    before = sync.slots().join();
    sync.sync(at, []);
  }
};

const gap = (a: ChunkDef["bounds"], b: ChunkDef["bounds"]) => Math.hypot(Math.max(a.minX - b.maxX, 0, b.minX - a.maxX), Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ));
const bounds = (id: string) => WORLD_CHUNKS.find((c) => c.id === id)!.bounds;
/** Chunks of the table within the signs' reach of the ones given. */
const reach = (ids: readonly string[]) => new Set(WORLD_CHUNKS.filter((c) => ids.some((id) => gap(c.bounds, bounds(id)) <= SIGN_REACH)).map((c) => c.id));

describe("the engine's reads of the chunks' props (ADR-0115 C2)", () => {
  it("maps the table's chunks to the ring held, off-tile ones with the tile's chunk under them, in the table's order", () => {
    let version = 0;
    let held: string[] = [];
    const ring = heldTable(WORLD_CHUNKS, { catalog: WORLD_SCENERY_CATALOG, get version() { return version; }, chunks: () => held }, "far");
    expect(ring()).toEqual([]);
    expect(ring()).toBeNull();
    held = ["nabrzeze-1-1", "stare-miasto-0-0"];
    version++;
    const ids = WORLD_CHUNKS.map((c) => c.id);
    expect(ring()).toEqual(["stare-miasto-0-0", "stare-miasto-trasa-podziemna", "nabrzeze-1-1", W3].sort((a, b) => ids.indexOf(a) - ids.indexOf(b)));
    expect(ring()).toBeNull();
    held = [];
    version++;
    expect(ring()).toEqual([]);
  });

  it("reads none when made, then the far ring's round the start, and after the jump the Nabrzeże's", () => {
    const reads = new Set<string>();
    const world = WORLD_CHUNKS.map((c) => new Proxy(c, { get: (t, k, r) => (k === "props" && reads.add(t.id), Reflect.get(t, k, r) as unknown) }));
    const renderer = nullRenderer({ world, farCity: true });
    expect([...reads]).toEqual([]);
    const sync = new ScenerySync(someOf(renderer), WORLD_SCENERY_CATALOG);
    settle(sync, START);
    renderer.frame(1 / 60);
    const map = (renderer as unknown as { map: { held: { chunks(t: string): string[] } } }).map;
    const held = map.held.chunks("far");
    expect(held).toEqual(["stare-miasto-0-0"]);
    expect(reads.has("stare-miasto-0-0")).toBe(true);
    const start = reach(held);
    expect([...reads].filter((id) => !start.has(id))).toEqual([]);
    expect(reads.size).toBeLessThan(WORLD_CHUNKS.length / 2);

    reads.clear();
    settle(sync, NABRZEZE);
    renderer.frame(1 / 60);
    expect(map.held.chunks("far")).toEqual(["nabrzeze-1-1"]);
    // W-3's hall, off the tiles, comes with the chunk under it.
    expect(reads.has(W3)).toBe(true);
    const nabrzeze = reach(["nabrzeze-1-1", W3]);
    expect([...reads].filter((id) => !nabrzeze.has(id))).toEqual([]);
  });
});
