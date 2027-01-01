import { MEMORIAL_CLEAR, REMEMBRANCE_PLACES, SCENE_LAMP_GROUPS, type SceneLamp, type SceneLampGroup } from "@seki/sim";
import { BUILDING_OVERHANG, CANOPY_POST, LUBLIN_CHUNKS, type LublinBuildingData, MAP_REACH, canopyPosts } from "@seki/sim/lublin";
import { CONTENT_REACH, RENDERER_READ_REACH } from "@seki/sim/map-tiles";
import { tileOfBounds } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BELL_TOWERS } from "../src/renderer/mapcity/landmarks/bell-towers";
import { LANDMARK_CONTEXT, bellTowersAt, canopyAt, landmarkAt, landmarkIndex, towerAt, wallAt } from "../src/renderer/mapcity/landmarks/match";
import { RECIPE_BY_OSM } from "../src/renderer/mapcity/landmarks/recipes";
import { SPAN_MAX } from "../src/renderer/mapcity/canyon-plan";
import { remembranceNear } from "../src/renderer/mapcity/map-building";
import { cellKey, cellsOf } from "../src/renderer/mapcity/map-index";
import { AT_SLACK } from "../src/renderer/mapcity/map-reach";
import { type P2, distanceToBox, pointInRing } from "../src/renderer/mapcity/polygon";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import { glowingLamps, sceneLampGlow } from "../src/renderer/mapcity/scene-lamp-halos";
import { SCENE_LAMP_REACH, SCENE_LAMP_SPREAD, SceneLamps } from "../src/renderer/mapcity/scene-lamps";
import { RENDER_CONTEXT, RENDER_READERS } from "../src/renderer/mapcity/render-readers";
import { RUN_REACH, osmStepCount, runsNear } from "../src/renderer/mapcity/steps-osm";
import { STREET_REACH, streetKindAt } from "../src/renderer/mapcity/utility-poles";
import { osmStepCountWhole, streetKindAtWhole } from "./fixtures/whole-city-readers";

/**
 * The renderer's readers of the map data per chunk (ADR-0115 B3c3): each place reads the chunks near it, and gives what
 * the reader over the whole city gave (`landmarkIndex` of every chunk, and the readers before the change in the
 * fixture), for every building, roof on posts, lamp's place, band of steps and place of remembrance of the map, at the
 * edges of their reach too. The data's invariants the reaches stand on are pinned here.
 */

const key = (b: { x: number; z: number; outline: readonly number[] }) => `${Math.round(b.x * 10)},${Math.round(b.z * 10)},${b.outline.length / 2}`;
const ringOf = (b: LublinBuildingData): P2[] => Array.from({ length: b.outline.length / 2 }, (_, i) => ({ x: b.x + b.outline[i * 2]!, z: b.z + b.outline[i * 2 + 1]! }));
const BUILDINGS = LUBLIN_CHUNKS.flatMap((c) => c.buildings);
/** A band of steps `len` long and 1.2 m wide, its middle at (x, z), along (ux, uz). */
const band = (x: number, z: number, ux: number, uz: number, len: number): P2[] => {
  const [hx, hz, wx, wz] = [(ux * len) / 2, (uz * len) / 2, -uz * 0.6, ux * 0.6];
  return [
    { x: x - hx - wx, z: z - hz - wz },
    { x: x + hx - wx, z: z + hz - wz },
    { x: x + hx + wx, z: z + hz + wz },
    { x: x - hx + wx, z: z - hz + wz },
  ];
};
/** A 1 m square with its west side at (x, z). */
const square = (x: number, z: number): P2[] => [
  { x, z },
  { x: x + 1, z },
  { x: x + 1, z: z + 1 },
  { x, z: z + 1 },
];

describe("the renderer's readers of the map data per chunk (ADR-0115 B3c3)", () => {
  it("lays the data's items in their chunks' bounds, as the readers' reaches take them", () => {
    let worst = 0;
    for (const c of LUBLIN_CHUNKS) {
      for (const b of c.buildings) worst = Math.max(worst, distanceToBox(b.x, b.z, c.bounds));
      for (const k of c.canopies ?? []) worst = Math.max(worst, distanceToBox(k.x, k.z, c.bounds));
      for (const s of c.streets) for (let i = 0; i + 1 < s.line.length; i += 2) worst = Math.max(worst, distanceToBox(s.line[i]!, s.line[i + 1]!, c.bounds));
    }
    // A view's position is the data's rounded to 0.1 m.
    expect(worst).toBeLessThanOrEqual(AT_SLACK - 0.05);
    // A view's key (its position to 0.1 m and its corners) is one building's, one roof's on posts, in the whole city:
    // `keyedAt` takes the last of the chunks within `AT_SLACK` and the whole city's map the last of all, the same only so.
    const repeated = (keys: readonly string[]) => keys.length - new Set(keys).size;
    expect(repeated(BUILDINGS.map(key))).toBe(0);
    expect(repeated(LUBLIN_CHUNKS.flatMap((c) => c.canopies ?? []).map(key))).toBe(0);
    // A run of steps: the same in each chunk listing it, each point in one of them, each of them meeting its box. Past the
    // map's edge (w154059332, cut by it: runs without a `step_count` are listed too since G-2278) no chunk has the point, and one listing it is the nearest.
    const runs = new Map<string, { run: readonly number[]; chunks: (typeof LUBLIN_CHUNKS)[number][] }>();
    for (const c of LUBLIN_CHUNKS)
      for (const s of c.stepRuns ?? []) {
        const r = runs.get(s.id) ?? { run: s.run, chunks: [] };
        expect(s.run, s.id).toEqual(r.run);
        r.chunks.push(c);
        runs.set(s.id, r);
      }
    expect(runs.size).toBeGreaterThan(20);
    for (const [id, { run, chunks }] of runs) {
      const [ax, az, bx, bz] = run as [number, number, number, number];
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const off = (cs: readonly (typeof LUBLIN_CHUNKS)[number][]) => Math.min(...cs.map((c) => distanceToBox(ax + (bx - ax) * t, az + (bz - az) * t, c.bounds)));
        expect(off(chunks), id).toBeLessThanOrEqual(Math.max(AT_SLACK, off(LUBLIN_CHUNKS)));
      }
      const near = MAP_REACH.near({ minX: Math.min(ax, bx), maxX: Math.max(ax, bx), minZ: Math.min(az, bz), maxZ: Math.max(az, bz) }, AT_SLACK);
      for (const c of chunks) expect(near.includes(c), `${id} ${c.id}`).toBe(true);
    }
  });

  it("matches every building's recipe part, bell towers, tower, walls and roof on posts as the whole city's", () => {
    const whole = landmarkIndex(LUBLIN_CHUNKS);
    const towers = new Map(BUILDINGS.flatMap((b) => (BELL_TOWERS.has(b.id) ? [[key(b), BELL_TOWERS.get(b.id)!] as const] : [])));
    let parts = 0;
    for (const b of BUILDINGS) {
      const n = b.outline.length / 2;
      const part = landmarkAt(b.x, b.z, n);
      expect(part, b.id).toEqual(whole.get(key(b)) ?? null);
      if (part) parts++;
      expect(bellTowersAt(b.x, b.z, n), b.id).toEqual(towers.get(key(b)) ?? []);
      expect(towerAt(b.x, b.z, n), b.id).toBe(b.tower === true);
      expect(wallAt(b.x, b.z, n), b.id).toEqual({ ...(b.material ? { material: b.material } : {}), ...(b.colour ? { wallColour: b.colour } : {}) });
    }
    expect(parts).toBe(whole.size);
    expect(BUILDINGS.some((b) => b.tower) && BUILDINGS.some((b) => b.material || b.colour) && towers.size > 0).toBe(true);
    const canopies = LUBLIN_CHUNKS.flatMap((c) => c.canopies ?? []);
    expect(canopies.length).toBeGreaterThan(0);
    for (const k of canopies) expect(canopyAt(k.x, k.z, k.outline.length / 2)).toEqual({ posts: canopyPosts(k).map((p) => ({ x: p.x + k.x, z: p.z + k.z })), post: CANOPY_POST });
    // A key no building has.
    expect(landmarkAt(BUILDINGS[0]!.x + 0.3, BUILDINGS[0]!.z, 3)).toBeNull();
  });

  it("gives a part the lifted parts, neighbours and cables' tenements its data has in the chunks round its own", () => {
    const whole = landmarkIndex(LUBLIN_CHUNKS);
    const parts = [...whole.values()];
    expect(parts.some((p) => p.above) && parts.some((p) => p.cableTo) && parts.some((p) => p.nearby)).toBe(true);
    // Each chunk by itself: a part by a chunk's edge loses a neighbour of the next chunk, so the context is read.
    const alone = new Map(LUBLIN_CHUNKS.flatMap((c) => [...landmarkIndex([c])]));
    expect([...whole].some(([k, p]) => JSON.stringify(p) !== JSON.stringify(alone.get(k)))).toBe(true);
    // What a part may take (a building within 30 m of it or standing in its outline, a cable's tenement) lies within
    // `LANDMARK_CONTEXT` of its chunk, so the chunks round it hold it; and some lies past its chunk's bounds.
    let past = 0;
    for (const c of LUBLIN_CHUNKS)
      for (const b of c.buildings) {
        const part = RECIPE_BY_OSM.get(b.id);
        if (!part) continue;
        const ring = ringOf(b);
        const cables = new Set(part.part.tier.cables ?? []);
        for (const o of BUILDINGS) {
          if (o === b || !(Math.hypot(o.x - b.x, o.z - b.z) < 30 || pointInRing({ x: o.x, z: o.z }, ring) || cables.has(o.id))) continue;
          const d = distanceToBox(o.x, o.z, c.bounds);
          expect(d, `${b.id} ${o.id}`).toBeLessThanOrEqual(LANDMARK_CONTEXT - AT_SLACK);
          if (d > 0) past++;
        }
      }
    expect(past).toBeGreaterThan(0);
  });

  it("finds the street by a lamp as the whole city's streets do, at the edge of its reach too", () => {
    const points: P2[] = [];
    for (const c of LUBLIN_CHUNKS) {
      if (c.district !== "targ" && c.district !== "doki") continue;
      const b = c.bounds;
      for (let x = b.minX - 30; x <= b.maxX + 30; x += 9) for (let z = b.minZ - 30; z <= b.maxZ + 30; z += 9) points.push({ x, z });
      // Just within and past the reach of a street's end.
      for (const s of c.streets) for (const d of [24.9, 25.1]) points.push({ x: s.line[0]! + d, z: s.line[1]! }, { x: s.line[0]!, z: s.line[1]! - d });
    }
    let kinds = 0;
    for (const p of points) {
      const kind = streetKindAt(p.x, p.z);
      expect(kind, `${p.x},${p.z}`).toBe(streetKindAtWhole(LUBLIN_CHUNKS, p.x, p.z));
      if (kind) kinds++;
    }
    expect(kinds).toBeGreaterThan(points.length / 10);
    expect(kinds).toBeLessThan(points.length);
  });

  it("counts the steps of every band of the map and of bands at the edges of a run's reach as the whole city's runs do", () => {
    const rings: P2[][] = LUBLIN_CHUNKS.flatMap((c) =>
      c.ground.filter((g) => g.surface === "steps").map((g) => Array.from({ length: g.outline.length / 2 }, (_, i) => ({ x: g.outline[i * 2]!, z: g.outline[i * 2 + 1]! }))),
    );
    // Of the bands laid by a run, those by one the map counts steps of: by the others none may be counted.
    let byCounted = 0;
    for (const c of LUBLIN_CHUNKS)
      for (const s of c.stepRuns ?? []) {
        if (s.steps !== undefined) byCounted += 28;
        const [ax, az, bx, bz] = s.run as [number, number, number, number];
        const len = Math.hypot(bx - ax, bz - az);
        const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
        // Along the run, by its ends and past them, on its axis and just within and past 8 m off it.
        for (const t of [-0.6, -0.4, 0, len / 2, len, len + 0.4, len + 0.6])
          for (const off of [0, 7.9, 8.1, -7.9]) rings.push(band(ax + ux * t - uz * off, az + uz * t + ux * off, ux, uz, 3));
      }
    let counted = 0;
    for (const r of rings) {
      const n = osmStepCount(r);
      expect(n, JSON.stringify(r[0])).toBe(osmStepCountWhole(LUBLIN_CHUNKS, r));
      if (n !== undefined) counted++;
    }
    expect(byCounted).toBeGreaterThan(1000);
    expect(counted).toBeGreaterThan(byCounted / 2);
    expect(counted).toBeLessThan(rings.length);
    // The runs near a place in the whole map's order (its first listing chunk's, then its own there), so of two as near
    // a band the one the whole map's list kept first.
    const order = [...new Set(LUBLIN_CHUNKS.flatMap((c) => (c.stepRuns ?? []).map((s) => s.id)))];
    let several = 0;
    for (const r of rings) {
      const [x, z] = [(r[0]!.x + r[2]!.x) / 2, (r[0]!.z + r[2]!.z) / 2];
      const ids = runsNear(x, z).map((run) => run.id);
      expect(ids).toEqual(order.filter((id) => ids.includes(id)));
      if (ids.length > 1) several++;
    }
    expect(several).toBeGreaterThan(0);
  });

  it("keeps the signs off the places of remembrance near a building as the whole city's places do", () => {
    const reach = MEMORIAL_CLEAR + SPAN_MAX;
    expect(REMEMBRANCE_PLACES.length).toBeGreaterThan(1);
    // Every building's ring, and squares just within and past the reach of each place.
    const rings = [...BUILDINGS.map(ringOf), ...REMEMBRANCE_PLACES.flatMap((r) => [reach - 0.1, reach + 0.1, 2 * reach].map((d) => square(r.x1 + d, r.z0)))];
    let quiet = 0;
    for (const ring of rings) {
      const near = remembranceNear(ring);
      expect(near).toEqual(remembranceNear(ring, REMEMBRANCE_PLACES));
      if (near.length > 0) quiet++;
    }
    expect(quiet).toBeGreaterThan(REMEMBRANCE_PLACES.length);
  });
});

describe("the scenes' lights read near the eye only (ADR-0115 B3c3)", () => {
  /** A group whose lights count their reads. */
  const counted = (g: SceneLampGroup, reads: string[]): SceneLampGroup => ({
    id: g.id,
    centre: g.centre,
    near: g.near,
    get lamps(): readonly SceneLamp[] {
      reads.push(g.id);
      return g.lamps;
    },
  });
  const materials = () => {
    const on = new Set<string>();
    return { on, addLight: (k: string) => void on.add(k), removeLight: (k: string) => void on.delete(k) };
  };

  it("spreads no group's lights farther from its centre than the reach it is skipped by", () => {
    let worst = 0;
    for (const g of SCENE_LAMP_GROUPS) for (const l of g.lamps) worst = Math.max(worst, Math.hypot(l.at.x - g.centre.x, l.at.z - g.centre.z));
    expect(worst).toBeGreaterThan(10);
    expect(worst).toBeLessThanOrEqual(SCENE_LAMP_SPREAD);
  });

  it("reads a group's lights once the eye comes within their reach, the same lights on as with every group read", () => {
    const reads: string[] = [];
    const [a, b] = [materials(), materials()];
    const lazy = new SceneLamps(a, SCENE_LAMP_GROUPS.map((g) => counted(g, reads)));
    const every = new SceneLamps(b, SCENE_LAMP_GROUPS, Infinity);
    expect(reads).toEqual([]);
    const start = { x: 319.6, y: 0, z: -64.9 };
    lazy.update(start, true);
    const near = SCENE_LAMP_GROUPS.filter((g) => Math.hypot(g.centre.x - start.x, g.centre.z - start.z) - SCENE_LAMP_SPREAD < SCENE_LAMP_REACH).map((g) => g.id);
    expect([...new Set(reads)].sort()).toEqual(near.sort());
    expect(near.length).toBeLessThan(SCENE_LAMP_GROUPS.length);
    // By each group and on the way to it, past its reach, within it and through it.
    for (const g of SCENE_LAMP_GROUPS)
      for (const d of [SCENE_LAMP_SPREAD + SCENE_LAMP_REACH + 1, SCENE_LAMP_REACH + 5, SCENE_LAMP_REACH - 5, 3]) {
        const eye = { x: g.centre.x + d, y: 0, z: g.centre.z - 2 };
        lazy.update(eye, true);
        every.update(eye, true);
        expect([...a.on].sort(), `${g.id} ${d}`).toEqual([...b.on].sort());
        expect(lazy.groupsOn, `${g.id} ${d}`).toEqual(every.groupsOn);
      }
  });

  it("reads the halos' lights of a group only where furniture is held near it, the same halos planned", () => {
    // The blocks of each group's lights held in turn: its halos as of every light of every group with a glow there.
    for (const g of SCENE_LAMP_GROUPS) {
      const blocks = new Set(g.lamps.map((l) => cellKey(l.at.x, l.at.z, PROP_BLOCK)));
      const held = (block: string) => blocks.has(block);
      const reads: string[] = [];
      const planned = glowingLamps(held, SCENE_LAMP_GROUPS.map((k) => counted(k, reads)));
      const every = SCENE_LAMP_GROUPS.flatMap((k) => k.lamps).filter((l) => sceneLampGlow(l.key) && held(cellKey(l.at.x, l.at.z, PROP_BLOCK)));
      expect(planned.map((l) => l.key), g.id).toEqual(every.map((l) => l.key));
      // The groups read: those with a block held within their spread of their centre, across or along.
      const s = SCENE_LAMP_SPREAD;
      const near = SCENE_LAMP_GROUPS.filter((k) => cellsOf({ minX: k.centre.x - s, maxX: k.centre.x + s, minZ: k.centre.z - s, maxZ: k.centre.z + s }, PROP_BLOCK).some(held)).map((k) => k.id);
      expect(near.length).toBeLessThan(SCENE_LAMP_GROUPS.length);
      expect(reads, g.id).toEqual(near);
    }
    // None held, none read.
    const reads: string[] = [];
    expect(glowingLamps(() => false, SCENE_LAMP_GROUPS.map((k) => counted(k, reads)))).toEqual([]);
    expect(reads).toEqual([]);
  });
});

/*
 * The tiles held with a tile hold the map data the renderer reads round its chunks (ADR-0115 B3c6d1e step 4, the
 * curator's Z12): a chunk drawn at the ring's edge takes the data of the chunks within `LANDMARK_CONTEXT` of it (the
 * landmarks' parts), `SPAN_MAX` (the canyons' spans) and `AT_SLACK` (a view's place), and the tiles of those come in
 * with its own only through its tile's row of `CONTENT_REACH`, which the content's reads give (`pnpm map:bake`). Should
 * the content come to read less than the chunks touching it, a landmark at the ring's edge would read a ghost. Every
 * reader's reach counts (step 5, Z12'): a lamp's street for the poles (`STREET_REACH`, the lamp in its chunk), a band's
 * run of steps (`RUN_REACH`, the band in its chunk) and a building's places of remembrance (`MEMORIAL_CLEAR` and
 * `SPAN_MAX` off the building, which reaches `BUILDING_OVERHANG` past its chunk), each with `AT_SLACK`'s lookup.
 */

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
const axisGap = (a: Box, b: Box): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const tileOf = (b: Box): string => {
  const t = tileOfBounds(b);
  return `${t.col}_${t.row}`;
};
/** Each chunk and a chunk within `RENDER_CONTEXT` of it whose tile is neither its own nor in its tile's row of `rows`. */
const unheld = (rows: Readonly<Record<string, readonly string[]>>): string[] =>
  LUBLIN_CHUNKS.flatMap((c) =>
    LUBLIN_CHUNKS.filter((k) => tileOf(k.bounds) !== tileOf(c.bounds) && axisGap(k.bounds, c.bounds) <= RENDER_CONTEXT && !(rows[tileOf(c.bounds)] ?? []).includes(tileOf(k.bounds))).map(
      (k) => `${c.id} -> ${k.id} (${axisGap(k.bounds, c.bounds).toFixed(1)} m)`,
    ),
  );

describe("the tiles a tile's content reads, round the chunks the renderer draws (ADR-0115 B3c6d1e step 4, Z12)", () => {
  it("hold every chunk within the renderer's reach of a chunk of the tile", () => {
    // Today the places of remembrance reach farthest (94 m), then the landmarks (70 m); the poles 27 m, the steps 10 m.
    // The readers' reaches are the engine's one source (`render-readers.ts`, B3c6d1e step 6), `pnpm ring:edge`'s too.
    expect(RENDER_READERS).toEqual({ landmarks: LANDMARK_CONTEXT, spans: SPAN_MAX + AT_SLACK, views: 2 * AT_SLACK, poles: STREET_REACH + 2 * AT_SLACK, steps: RUN_REACH + 2 * AT_SLACK, remembrance: BUILDING_OVERHANG + MEMORIAL_CLEAR + SPAN_MAX });
    expect(RENDER_CONTEXT).toBe(RENDER_READERS.remembrance);
    // The bake's reach round a tile's chunks (G-1333): the rows hold it across a seam the content does not cross.
    expect(RENDERER_READ_REACH).toBe(RENDER_CONTEXT);
    expect(unheld(CONTENT_REACH)).toEqual([]);
  });

  it("finds a row without a tile its chunks touch", () => {
    const [own, touching] = ["krakowskie-0-0", "krakowskie-1-0"].map((id) => tileOf(LUBLIN_CHUNKS.find((c) => c.id === id)!.bounds)) as [string, string];
    expect(CONTENT_REACH[own]).toContain(touching);
    expect(unheld({ ...CONTENT_REACH, [own]: CONTENT_REACH[own]!.filter((t) => t !== touching) })).toEqual(["krakowskie-0-0 -> krakowskie-1-0 (0.0 m)"]);
  });
});
