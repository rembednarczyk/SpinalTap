import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type EntityId, type RenderPort, type StreetPropItem, type ViewDescriptor, barrierVariant, tileOfBounds, tileSlot } from "@seki/core";
import { MAP_CHUNKS, ScenerySync, type SceneryChunk, type SceneryItem, WORLD_SCENERY, WORLD_SCENERY_CATALOG, chunkedSceneryCatalog, sceneryCatalog, worldSceneryId, worldSceneryOf } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { PIECE_REACH, chunkedFurniture } from "../src/renderer/mapcity/fixed-furniture";
import { StreetProps, type StreetPropsDeps } from "../src/renderer/mapcity/street-props";
import { sceneryIndex } from "../src/renderer/scenery-held";

/**
 * Which block a map barrier joins does not hang on the way the player came (#1349): the scenery
 * comes in rings by chunks (ADR-0115), the blocks with furniture are the city's, read per chunk (ADR-0115 C1).
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const make = (furniture?: StreetPropsDeps["furniture"]) => new StreetProps({ scene, materials, quality: "high", now: () => 0, ...(furniture ? { furniture } : {}) });
const ORIGIN = { x: 0, y: 0, z: 0 };

const wall = barrierVariant({ kind: "wall", length: 3, height: 1, rise: 0, material: "plain" });
const bench: StreetPropItem[] = [{ prop: "bench", x: 300, y: 0, z: -100, yaw: 0, variant: 0 }];
// Block 1:-2 holds this barrier alone: it joins the bench's block 1:-1 next to it.
const barriers: StreetPropItem[] = [{ prop: "barrier", x: 300, y: 0, z: -265, yaw: 0, variant: wall }];

/** Each barrier piece held, by view and place, and its block. */
const barrierBlocks = (props: StreetProps): Map<string, string> => {
  const blocks = (props as unknown as { blocks: Map<string, { pieces: Map<EntityId, { prop: string; x: number; z: number; yaw: number }[]> }> }).blocks;
  const out = new Map<string, string>();
  for (const [key, b] of blocks)
    for (const [id, list] of b.pieces)
      for (const p of list) if (p.prop === "barrier") out.set(`${id}@${p.x.toFixed(2)},${p.z.toFixed(2)},${p.yaw.toFixed(3)}`, key);
  return out;
};

const portOf = (props: StreetProps): RenderPort =>
  ({
    spawn: (id, view, t) => {
      if (view.kind === "street-props") props.spawn(id, view.items, t.position);
    },
    despawn: (id) => props.despawn(id),
  }) as Partial<RenderPort> as RenderPort;

/** A chunk filed in the tile under its centre, as `pnpm osm:build` files it. */
const tiled = (id: string, minX: number, maxX: number, minZ: number, maxZ: number): SceneryChunk => {
  const bounds = { minX, maxX, minZ, maxZ };
  return { id, bounds, tile: tileSlot(tileOfBounds(bounds).col, tileOfBounds(bounds).row) };
};
const viewOf = (chunk: string, items: readonly StreetPropItem[]): SceneryItem => ({ chunk, view: { kind: "street-props", items } as ViewDescriptor, at: ORIGIN });

describe("the map barriers' blocks (#1349)", () => {
  it("puts a barrier in the same block whether the furniture's view came before it, after it or not at all", () => {
    // The bench's view after the barriers' in the list: the block holds furniture all the same (ADR-0115 C1).
    const T = tiled("T", 0, 500, -500, 0);
    const catalog = sceneryCatalog([viewOf("T", barriers), viewOf("T", bench)], () => [T]);
    const id = (i: number) => catalog.viewId("T", "near", i);
    const table = chunkedFurniture(sceneryIndex(catalog));
    const before = make(table);
    before.spawn(id(1), bench, ORIGIN);
    before.spawn(id(0), barriers, ORIGIN);
    const after = make(table);
    after.spawn(id(0), barriers, ORIGIN);
    after.spawn(id(1), bench, ORIGIN);
    const alone = make(table);
    alone.spawn(id(0), barriers, ORIGIN);
    for (const p of [before, after, alone]) expect([...barrierBlocks(p).values()]).toEqual(["1:-1"]);
    // A view the catalog does not hold (another scene's, a test's) keeps the blocks held: alone, its own.
    const other = make(table);
    other.spawn(id(0), [...barriers], ORIGIN);
    expect([...barrierBlocks(other).values()]).toEqual(["1:-2"]);
    const offTiles = make(table);
    offTiles.spawn(2, barriers, ORIGIN);
    expect([...barrierBlocks(offTiles).values()]).toEqual(["1:-2"]);
  });

  it("asks only the chunks whose pieces may reach the blocks round a barrier, each once", () => {
    // The bench's chunk next to the barriers', a third past the blocks round them and the pieces' reach.
    const A = tiled("A", 250, 350, -300, -230);
    const B = tiled("B", 250, 350, -150, -50);
    const off = 2 * 256 + PIECE_REACH + 300;
    const C = tiled("C", 250, 350, -300 - off, -230 - off);
    const views = [viewOf("A", barriers), viewOf("B", bench), viewOf("C", [{ ...bench[0]!, z: -260 - off }])];
    const read: string[] = [];
    const catalog = chunkedSceneryCatalog(() => [A, B, C], (c) => (read.push(c), views.filter((s) => s.chunk === c)));
    const p = make(chunkedFurniture(sceneryIndex(catalog)));
    p.spawn(catalog.viewId("A", "near", 0), barriers, ORIGIN);
    expect([...barrierBlocks(p).values()]).toEqual(["1:-1"]);
    expect(read).toContain("B");
    expect(read).not.toContain("C");
    expect(new Set(read).size).toBe(read.length);
  });

  it("holds every piece of the city's furniture within its chunk's reach", () => {
    let worst = 0;
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      for (const s of worldSceneryOf(c.id)) {
        if (s.view.kind !== "street-props") continue;
        for (const i of s.view.items) {
          const [x, z] = [i.x + s.at.x, i.z + s.at.z];
          if (i.prop !== "barrier") worst = Math.max(worst, Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ)));
        }
      }
    }
    // A room's detail lies furthest out (some 200 m): it goes in the chunk of its first piece.
    expect(worst).toBeGreaterThan(100);
    expect(worst).toBeLessThan(PIECE_REACH);
  });

  it("gives every barrier of Lublin the block the whole city in its order gives it, after the metro to Nabrzeże and back", () => {
    // The whole city in its order with the blocks it holds, as the port took it before the rings (#1349).
    const whole = make({ furnished: () => null });
    WORLD_SCENERY.forEach((s, i) => {
      // Under the ids the game gives them (its map tiles', ADR-0115 commit 6), in the city's order.
      if (s.view.kind === "street-props") whole.spawn(worldSceneryId(i)!, s.view.items, s.at);
    });
    const ref = barrierBlocks(whole);
    const props = make();
    const sync = new ScenerySync(portOf(props), WORLD_SCENERY_CATALOG);
    const START = { x: 319.6, z: -64.9 };
    for (const at of [START, { x: 2690, z: 100 }, START]) for (let f = 0; f < 20; f++) sync.sync(at, []);
    const got = barrierBlocks(props);
    expect(got.size).toBeGreaterThan(1000);
    const moved = [...got].filter(([k, b]) => ref.get(k) !== b);
    expect(moved).toEqual([]);
  });
});
