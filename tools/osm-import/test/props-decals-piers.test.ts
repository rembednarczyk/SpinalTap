import { describe, expect, it } from "vitest";
import { HOUSE_PLATE, graffitiLayout, plateLayout } from "../../../packages/core/src/world/decals.ts";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { type DecalContext, type DecalWall, type WallPane, END_ROOM, PANE_ROOM, PASSAGE_ROOM, PLATE_LIFT, addDecals } from "../src/props-decals.ts";
import { Site } from "../src/props-site.ts";
import type { Tags } from "../src/osm.ts";

/**
 * The decals of ADR-0058 stage 6 on the glazed walls, between the panes the facade shader paints
 * (`ground`, from `groundGlass`): a street along z = 30, a row of walls at z = 40 facing it, each a
 * building of its own, its ground floor's panes given in metres as the renderer lays them out.
 */

const chunk = (): LublinChunkData => ({
  id: "t-0-0",
  district: "targ",
  bounds: { minX: 0, maxX: 300, minZ: 0, maxZ: 60 },
  terrain: { originX: 0, originZ: 0, cell: 150, cols: 3, rows: 2, heights: [0, 0, 0, 0, 0, 0] },
  buildings: [],
  ground: [
    { surface: "sidewalk", outline: [0, 34, 300, 34, 300, 38, 0, 38] },
    { surface: "road", outline: [0, 26, 300, 26, 300, 34, 0, 34] },
  ],
  streets: [{ name: "Testowa", kind: "residential", line: [0, 30, 300, 30] }],
  markings: [],
  pois: [],
});

/** The panes of a wall `length` long in bays of `bay` m, each cell's window from u0 to u1 of the bay and y0 to y1 (m over the ground floor). */
const panes = (length: number, bay: number, [u0, u1, y0, y1]: readonly [number, number, number, number]): WallPane[] =>
  Array.from({ length: Math.ceil(length / bay) }, (_, c) => ({ u0: (c + u0) * bay, u1: (c + u1) * bay, y0, y1 }));

/** A tenement's windows in 3 m bays (`WINDOW_RECT`, ground floor 3.75 m) and a warehouse's band of high panes. */
const TENEMENT = { panes: panes(8, 3, [0.3, 0.7, 0.9, 3]), height: 3.75 };
const WAREHOUSE = { panes: panes(8, 4, [0.04, 0.96, 2.4, 3.6]), height: 4.5 };

const wall = (x0: number, patch: Partial<DecalWall> = {}): DecalWall => ({
  building: `b${x0}`,
  osm: `w${x0}`,
  district: "targ",
  use: "residential",
  landmark: false,
  a: { x: x0, z: 40 },
  b: { x: x0 + 8, z: 40 },
  nx: 0,
  nz: -1,
  length: 8,
  base: 0.1,
  top: 12,
  from: 0,
  blind: false,
  glassFree: false,
  ground: TENEMENT,
  holo: false,
  passages: false,
  neighbourTop: () => null,
  boards: [],
  band: { bottom: -0.2, top: 0.15 },
  ...patch,
});

const row = (patch: Partial<DecalWall> = {}): DecalWall[] => Array.from({ length: 30 }, (_, k) => wall(k * 10, patch));

const decals = (walls: readonly DecalWall[], buildingTags?: ReadonlyMap<string, Tags>, passages?: DecalContext["passages"]) => {
  const byChunk = new Map<string, StreetPropItem[]>([["t-0-0", []]]);
  addDecals(byChunk, new Site([chunk()]), walls, { groundY: () => 0, ...(buildingTags ? { buildingTags } : {}), ...(passages ? { passages } : {}) });
  return (prop: string) => byChunk.get("t-0-0")!.filter((i) => i.prop === prop);
};

/** A wall decal's stretch along its wall and its bottom and top over the ground floor. */
const span = (i: StreetPropItem, walls: readonly DecalWall[], width: number, lift: number, height: number) => {
  const w = walls.find((x) => i.x >= x.a.x - 1e-6 && i.x <= x.b.x + 1e-6)!;
  const u = i.x - w.a.x;
  return { w, u0: u - width / 2, u1: u + width / 2, y0: i.y + lift - w.base, y1: i.y + lift + height - w.base };
};

/** Every pane the decal comes within `PANE_ROOM` of, and whether it stays under the first floor. */
const clashes = (s: ReturnType<typeof span>): WallPane[] =>
  s.w.ground!.panes.filter((p) => p.u0 < s.u1 + PANE_ROOM - 1e-6 && p.u1 > s.u0 - PANE_ROOM + 1e-6 && p.y0 < s.y1 + PANE_ROOM - 1e-6 && p.y1 > s.y0 - PANE_ROOM + 1e-6);

describe("graffiti on glazed walls (ADR-0058 stage 6, `pier`)", () => {
  it("paints between a tenement's windows at street level (or under their sills), clear of every pane and under the first floor", () => {
    const walls = row();
    const g = decals(walls)("graffiti");
    expect(g.length).toBeGreaterThan(5);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      const s = span(i, walls, l.width, l.lift, l.height);
      expect(clashes(s), `graffiti at ${i.x}`).toEqual([]);
      expect(s.y1).toBeLessThanOrEqual(TENEMENT.height - PANE_ROOM + 1e-6);
      expect(s.u0).toBeGreaterThanOrEqual(END_ROOM - 0.02);
    }
    // Tall pieces stand in the piers between the windows, short ones may run under the sills.
    const tall = g.filter((i) => span(i, walls, 0, graffitiLayout(i.variant).lift, graffitiLayout(i.variant).height).y1 > 0.9);
    expect(tall.length).toBeGreaterThan(2);
    for (const i of tall) expect(graffitiLayout(i.variant).width).toBeLessThanOrEqual(1.8 - 2 * PANE_ROOM + 1e-6);
  });

  it("paints under a warehouse's high panes along the wall, its top under them", () => {
    const walls = row({ ground: WAREHOUSE });
    const g = decals(walls)("graffiti");
    expect(g.length).toBeGreaterThan(5);
    expect(g.some((i) => graffitiLayout(i.variant).width > 1.2)).toBe(true);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      expect(clashes(span(i, walls, l.width, l.lift, l.height)), `graffiti at ${i.x}`).toEqual([]);
    }
  });

  it("paints none between panes too close for a piece (a shop's windows) nor on a glazed wall of unknown panes", () => {
    const shop = { panes: panes(8, 3, [0.05, 0.95, 0.45, 2.9]), height: 3.75 };
    expect(decals(row({ ground: shop }))("graffiti")).toEqual([]);
    const { ground: _, ...unknown } = wall(0);
    expect(decals([unknown])("graffiti")).toEqual([]);
  });
});

describe("the game's passages", () => {
  it("keep every wall decal `PASSAGE_ROOM` past their half width (the hand-made ones too, which `Site` lacks)", () => {
    // A passage 4 m wide through the building behind, its axis across the wall at a piece painted without it.
    const x = decals(row())("graffiti")[3]!.x;
    const all = decals(row(), undefined, [{ from: { x, z: 40 }, to: { x, z: 52 }, width: 4 }])("graffiti");
    expect(all.length).toBeGreaterThan(5);
    for (const i of all) expect(Math.abs(i.x - x)).toBeGreaterThanOrEqual(2 + PASSAGE_ROOM);
  });
});

describe("house plates on glazed walls", () => {
  const tags = new Map<string, Tags>([["w0", { "addr:housenumber": "7", "addr:street": "Testowa" }]]);

  it("puts the plate between the panes of the street wall, nearest its middle, clear of them", () => {
    const walls = [wall(0)];
    const p = decals(walls, tags)("house-plate");
    expect(p).toHaveLength(1);
    const l = plateLayout(p[0]!.variant);
    expect(l.number).toBe(7);
    const s = span(p[0]!, walls, HOUSE_PLATE.width, l.lift, HOUSE_PLATE.height);
    // The pier from 2.2 to 3.8 m, the wall's middle at 4 m: the plate at its end, PANE_ROOM from the pane.
    expect(s.u1).toBeCloseTo(3.9 - PANE_ROOM, 1);
    expect(clashes(s)).toEqual([]);
    expect(l.lift).toBeCloseTo(PLATE_LIFT, 1);
  });

  it("puts the plate only where the street runs in front of the plate itself, not just of the wall's middle", () => {
    // A shop window from 1.4 to 11 m on a 12 m wall: piers at its ends only, the left one nearer the
    // middle. The street begins at x = 5.5, in front of the middle and of the right pier, not of the left one.
    const w = wall(0, { b: { x: 12, z: 40 }, length: 12, ground: { panes: [{ u0: 1.4, u1: 11, y0: 0.3, y1: 3 }], height: 3.75 } });
    const byChunk = new Map<string, StreetPropItem[]>([["t-0-0", []]]);
    const site = new Site([{ ...chunk(), streets: [{ name: "Testowa", kind: "residential", line: [5.5, 30, 300, 30] }] }]);
    addDecals(byChunk, site, [w], { groundY: () => 0, buildingTags: tags });
    const p = byChunk.get("t-0-0")!.filter((i) => i.prop === "house-plate");
    expect(p).toHaveLength(1);
    // The right pier from 11.1 to 11.7 m (PANE_ROOM, END_ROOM): the plate's middle HOUSE_PLATE.width / 2 in.
    expect(p[0]!.x).toBeCloseTo(11.1 + HOUSE_PLATE.width / 2, 2);
  });

  it("keeps the plate on a wall without glass facing the street where the building has one", () => {
    const { ground: _, ...plain } = wall(0);
    const p = decals([wall(0), { ...plain, glassFree: true }], tags)("house-plate");
    expect(p).toHaveLength(1);
    expect(p[0]!.x).toBeCloseTo(4, 2);
  });
});
