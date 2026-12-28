import { readFileSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ALCHEMIA_GRIDS } from "../src/content/alchemia/grids";
import { TRASA_FACADE, trasaFacadeOfMap } from "../src/content/kanal-underground";
import { MAP_CHUNKS, SITE_HEIGHTS, rawHeight } from "../src/content/lublin/sites";
import { METRO_ENTRANCE_SITES } from "../src/content/metro";
import { metroGroundOfMap } from "../src/content/metro-ground";
import { METRO_GROUND_TABLE } from "../src/content/metro-ground.generated";
import { metroGroundTable } from "./fixtures/metro-ground-table";
import { type GroundPlanTable, cityGroundPlan, groundPlanTable } from "../src/content/lublin/ground-plan";
import { GROUND_PLAN_TABLE } from "../src/content/lublin/ground-plan.generated";
import { WORLD_CHUNKS, worldNav } from "../src/content/world-map";
import type * as WorldMap from "../src/content/world-map";
import type * as NavGround from "../src/content/nav-ground";
import { planOf } from "../src/world/ground-plan";
import { crowdLanes, crowdLanesOf } from "../src/content/crowd";
import { CROWD_LANE_OVERHANG, RESIDENT_SPOT_OVERHANG, RESIDENT_SPOT_SHIFT } from "../src/content/crowd-reach.generated";
import { CROWD_SPOTS, crowdSpotsOf } from "../src/content/crowd";
import { CROWD_SPOT_SOURCES } from "../src/content/crowd-spots";
import { ACTIVITY_SPOTS, ACTIVITY_SPOT_SOURCES, activitySpotsOf } from "../src/content/activity-spots";
import { nearCrowdLane } from "../src/content/barrier-room";
import { GAME_ACTORS } from "../src/content/street-props";
import { GAME_SCENES } from "../src/content/game-scenes";
import { CROWD_BLOCK_SCENES, bakedSceneBlocks, solidBlocks, surfaceBlocks } from "../src/content/scene-blocks";
import { DISTRICT_M0_PROPS } from "../src/content/district-m0";
import { KANAL_PROPS } from "../src/content/district-kanal";
import { spotAnchor } from "../src/content/lublin/places";
import { groundY } from "../src/content/lublin/terrain";
import { ACTOR_SPOT_SHIFT } from "../src/content/actor-reach.generated";
import { CONTENT_REACH } from "../src/content/lublin/content-reach.generated";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { chunkReads, tileRow } from "./fixtures/content-reach";
import { INDEX } from "./fixtures/tile-registry";
import { terrainBake, terrainBakeText, wholeTerrain } from "./fixtures/terrain-bake";
import { abutmentRamps } from "../src/content/lublin/abutments";
import { TERRAIN_BAKE } from "../src/content/lublin/terrain-bake.generated";
import { SHAPED_TERRAIN } from "../src/content/lublin/terrain";
import { RAMPS, deckHeights } from "../src/content/lublin/terrain-items";
import { deckOf, makeDeck } from "../src/world/deck";
import { WORLD_BARRIERS, barrierCuts } from "../src/content/world-barriers";
import type * as WorldBarriers from "../src/content/world-barriers";
import { BARRIER_CUTS } from "../src/content/lublin/barrier-cuts.generated";

/*
 * What the content baked of the map's terrain so its modules load without the tiles (ADR-0115 B3c5c3b, the curator's
 * W6): the heights the places stand on and the grids Alchemia's pads lie on are the tiles' own. An import that
 * changes one fails here, naming it, instead of shaping the terrain off the map's.
 */

const cm = (y: number): number => Math.round(y * 100) / 100;

describe("the terrain the content baked (ADR-0115 B3c5c3b)", () => {
  it("has the map's own height, to 1 cm, at each place's point", () => {
    for (const [name, p] of Object.entries(SITE_HEIGHTS)) expect(cm(rawHeight(p.x, p.z)), `SITE_HEIGHTS.${name} (lublin/sites.ts)`).toBe(p.y);
  });

  it("has the Trybunał's facade where Trasa Podziemna's vestibule meets it, as the map's outline gives it (B3c6a)", () => {
    expect(trasaFacadeOfMap(), "TRASA_FACADE (kanal-underground.ts)").toEqual(TRASA_FACADE);
  });

  it("has the tiles' grid of each chunk under Alchemia's pads", () => {
    for (const [id, g] of Object.entries(ALCHEMIA_GRIDS)) {
      const t = MAP_CHUNKS.find((c) => c.id === id)?.terrain;
      expect(t && { originX: t.originX, originZ: t.originZ, cell: t.cell }, `ALCHEMIA_GRIDS["${id}"] (alchemia/grids.ts)`).toEqual(g);
    }
  });
});

/*
 * The terrain under the metro's entrances, baked (ADR-0115 B3c6a): the table is what the map's terrain gives under each
 * entrance of the plan, so the entrances are built as they were from the terrain, and without the chunks under them.
 * `CITY_MAP_BAKE=write` (`pnpm map:bake`) writes the table again.
 */

const TABLE = new URL("../src/content/metro-ground.generated.ts", import.meta.url);
const WRITE = process.env.CITY_MAP_BAKE === "write";

describe("the terrain under the metro's entrances, baked (ADR-0115 B3c6a)", () => {
  it("is the table the terrain under the entrances on the map gives", () => {
    const text = metroGroundTable(metroGroundOfMap());
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8"), "the map's terrain and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    // One row an entrance, with the platform's terrain where it has a platform.
    expect(Object.keys(METRO_GROUND_TABLE)).toEqual(METRO_ENTRANCE_SITES.map((e) => `${e.station} ${e.label}`));
    for (const e of METRO_ENTRANCE_SITES) expect(METRO_GROUND_TABLE[`${e.station} ${e.label}`]!.over !== undefined, `${e.station} ${e.label}`).toBe(e.platform !== null);
  });
});

/*
 * The simulation's ground over the city, baked (ADR-0115 B3c6d1): whether any chunk has terrain, its highest point and
 * finest cell, and each deck's chunk, box and kind, as the chunks' terrain and decks give them, so the ground reads a
 * chunk only when a lookup first comes to it. `CITY_MAP_BAKE=write` (`pnpm map:bake`) writes the table again.
 */

const PLAN = new URL("../src/content/lublin/ground-plan.generated.ts", import.meta.url);

/** A number as the table holds it: the shortest text that reads back to it, −0 kept. */
const num = (v: number): string => (Object.is(v, -0) ? "-0" : String(v));

const planText = (t: GroundPlanTable): string =>
  [
    "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the terrain and decks on Lublin's map. Do not edit.",
    "// What the simulation's ground knows of all the city's chunks without reading them (ADR-0115 B3c6d1, `ground-plan.ts`).",
    "// The type written out, not imported from `ground-plan.ts`, which reads this table (no cycle).",
    "export const GROUND_PLAN_TABLE: {",
    "  readonly hasTerrain: boolean;",
    "  readonly maxHeight: number;",
    "  readonly rayStep: number;",
    "  readonly decks: readonly (readonly [string, number, number, number, number, 0 | 1])[];",
    "} = {",
    `  hasTerrain: ${t.hasTerrain},`,
    `  maxHeight: ${num(t.maxHeight)},`,
    `  rayStep: ${num(t.rayStep)},`,
    "  decks: [",
    ...t.decks.map(([id, ...rest]) => `    [${JSON.stringify(id)}, ${rest.map(num).join(", ")}],`),
    "  ],",
    "};",
    "",
  ].join("\n");

describe("the simulation's ground over the city, baked (ADR-0115 B3c6d1)", () => {
  it("is the table the chunks' terrain and decks give", () => {
    const text = planText(groundPlanTable(planOf(WORLD_CHUNKS), WORLD_CHUNKS));
    if (WRITE) writeFileSync(PLAN, text);
    expect(readFileSync(PLAN, "utf8"), "the map's terrain or decks and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    expect(cityGroundPlan(WORLD_CHUNKS)).toEqual(planOf(WORLD_CHUNKS));
    expect(GROUND_PLAN_TABLE.decks.length).toBeGreaterThan(10);
  });
});

/*
 * How far the crowd's lanes reach off their chunks, baked (ADR-0115 B3c6d1): the farthest any point of a chunk's lane
 * (its own or a set piece's in it) lies off that chunk's bounds, along either axis, as the city's lanes give it. A
 * barrier reads the lanes of the chunks within that of it (`barrier-room.ts`). With it (B3c6d1c) how far a resident's
 * spot (the crowd's and the passers-by's) lies from the point it was asked for and off its chunk's bounds: a chunk
 * makes the spots anchored within the first of its bounds alone (`crowd-spot.ts`), a barrier reads the spots of the
 * chunks within the second of it. `pnpm map:bake` writes them again.
 */

/** The farthest a resident's spot lies from its source's anchor and off its chunk's bounds, along either axis. */
const spotReach = (): { shift: number; overhang: number } => {
  const bounds = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
  let [shift, overhang] = [0, 0];
  for (const src of [...CROWD_SPOT_SOURCES(), ...ACTIVITY_SPOT_SOURCES()]) {
    if (typeof src === "string" || !("anchor" in src)) continue;
    for (const s of src.make()) shift = Math.max(shift, Math.abs(s.at.x - src.anchor.x), Math.abs(s.at.z - src.anchor.z));
  }
  for (const s of [...CROWD_SPOTS, ...ACTIVITY_SPOTS]) {
    const b = bounds.get(s.chunk);
    if (!b) throw new Error(`a resident's spot at ${s.at.x}, ${s.at.z} is given to ${JSON.stringify(s.chunk)}, no chunk of the map: no chunk would make it`);
    overhang = Math.max(overhang, b.minX - s.at.x, s.at.x - b.maxX, b.minZ - s.at.z, s.at.z - b.maxZ);
  }
  return { shift, overhang };
};

const REACH = new URL("../src/content/crowd-reach.generated.ts", import.meta.url);

/*
 * The game's scenes' blocks, baked (ADR-0115 B3c6d1e step 3): the footprints the furniture keeps clear of and those the
 * crowd keeps off, as the scenes' props give them, so a reader near a scene's site makes none of its props.
 */

const BLOCKS = new URL("../src/content/scene-blocks.generated.ts", import.meta.url);
const flat = (rs: readonly { minX: number; maxX: number; minZ: number; maxZ: number }[]): string => rs.map((r) => [r.minX, r.maxX, r.minZ, r.maxZ].map(num).join(", ")).join(", ");

describe("the game's scenes' blocks, baked (ADR-0115 B3c6d1e step 3)", () => {
  it("is the table the scenes' props give", () => {
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the game's scenes on Lublin's map. Do not edit.",
      "// Each scene's blocks by their footprints, minX, maxX, minZ, maxZ in a row (ADR-0115 B3c6d1e step 3, `scene-blocks.ts`):",
      "// those on the surface, which the furniture keeps clear of, and the solid ones, which the crowd keeps off.",
      "export const SCENE_BLOCKS = {",
      ...GAME_SCENES.map((s) => `  ${JSON.stringify(s.name)}: {\n    surface: [${flat(surfaceBlocks(s.props))}],\n    solid: [${CROWD_BLOCK_SCENES.has(s.name) ? flat(solidBlocks(s.props)) : ""}],\n  },`),
      "};",
      "",
    ].join("\n");
    if (WRITE) writeFileSync(BLOCKS, text);
    expect(readFileSync(BLOCKS, "utf8"), "the scenes' props and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    for (const s of GAME_SCENES) expect(bakedSceneBlocks(s.name), s.name).toEqual({ surface: surfaceBlocks(s.props), solid: CROWD_BLOCK_SCENES.has(s.name) ? solidBlocks(s.props) : [] });
    // The crowd's scenes are M0's and the Old Town's, whose props `CROWD_BLOCKS` takes.
    expect(GAME_SCENES.filter((s) => CROWD_BLOCK_SCENES.has(s.name)).map((s) => s.props)).toEqual([DISTRICT_M0_PROPS, KANAL_PROPS]);
    expect(() => bakedSceneBlocks("none")).toThrow(/pnpm map:bake/);
  });
});

/*
 * Where the game cuts the map's barriers, baked (ADR-0115 B3c6d1e step 4): each sample of a barrier's line clear or
 * blocked by the content round it (doors, the crowd's lanes and places, the parked cars, the furniture, the decks), as
 * `barrierCuts` gives it from that content, so a chunk's barriers read their lines and the ground under them alone.
 */

const CUTS = new URL("../src/content/lublin/barrier-cuts.generated.ts", import.meta.url);

describe("where the game cuts the map's barriers, baked (ADR-0115 B3c6d1e step 4)", () => {
  // The city's bake is the table's fixture (G-2118: in the test it took up to 60% of the limit in CI).
  let baked: Map<string, number[][]>;
  beforeAll(() => {
    baked = new Map(MAP_CHUNKS.filter((c) => (c.barriers ?? []).length > 0).map((c) => [c.id, c.barriers!.map(barrierCuts)]));
  }, 60_000);

  it("is the table the content round the barriers gives", () => {
    const rows = [...baked].map(([id, cuts]) => `  ${JSON.stringify(id)}: [${cuts.map((b) => `[${b.join(", ")}]`).join(", ")}],`);
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the barriers on Lublin's map. Do not edit.",
      "// Where the game cuts each barrier of a chunk, in its order (ADR-0115 B3c6d1e step 4, `world-barriers.ts`): the number of",
      "// the samples of its line (of a gate, its posts), then each sample where it turns from clear to blocked or back.",
      "export const BARRIER_CUTS: Readonly<Record<string, readonly (readonly number[])[]>> = {",
      ...rows,
      "};",
      "",
    ].join("\n");
    if (WRITE) writeFileSync(CUTS, text);
    expect(readFileSync(CUTS, "utf8"), "the barriers' cuts and the table differ: `pnpm map:bake` writes the table again").toBe(text);
  });

  // The bake reads the content round the barriers, never its own table (as the terrain's, v1617): with every cut of the
  // table one sample later, in a module graph of its own, the barriers' cuts come out the same.
  describe("bakes from the content alone, not from the table it writes", () => {
    // The content loaded anew over a table with every cut moved a sample on, once for the tests below.
    let fresh: typeof WorldBarriers;
    let chunks: typeof MAP_CHUNKS;
    beforeAll(async () => {
      const moved = Object.fromEntries(Object.entries(BARRIER_CUTS).map(([id, rows]) => [id, rows.map(([n, ...at]) => [n!, ...at.map((k) => k + 1)])]));
      vi.doMock("../src/content/lublin/barrier-cuts.generated", () => ({ BARRIER_CUTS: moved }));
      vi.resetModules();
      fresh = (await import("../src/content/world-barriers")) as typeof WorldBarriers;
      chunks = ((await import("../src/content/lublin/sites")) as { MAP_CHUNKS: typeof MAP_CHUNKS }).MAP_CHUNKS;
    }, 60_000);
    afterAll(() => {
      vi.doUnmock("../src/content/lublin/barrier-cuts.generated");
      vi.resetModules();
    });

    // Every other chunk a test (G-2118: the whole city in one took up to 64% of the limit in CI).
    it.each([0, 1])("every other chunk of the map from chunk %i", (from) => {
      const mine = <T,>(all: readonly T[]) => all.filter((_, i) => i % 2 === from);
      expect(chunks.length).toBe(MAP_CHUNKS.length);
      expect(mine(chunks).map((c) => (c.barriers ?? []).map(fresh.barrierCuts))).toEqual(mine(MAP_CHUNKS).map((c) => (c.barriers ?? []).map((b) => [...BARRIER_CUTS[c.id]![c.barriers!.indexOf(b)]!])));
    });

    it("the game over the moved table lays other pieces: the table is what the barriers stand by", () => {
      const [id] = Object.entries(BARRIER_CUTS).find(([, rows]) => rows.some((r) => r.length > 1))!;
      expect(JSON.stringify(fresh.WORLD_BARRIERS[id])).not.toBe(JSON.stringify(WORLD_BARRIERS[id]));
    });
  });
});

describe("how far the crowd's lanes reach off their chunks, baked (ADR-0115 B3c6d1)", () => {
  it("is the table the city's lanes give", () => {
    const spots = spotReach();
    const bounds = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
    let most = 0;
    for (const l of crowdLanes()) {
      const b = bounds.get(l.chunk)!;
      for (const [x, z] of l.points) most = Math.max(most, b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
    }
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the crowd's lanes on Lublin's map. Do not edit.",
      "// The farthest a point of a chunk's crowd lane lies off its bounds, along either axis (ADR-0115 B3c6d1, `barrier-room.ts`).",
      `export const CROWD_LANE_OVERHANG = ${num(most)};`,
      "// The farthest a resident's spot lies from the point it was asked for, along either axis (ADR-0115 B3c6d1c, `crowd-spot.ts`).",
      `export const RESIDENT_SPOT_SHIFT = ${num(spots.shift)};`,
      "// The farthest a resident's spot lies off its chunk's bounds, along either axis (ADR-0115 B3c6d1c, `barrier-room.ts`).",
      `export const RESIDENT_SPOT_OVERHANG = ${num(spots.overhang)};`,
      "",
    ].join("\n");
    if (WRITE) writeFileSync(REACH, text);
    expect(readFileSync(REACH, "utf8"), "the crowd's lanes and spots and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    expect([CROWD_LANE_OVERHANG, RESIDENT_SPOT_SHIFT, RESIDENT_SPOT_OVERHANG]).toEqual([most, spots.shift, spots.overhang]);
    // Each chunk's spots are the city's filtered to it, the same ones in the same order, and every spot is some chunk's.
    for (const c of MAP_CHUNKS) {
      expect(crowdSpotsOf(c.id), c.id).toStrictEqual(CROWD_SPOTS.filter((s) => s.chunk === c.id));
      expect(activitySpotsOf(c.id), c.id).toStrictEqual(ACTIVITY_SPOTS.filter((s) => s.chunk === c.id));
      expect(crowdSpotsOf(c.id).every((s, i) => s === CROWD_SPOTS.filter((t) => t.chunk === c.id)[i])).toBe(true);
    }
    expect(MAP_CHUNKS.reduce((n, c) => n + crowdSpotsOf(c.id).length, 0)).toBe(CROWD_SPOTS.length);
    expect(MAP_CHUNKS.reduce((n, c) => n + activitySpotsOf(c.id).length, 0)).toBe(ACTIVITY_SPOTS.length);
    // Some spot moved off its point, or the shift proves nothing.
    expect(spots.shift).toBeGreaterThan(0.5);
    // A seat keeps clear of every passer-by's spot and every character on the ground, of the whole city's (the seats ask those near).
    const named = GAME_ACTORS.map((a) => a.spawn.position).filter((p) => Math.abs(p.y - groundY(p.x, p.z)) < 1);
    const others = [...ACTIVITY_SPOTS.map((a) => a.at), ...named];
    const seats = CROWD_SPOTS.filter((s) => s.group?.includes(":seat-"));
    expect(seats.length).toBeGreaterThan(100);
    expect(seats.filter((s) => others.some((p) => Math.hypot(p.x - s.at.x, p.z - s.at.z) < 1.3)).map((s) => s.group)).toEqual([]);
    // Every lane is some chunk's, and the chunks' lanes are the city's.
    expect(MAP_CHUNKS.flatMap((c) => crowdLanesOf(c.id))).toEqual(expect.arrayContaining([...crowdLanes()]));
    expect(MAP_CHUNKS.flatMap((c) => crowdLanesOf(c.id)).length).toBe(crowdLanes().length);
  });

  it("lets a barrier find every lane's point within its reach from the chunks round it, the lane's chunk too where the lane runs off it", () => {
    const bounds = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
    const missed: string[] = [];
    let off = 0;
    for (const l of crowdLanes()) {
      const b = bounds.get(l.chunk)!;
      for (const [x, z] of l.points) {
        // A barrier's room and its line's (0.65 m, about 1 m): a point a little short of each, out from the lane's chunk.
        const [ox, oz] = [x < b.minX ? -1 : x > b.maxX ? 1 : 0, z < b.minZ ? -1 : z > b.maxZ ? 1 : 0];
        if (ox !== 0 || oz !== 0) off++;
        for (const r of [0.65, 1]) if (!nearCrowdLane(x + ox * r * 0.9, z + oz * r * 0.9, r)) missed.push(`${l.id} ${x},${z} ${r}`);
      }
    }
    expect(missed).toEqual([]);
    expect(off).toBeGreaterThan(10);
  });
});

/*
 * How many props each chunk off the tiles has, baked (ADR-0115 B3c6d1b): W-3's stand on the quay's terrain, so the
 * stream catalog takes their ids by the count and reads them only when the chunk is first asked for. `pnpm map:bake`
 * writes it again.
 */

const OFF_TILE = new URL("../src/content/off-tile-counts.generated.ts", import.meta.url);

describe("how many props each chunk off the tiles has, baked (ADR-0115 B3c6d1b)", () => {
  it("is the table the chunks off the tiles give", () => {
    const off = WORLD_CHUNKS.filter((c) => c.tile === undefined);
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the props of the chunks off Lublin's map tiles. Do not edit.",
      "// How many props each chunk off the tiles has (ADR-0115 B3c6d1b, `ChunkDef.propCount`): the stream catalog takes their ids without reading them.",
      "export const OFF_TILE_PROP_COUNTS: Readonly<Record<string, number>> = {",
      ...off.map((c) => `  ${JSON.stringify(c.id)}: ${c.props.length},`),
      "};",
      "",
    ].join("\n");
    if (WRITE) writeFileSync(OFF_TILE, text);
    expect(readFileSync(OFF_TILE, "utf8"), "the props of a chunk off the tiles and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    expect(off.map((c) => c.id)).toEqual(["nabrzeze-w3", "stare-miasto-trasa-podziemna"]);
    for (const c of off) expect(c.propCount, c.id).toBe(c.props.length);
  });
});

/*
 * The terrain under the city's level graph, baked (ADR-0115 B3c6d1b): the streamer makes the city's graph when it is set
 * up, wherever she stands, and a level search reads every node, so the nodes standing on the street (Alchemia's, W-3's)
 * take their height from the table, which is what the map's terrain gives at each of them. The bake asks the graph for
 * its points with the terrain in the table's place.
 */

const NAV_GROUND = new URL("../src/content/nav-ground.generated.ts", import.meta.url);

describe("the terrain under the city's level graph, baked (ADR-0115 B3c6d1b)", () => {
  it("is the table the terrain under the graph's nodes on the map gives", async () => {
    const asked = new Map<string, number>();
    vi.resetModules();
    vi.doMock("../src/content/nav-ground", async () => {
      const { groundY } = await import("../src/content/lublin/terrain");
      const real = await vi.importActual<typeof NavGround>("../src/content/nav-ground");
      const read = (x: number, z: number): number => (asked.set(real.navGroundKey(x, z), groundY(x, z)), groundY(x, z));
      return { ...real, navGroundY: read, navGround: (x: number, z: number) => ({ x, y: read(x, z), z }) };
    });
    // Every height read, the nodes made at a module's import (W-3's) reading theirs on first use.
    const read = JSON.parse(JSON.stringify(((await import("../src/content/world-map")) as typeof WorldMap).worldNav())) as unknown;
    vi.doUnmock("../src/content/nav-ground");
    vi.resetModules();
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the terrain on Lublin's map. Do not edit.",
      "// The terrain under each node of the city's level graph standing on the street (Alchemia's, W-3's), by its point (ADR-0115 B3c6d1b, `nav-ground.ts`).",
      "export const NAV_GROUND_TABLE: Readonly<Record<string, number>> = {",
      ...[...asked].map(([k, y]) => `  ${JSON.stringify(k)}: ${num(y)},`),
      "};",
      "",
    ].join("\n");
    if (WRITE) writeFileSync(NAV_GROUND, text);
    expect(readFileSync(NAV_GROUND, "utf8"), "the terrain under the city's level graph and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    // The game's graph, its heights from the table, is the one the terrain gives.
    expect(asked.size).toBeGreaterThan(10);
    expect(JSON.parse(JSON.stringify(worldNav()))).toEqual(read);
  });
});

/*
 * How far a character's place lies from the point it was asked for, baked (ADR-0115 B3c6d1b): `nearGame` files the
 * game's characters by that point, which reads nothing of the map, and grows its query by this, so it computes the
 * places near a point alone. `pnpm map:bake` writes it again.
 */

const ACTOR_REACH = new URL("../src/content/actor-reach.generated.ts", import.meta.url);

describe("how far the game's characters' places lie from the points asked for, baked (ADR-0115 B3c6d1b)", () => {
  it("is the table the characters' places give", () => {
    let most = 0;
    for (const a of GAME_ACTORS) {
      const [p, at] = [a.spawn.position, spotAnchor(a.spawn.position)];
      most = Math.max(most, Math.abs(p.x - at.x), Math.abs(p.z - at.z));
    }
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the game's characters on Lublin's map. Do not edit.",
      "// The farthest a character's place lies from the point it was asked for, along either axis (ADR-0115 B3c6d1b, `street-props.ts`).",
      `export const ACTOR_SPOT_SHIFT = ${num(most)};`,
      "",
    ].join("\n");
    if (WRITE) writeFileSync(ACTOR_REACH, text);
    expect(readFileSync(ACTOR_REACH, "utf8"), "the characters' places and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    expect(ACTOR_SPOT_SHIFT).toBe(most);
    // Some character's place moved off its point, or the test proves nothing.
    expect(GAME_ACTORS.filter((a) => spotAnchor(a.spawn.position) !== a.spawn.position).length).toBeGreaterThan(10);
  });
});

/*
 * What each tile's content reads of the other tiles, baked (ADR-0115 B3c6d1d): the registry brings them in with the
 * tile, so the content round the player reads no ghost. Each row is what its chunks' content read, spied on in a module
 * graph of its own (`fixtures/content-reach.ts`); `pnpm map:bake` writes the table again.
 */

const CONTENT = new URL("../src/content/lublin/content-reach.generated.ts", import.meta.url);

describe("what each tile's content reads of the other tiles, baked (ADR-0115 B3c6d1d)", () => {
  const rows = new Map<string, readonly string[]>();
  afterAll(() => {
    if (!WRITE || rows.size !== INDEX.tiles.length) return;
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the content on Lublin's map tiles. Do not edit.",
      "// The other tiles the content of each tile's chunks reads (ADR-0115 B3c6d1d, `MapTileRegistry`): they come in with it.",
      "export const CONTENT_REACH: Readonly<Record<string, readonly string[]>> = {",
      ...INDEX.tiles.map((t) => `  ${JSON.stringify(t.id)}: ${JSON.stringify(rows.get(t.id)).replaceAll(",", ", ")},`),
      "};",
      "",
    ].join("\n");
    writeFileSync(CONTENT, text);
  });

  it.each(INDEX.tiles.map((t) => [t.id, t] as const))("is the table's row of tile %s, the tiles its chunks' content reads", async (id, t) => {
    const reads = await tileRow(lublinTables(), t);
    rows.set(id, reads);
    if (WRITE) return;
    expect(CONTENT_REACH[id], `the content of tile ${id} and the table differ: \`pnpm map:bake\` writes the table again`).toEqual(reads);
  });

  it("is the table with a row for each tile of the index, in its order", () => {
    if (!WRITE) expect(Object.keys(CONTENT_REACH)).toEqual(INDEX.tiles.map((t) => t.id));
  });
});

/*
 * What the content of each chunk off the tiles reads of the tiles, baked (ADR-0115 B3c8d3b): W-3's hall and Trasa
 * Podziemna's cellars stand on the terrain of the tiles round them, so what a cache made of them is theirs till one of
 * those tiles leaves (`LublinTables.keptSince`), as a tile's chunk's is till a tile of its `CONTENT_REACH` row does.
 * The rows are spied on as the tiles' are (`fixtures/content-reach.ts`), every tile's chunks noting; `pnpm map:bake`
 * writes the table again.
 */

const OFF_TILE_READS = new URL("../src/content/lublin/off-tile-reach.generated.ts", import.meta.url);

describe("what each chunk off the tiles reads of the tiles, baked (ADR-0115 B3c8d3b)", () => {
  it("is the table the chunks off the tiles' content gives", async () => {
    const off = WORLD_CHUNKS.filter((c) => c.tile === undefined).map((c) => c.id);
    const rows: string[] = [];
    for (const id of off) rows.push(`  ${JSON.stringify(id)}: ${JSON.stringify(await chunkReads(lublinTables(), undefined, [id])).replaceAll(",", ", ")},`);
    const text = [
      "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the content of the chunks off Lublin's map tiles. Do not edit.",
      "// The tiles the content of each chunk off the tiles reads (ADR-0115 B3c8d3b, `LublinTables.keptSince`): what was made of it is kept till one leaves.",
      "export const OFF_TILE_REACH: Readonly<Record<string, readonly string[]>> = {",
      ...rows,
      "};",
      "",
    ].join("\n");
    if (WRITE) writeFileSync(OFF_TILE_READS, text);
    expect(readFileSync(OFF_TILE_READS, "utf8"), "the content of a chunk off the tiles and the table differ: `pnpm map:bake` writes the table again").toBe(text);
  });
});

/*
 * What a chunk's terrain takes of its neighbourhood, baked with the chunk (ADR-0115 B3c6d1e): its decks with the map's
 * terrain at their ends and their abutments' ramps, the steep ways' heights and the points the decks and the seams move,
 * as the pass over the whole map from the map's data alone gives them (`fixtures/terrain-bake.ts`), so a chunk's terrain
 * reads the chunks near it alone. `pnpm map:bake` writes the table again.
 */

const TERRAIN_TABLE = new URL("../src/content/lublin/terrain-bake.generated.ts", import.meta.url);

describe("what a chunk's terrain takes of its neighbourhood, baked (ADR-0115 B3c6d1e)", () => {
  it("is the table the whole map's terrain gives", () => {
    const whole = wholeTerrain();
    const text = terrainBakeText(terrainBake(whole));
    if (WRITE) writeFileSync(TERRAIN_TABLE, text);
    expect(readFileSync(TERRAIN_TABLE, "utf8"), "the map's terrain and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    // The abutments of each chunk's decks among every deck and flight are the whole map's, and the game's ramps hold them.
    const sorted = [...whole.abutments.values()].flat().sort((p, q) => p.ya - q.ya);
    expect(sorted).toEqual(abutmentRamps(MAP_CHUNKS));
    expect(RAMPS).toEqual(expect.arrayContaining(sorted));
    // Every chunk listing a bridge's piece takes its deck as the map's terrain gives it, from the table by its outline.
    const listed = MAP_CHUNKS.flatMap((c) => c.ground.flatMap((g) => (g.deck ? [g] : [])));
    expect(listed.length).toBeGreaterThan(10);
    for (const g of listed) expect(deckOf(g.outline, g.deck!, ...deckHeights(g.outline))).toEqual(makeDeck(g.outline, g.deck!, rawHeight));
    // Each chunk's grid as the game has it is the whole map's, the decks' and the seams' points from the table.
    for (const c of MAP_CHUNKS) expect(SHAPED_TERRAIN.get(c.id), c.id).toEqual(whole.terrain.get(c.id));
    // The decks and the seams move points of some grids, and a steep way is laid: or the table proves nothing.
    expect(Object.keys(TERRAIN_BAKE.patches).length).toBeGreaterThan(5);
    expect(Object.keys(TERRAIN_BAKE.decks).length).toBeGreaterThan(3);
    expect(Object.keys(TERRAIN_BAKE.ways).length).toBeGreaterThan(0);
  });
});

/*
 * A bridge's outline moved on the map (v1617): the pass over the whole map takes the ground over the decks from the map's
 * data alone, never from the table it writes, so `pnpm map:bake` writes the table in one pass, and the game reading that
 * table has the whole map's terrain. Each of the bridges' pieces, its first corner 5 cm east, in a fresh graph of modules.
 */
describe("the terrain's table after a bridge's outline moves (ADR-0115 B3c6d1e, v1617)", () => {
  const CITY = lublinTables();
  const OUTLINES = [...new Set(CITY.chunks.flatMap((c) => c.ground.flatMap((g) => (g.deck ? [g.outline.join(",")] : []))))];
  const TABLE = "../src/content/lublin/terrain-bake.generated";
  afterAll(() => {
    setLublinTables(CITY);
    vi.doUnmock(TABLE);
    vi.resetModules();
  });

  // 16 since ADR-0114 E5: Dolina Czechówki adds three decks (the user's decision of 16.12 on its tables). 17 with Podwale:
  // the 1 m sliver of a footway bridge at its north edge (1070..1083; 159..160). 21 with Chopina: four footway
  // bridges of 2-3 m (OSM w1110269444, w1110269448, w1110269451, w1110269454) in chopina-0-1, x -498..-428, z 112..120.
  it("holds every bridge's piece", () => expect(OUTLINES.length).toBe(21));

  it.each(OUTLINES.map((o, i) => [i, o.split(",").slice(0, 2).join(", ")] as const))("is baked in one pass with piece %i at %s moved", async (i) => {
    const moved = (outline: readonly number[]) => [outline[0]! + 0.05, ...outline.slice(1)];
    const chunks = CITY.chunks.map((c) => ({ ...c, ground: c.ground.map((g) => (g.deck && g.outline.join(",") === OUTLINES[i] ? { ...g, outline: moved(g.outline) } : g)) }));
    setLublinTables({ ...CITY, chunks, map: undefined });
    vi.doUnmock(TABLE);
    vi.resetModules();
    const bakeOf = async () => {
      const fx = await import("./fixtures/terrain-bake");
      const whole = fx.wholeTerrain();
      return { whole, bake: fx.terrainBake(whole), text: fx.terrainBakeText(fx.terrainBake(whole)) };
    };
    const first = await bakeOf();
    expect(first.text).not.toBe(readFileSync(TERRAIN_TABLE, "utf8"));
    // The game over the table written: the same table again, and the whole map's terrain in every chunk.
    vi.resetModules();
    vi.doMock(TABLE, () => ({ TERRAIN_BAKE: first.bake }));
    expect((await bakeOf()).text).toBe(first.text);
    const { SHAPED_TERRAIN: shaped } = await import("../src/content/lublin/terrain");
    for (const c of chunks) expect(shaped.get(c.id), c.id).toEqual(first.whole.terrain.get(c.id));
  });
});
