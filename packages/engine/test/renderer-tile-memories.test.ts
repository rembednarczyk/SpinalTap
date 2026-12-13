import type { EntityId, StreetPropItem } from "@seki/core";
import { TILE_VIEW_BASE } from "@seki/core";
import type { SceneryCatalog, SceneryItem } from "@seki/sim";
import { type LublinChunkData, LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type HeldChunks, LanePlanner } from "../src/renderer/drones/lane-planner";
import type * as SiteSigns from "../src/renderer/mapcity/construction/site-signs";
import { cellBounds, cellKey } from "../src/renderer/mapcity/map-index";
import { MeshSink } from "../src/renderer/mesh-sink";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import type * as Robodogs from "../src/renderer/mapcity/robodogs";
import type * as StepsOsm from "../src/renderer/mapcity/steps-osm";
import { StreetProps } from "../src/renderer/mapcity/street-props";
import { sceneryIndex } from "../src/renderer/scenery-held";
import { type LublinTables, lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { QUAY, START, registryRound, restoreCity, tileContent, tileOfChunk } from "./fixtures/tile-ghosts";

/**
 * The renderer's memories letting go of a tile that left (ADR-0115 B3c8c): what the map city's readers worked out of a
 * chunk (`perMapChunk`, the runs of steps' places, the gateways' dogs) goes with the tile, a read over it fails with the
 * tile's name, and once it is back they give the city's again, or what a tile back with other content gives a fresh
 * module graph. The parts that keep what they made of the chunks held (the scenery's index of ids, the blocks of
 * furniture, the drones' planner) look again when a tile left, even one back by now (`tilesLeftCheck`, as
 * `mapTilesEntered` for tiles in). A whole-city box over the quay's tiles alone lights the building sites' signs there
 * alone (a boot off the start).
 */

const CITY = lublinTables();
afterEach(restoreCity);

/** The error of a read of a chunk of the tile `tile` once it left. */
const gone = (tile: string): RegExp => new RegExp(`^chunk [a-z_-]+-\\d-\\d: its tile is not loaded, .* \\(map tile ${tile}\\)`);

/** The registry round the start in the tile slot, modules loaded over it from now on (the quay has no steps and no gateways). */
const overStart = () => {
  const registry = registryRound(START);
  setLublinTables(registry.tables);
  vi.resetModules();
  return registry;
};

type Run = NonNullable<LublinChunkData["stepRuns"]>[number];

/** A run of steps listed by the chunks of one tile alone, and a band of steps along its middle: what the run's steps give it depends on that tile alone. */
const quayRun = (): { readonly tile: string; readonly ring: { x: number; z: number }[] } => {
  const listing = new Map<string, Set<string>>();
  for (const c of LUBLIN_CHUNKS) for (const r of c.stepRuns ?? []) listing.set(r.id, (listing.get(r.id) ?? new Set()).add(tileOfChunk(c.id)));
  const c = LUBLIN_CHUNKS.find((k) => (k.stepRuns ?? []).some((r) => listing.get(r.id)!.size === 1))!;
  const run: Run = c.stepRuns!.find((r) => listing.get(r.id)!.size === 1)!;
  const [ax, az, bx, bz] = run.run as readonly number[] as [number, number, number, number];
  const len = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
  const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
  const at = (s: number, o: number) => ({ x: mx + ux * s - uz * o, z: mz + uz * s + ux * o });
  return { tile: tileOfChunk(c.id), ring: [at(-1, -0.5), at(1, -0.5), at(1, 0.5), at(-1, 0.5)] };
};

/** The tile's content with the runs of steps of its chunks taken out. */
const withoutRuns = (id: string) => {
  const c = tileContent(id);
  for (const chunk of (c.chunks as { chunks: { stepRuns?: unknown }[] }).chunks) delete chunk.stepRuns;
  return c;
};

describe("the renderer's memories letting go of a tile that left (ADR-0115 B3c8c)", () => {
  it("a chunk's runs of steps and their places: fail over a tile gone, the city's once back, a fresh graph's for other content", async () => {
    const { tile, ring } = quayRun();
    const city = ((await import("../src/renderer/mapcity/steps-osm")) as typeof StepsOsm).osmStepCount(ring);
    expect(city).toBeGreaterThan(0);
    const registry = overStart();
    const steps = (await import("../src/renderer/mapcity/steps-osm")) as typeof StepsOsm;
    expect(steps.osmStepCount(ring)).toBe(city);
    const placed = steps.placesKept();
    expect(placed).toBeGreaterThan(0);
    registry.leave(tile);
    // Nothing of the tile kept: the reads fail with its name, its runs' places are gone.
    expect(() => steps.osmStepCount(ring)).toThrow(gone(tile));
    expect(steps.placesKept()).toBeLessThan(placed);
    registry.enter(tile, tileContent(tile));
    expect(steps.osmStepCount(ring)).toBe(city);
    // Back with other content between two reads: what a fresh graph over that content gives.
    registry.leave(tile);
    registry.enter(tile, withoutRuns(tile));
    const back = steps.osmStepCount(ring);
    vi.resetModules();
    const fresh = ((await import("../src/renderer/mapcity/steps-osm")) as typeof StepsOsm).osmStepCount(ring);
    expect(back).toBe(fresh);
    expect(back).not.toBe(city);
  });

  it("the gateways' dogs: those of a tile gone go with it, and a block of the quay has the city's again once it is back", async () => {
    const all = ((await import("../src/renderer/mapcity/robodogs")) as typeof Robodogs).gateDogs();
    const registry = overStart();
    const dogs = (await import("../src/renderer/mapcity/robodogs")) as typeof Robodogs;
    const under = (d: { readonly at: { readonly x: number; readonly z: number } }) => LUBLIN_CHUNKS.find((c) => d.at.x >= c.bounds.minX && d.at.x < c.bounds.maxX && d.at.z >= c.bounds.minZ && d.at.z < c.bounds.maxZ);
    const dog = all.find((d) => under(d)?.district === "targ")!;
    const block = cellBounds(cellKey(dog.at.x, dog.at.z, PROP_BLOCK), PROP_BLOCK);
    const inBlock = all.filter((d) => d.at.x >= block.minX && d.at.x < block.maxX && d.at.z >= block.minZ && d.at.z < block.maxZ);
    expect(dogs.gateDogsIn(block)).toEqual(inBlock);
    const kept = dogs.dogsKept();
    expect(kept).toBeGreaterThan(0);
    const tile = tileOfChunk(under(dog)!.id);
    registry.leave(tile);
    expect(dogs.dogsKept()).toBeLessThan(kept);
    registry.enter(tile, tileContent(tile));
    expect(dogs.gateDogsIn(block)).toEqual(inBlock);
  });

  it("the building sites' signs over a whole-city box with the quay's tiles alone in: none off them read", async () => {
    const box = { minX: -1e5, maxX: 1e5, minZ: -1e5, maxZ: 1e5 };
    const city = ((await import("../src/renderer/mapcity/construction/site-signs")) as typeof SiteSigns).planSiteSigns(new MeshSink(), box, {}, false);
    expect(city).toBeGreaterThan(0);
    setLublinTables(registryRound(QUAY).tables);
    vi.resetModules();
    const signs = (await import("../src/renderer/mapcity/construction/site-signs")) as typeof SiteSigns;
    const quay = signs.planSiteSigns(new MeshSink(), box, {}, false);
    expect(quay).toBeLessThan(city);
  });
});

/** The city's tables with a count of tiles that left and the chunks whose content is not what it was since `gone` grew. */
const leaving = (): LublinTables & { leave(...ids: string[]): void } => {
  let left = 0;
  const since = new Map<string, number>();
  const tables: LublinTables & { leave(...ids: string[]): void } = {
    ...CITY,
    left: () => left,
    keptSince: (id, n) => (since.get(id) ?? -1) < n,
    leave: (...ids) => {
      left++;
      for (const id of ids) since.set(id, left - 1);
    },
  };
  setLublinTables(tables);
  return tables;
};

describe("the renderer's parts over the chunks held looking again once a tile left (ADR-0115 B3c8c)", () => {
  it("the scenery's index counts a tile's ranges afresh once a chunk of it left, also when back with other views", () => {
    const tables = leaving();
    const [a, b] = ["nabrzeze-0-0", "nabrzeze-0-1"];
    const counts = new Map([[a, 2], [b, 3]]);
    const item = {} as SceneryItem;
    const catalog: SceneryCatalog = {
      chunks: () => [{ id: a, tile: 0 }, { id: b, tile: 0 }] as unknown as ReturnType<SceneryCatalog["chunks"]>,
      itemsOf: (c, t) => (t === "far" ? Array.from({ length: counts.get(c)! }, () => item) : []),
      viewId: (c, _t, i) => TILE_VIEW_BASE + (c === a ? 0 : counts.get(a)!) + i,
    };
    const index = sceneryIndex(catalog);
    const id = (TILE_VIEW_BASE + 3) as EntityId;
    expect(index.locate(id)).toEqual({ chunk: b, tier: "far", i: 1 });
    counts.set(a, 4);
    tables.leave(a);
    expect(index.locate(id)).toEqual({ chunk: a, tier: "far", i: 3 });
  });

  it("a block of furniture whose dogs read a chunk of a tile that left is baked again, also when the tile is back by now", () => {
    const tables = leaving();
    const scene = new Scene(new NullEngine());
    const props = new StreetProps({ scene, materials: new ToonMaterials(scene), quality: "low", now: () => 0 });
    // Brama Krakowska's block: its dogs read the chunks round the gate.
    const bench = { prop: "bench", x: 487, y: 0, z: -87.2, yaw: 0, variant: 0 } as unknown as StreetPropItem;
    props.spawn(1 as EntityId, [bench], { x: 0, y: 0, z: 0 });
    expect(props.flush()).toBe(true);
    expect(props.flush()).toBe(false);
    tables.leave("nabrzeze-0-0");
    expect(props.flush()).toBe(false);
    const block = cellBounds(cellKey(487, -87.2, PROP_BLOCK), PROP_BLOCK);
    const near = LUBLIN_CHUNKS.find((c) => c.bounds.minX <= block.maxX && c.bounds.maxX >= block.minX && c.bounds.minZ <= block.maxZ && c.bounds.maxZ >= block.minZ)!;
    tables.leave(near.id);
    expect(props.flush()).toBe(true);
    props.despawn(1 as EntityId);
    props.flush();
  });

  it("the drones' planner plans a chunk afresh once its tile left, not from the parts and the plan it kept", () => {
    const tables = leaving();
    const asked: string[] = [];
    let version = 0;
    let far: readonly string[] = ["nabrzeze-0-0"];
    const held: HeldChunks = {
      catalog: { chunks: () => [], itemsOf: (c, t) => (t === "far" && asked.push(c), []), viewId: () => 0 as EntityId },
      get version() {
        return version;
      },
      chunks: (tier) => (tier === "far" ? far : []),
    };
    const planner = new LanePlanner({ held, chunk: () => undefined, groundAt: () => 0, now: () => 0 });
    const run = (f: readonly string[]) => {
      far = f;
      version++;
      planner.run(Number.POSITIVE_INFINITY);
    };
    // A plan asks for the chunk's far views twice: its canyon drones' parts and the patrols' items.
    run(["nabrzeze-0-0"]);
    run([]);
    run(["nabrzeze-0-0"]);
    // The same chunks again: the plan kept.
    expect(asked.length).toBe(2);
    run([]);
    tables.leave("nabrzeze-0-0");
    run(["nabrzeze-0-0"]);
    // Planned afresh, the parts too.
    expect(asked.length).toBe(4);
  });
});
