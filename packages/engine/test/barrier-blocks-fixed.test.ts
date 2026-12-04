import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type EntityId, type RenderPort, type StreetPropItem, barrierVariant } from "@seki/core";
import { ScenerySync, WORLD_SCENERY, WORLD_SCENERY_CATALOG, worldSceneryId } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { fixedFurniture } from "../src/renderer/mapcity/fixed-furniture";
import { StreetProps, type StreetPropsDeps } from "../src/renderer/mapcity/street-props";

/**
 * Which block a map barrier joins does not hang on the way the player came (#1349): the scenery
 * comes in rings by chunks (ADR-0115), the blocks with furniture are the city table's.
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

describe("the map barriers' blocks (#1349)", () => {
  it("puts a barrier in the same block whether the furniture's view came before it, after it or not at all", () => {
    const table = fixedFurniture(() => [
      { id: 1, items: bench, at: ORIGIN },
      { id: 2, items: barriers, at: ORIGIN },
    ]);
    const before = make(table);
    before.spawn(1, bench, ORIGIN);
    before.spawn(2, barriers, ORIGIN);
    const after = make(table);
    after.spawn(2, barriers, ORIGIN);
    after.spawn(1, bench, ORIGIN);
    const alone = make(table);
    alone.spawn(2, barriers, ORIGIN);
    for (const p of [before, after, alone]) expect([...barrierBlocks(p).values()]).toEqual(["1:-1"]);
    // A view the table does not hold (another scene's, a test's) keeps the blocks held: alone, its own.
    const other = make(table);
    other.spawn(2, [...barriers], ORIGIN);
    expect([...barrierBlocks(other).values()]).toEqual(["1:-2"]);
  });

  it("reads 'before' in the table's order, not the ids': a tile's ids may run against it (ADR-0115 commit 6)", () => {
    // The bench's view first in the table under the higher id (a later tile's), the barriers' second.
    const table = fixedFurniture(() => [
      { id: 9, items: bench, at: ORIGIN },
      { id: 2, items: barriers, at: ORIGIN },
    ]);
    const alone = make(table);
    alone.spawn(2, barriers, ORIGIN);
    expect([...barrierBlocks(alone).values()]).toEqual(["1:-1"]);
    // The other way round in the table, the barriers come first: their own block, whatever the ids.
    const first = make(fixedFurniture(() => [
      { id: 2, items: barriers, at: ORIGIN },
      { id: 9, items: bench, at: ORIGIN },
    ]));
    first.spawn(9, bench, ORIGIN);
    first.spawn(2, barriers, ORIGIN);
    expect([...barrierBlocks(first).values()]).toEqual(["1:-2"]);
  });

  it("gives every barrier of Lublin the block the whole city in its order gives it, after the metro to Nabrzeże and back", () => {
    const whole = make();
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
