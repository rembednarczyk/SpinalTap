import { describe, expect, it } from "vitest";
import { DRAIN_GRATE, GRAFFITI_TABLE, HOUSE_PLATE, STICKER_HOSTS, grateLayout, graffitiLayout, hostFaces, plateLayout, stickerLayout } from "../../../packages/core/src/world/decals.ts";
import { doorVariant } from "../../../packages/core/src/world/doors.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { BAND_ROOM, BOARD_ROOM, DECAL_ROOM, DOOR_FRAME, type DecalContext, doorsOn, type DecalWall, END_ROOM, MURAL_LIFT, PANE_ROOM, PLATE_LIFT, PLINTH_MIN, STREET_LIFT, TRIM_ROOM, WALL_STEP, addDecals } from "../src/props-decals.ts";
import { GRATE_PLANE, GRATE_SPACING, KERB_GAP, STICKER_GAP, grateCorners } from "../src/props-decals-street.ts";
import { Site } from "../src/props-site.ts";
import { LISTED_BUILDINGS } from "../src/listed-buildings.ts";
import type { Tags } from "../src/osm.ts";
import { loadRegister } from "../src/register.ts";

/**
 * The rules of the decals (ADR-0058 stage 6) on a map of their own: a street along z = 30 with its
 * carriageway (z 26..34), sidewalks on both sides and a zebra at x 60..64; a row of walls north of it
 * at z = 40 facing the street, each a building of its own; the furniture's road lamps on the
 * sidewalk. Every rule is shown on its own wall, and its exceptions with it.
 */

type Pt = { readonly x: number; readonly z: number };

const chunk = (district: LublinChunkData["district"], heights = [0, 0, 0, 0, 0, 0]): LublinChunkData => ({
  id: "t-0-0",
  district,
  bounds: { minX: 0, maxX: 300, minZ: 0, maxZ: 60 },
  terrain: { originX: 0, originZ: 0, cell: 150, cols: 3, rows: 2, heights },
  buildings: [
    {
      id: "w1",
      x: 150,
      z: 45,
      y: 0,
      outline: [-150, -5, 150, -5, 150, 5, -150, 5],
      parts: [],
      height: 3,
      plinth: 0,
      levels: 1,
      use: "garage",
      look: 1,
      source: "default",
    },
  ],
  ground: [
    { surface: "sidewalk", outline: [0, 22, 300, 22, 300, 26, 0, 26] },
    { surface: "sidewalk", outline: [0, 34, 300, 34, 300, 38, 0, 38] },
    { surface: "road", outline: [0, 26, 300, 26, 300, 34, 0, 34] },
    { surface: "crossing", outline: [60, 26, 64, 26, 64, 34, 60, 34] },
  ],
  streets: [{ name: "Testowa", kind: "residential", line: [0, 30, 300, 30] }],
  markings: [],
  pois: [],
});

/** A wall from (x0, 40) to (x0 + length, 40) facing the street (-z): a building of its own. */
const wall = (x0: number, patch: Partial<DecalWall> = {}): DecalWall => ({
  building: `b${x0}`,
  osm: `w${x0}`,
  district: "targ",
  use: "garage",
  landmark: false,
  a: { x: x0, z: 40 },
  b: { x: x0 + 8, z: 40 },
  nx: 0,
  nz: -1,
  length: 8,
  base: 0,
  top: 3,
  from: 0,
  blind: false,
  glassFree: true,
  holo: false,
  passages: false,
  neighbourTop: () => null,
  boards: [],
  // The renderer's plinth band: 0.2 m under the foot to 0.55 m over the ground floor's line.
  band: { bottom: -0.2, top: (patch.base ?? 0) + 0.55 },
  ...patch,
});

/** Thirty walls side by side, each 8 m long with 2 m between them. */
const row = (patch: Partial<DecalWall> = {}): DecalWall[] => Array.from({ length: 30 }, (_, k) => wall(k * 10, patch));

const ctx = (patch: Partial<DecalContext> = {}): DecalContext => ({
  groundY: () => 0,
  ...patch,
});

const decals = (walls: readonly DecalWall[], c: Partial<DecalContext> = {}, district: LublinChunkData["district"] = "targ", furniture: StreetPropItem[] = [], heights?: number[], more: Partial<LublinChunkData> = {}) => {
  const base = chunk(district, heights);
  const site = new Site([{ ...base, ...more, streets: [...base.streets, ...(more.streets ?? [])] }]);
  const byChunk = new Map<string, StreetPropItem[]>([["t-0-0", [...furniture]]]);
  const out = addDecals(byChunk, site, walls, ctx(c));
  const items = byChunk.get("t-0-0")!.filter((i) => !furniture.includes(i));
  return {
    items,
    of: (prop: string) => items.filter((i) => i.prop === prop),
    out,
  };
};

/** The wall a wall decal stands on: its foot on the face, facing out, its span inside the ends. */
const onItsWall = (i: StreetPropItem, walls: readonly DecalWall[], width: number): DecalWall => {
  const w = walls.find((x) => Math.abs(i.z - x.a.z) < 0.01 && i.x >= x.a.x - 1e-6 && i.x <= x.b.x + 1e-6)!;
  expect(w, `${i.prop} at ${i.x},${i.z}`).toBeDefined();
  expect(Math.abs(Math.cos(i.yaw) - w.nz)).toBeLessThan(1e-3);
  expect(i.x - width / 2).toBeGreaterThanOrEqual(w.a.x + END_ROOM - 0.02);
  expect(i.x + width / 2).toBeLessThanOrEqual(w.b.x - END_ROOM + 0.02);
  return w;
};

describe("graffiti (ADR-0058 stage 6)", () => {
  it("paints walls without glass at street level in a district that takes it, flat on the face, over the pavement, under the top", () => {
    const walls = row();
    const g = decals(walls).of("graffiti");
    expect(g.length).toBeGreaterThan(15);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      const w = onItsWall(i, walls, l.width);
      expect(i.y + l.lift).toBeGreaterThanOrEqual(STREET_LIFT - 1e-6);
      expect(i.y + l.lift + l.height).toBeLessThanOrEqual(w.top - 0.3 + 1e-6);
    }
    // The same map, the same paint.
    expect(decals(row()).of("graffiti")).toEqual(g);
  });

  it("paints less on the deptak and nothing in the Old Town, by the district the piece is in", () => {
    const targ = decals(row()).of("graffiti").length;
    const deptak = decals(row({ district: "shinsekai-7" }), {}, "shinsekai-7").of("graffiti").length;
    expect(deptak).toBeLessThan(targ);
    expect(deptak).toBeGreaterThan(0);
    expect(decals(row({ district: "kanal" }), {}, "kanal").of("graffiti")).toHaveLength(0);
    // A building of the market reaching into the Old Town: its pieces there stay out.
    expect(decals(row(), {}, "kanal").of("graffiti")).toHaveLength(0);
  });

  it("spares the listed buildings the map does not tag (`LISTED_BUILDINGS`, T-124)", () => {
    const listed = [...LISTED_BUILDINGS.keys()][0]!;
    expect(listed).toBe("r1071051");
    // Two walls that are painted: the first the listed building's, the second a split part of it (`r…/1`), the others plain.
    const [first, second] = [...new Set(decals(row()).of("graffiti").map((i) => Math.floor(i.x / 10)))];
    expect(second).toBeDefined();
    const walls = row().map((w, k) => (k === first ? { ...w, osm: listed } : k === second ? { ...w, osm: `${listed}/1` } : w));
    const painted = decals(walls).of("graffiti").map((i) => Math.floor(i.x / 10));
    expect(painted.length).toBeGreaterThan(0);
    expect(painted.filter((k) => k === first || k === second)).toHaveLength(0);
  });

  it("spares every house of the register of monuments, the doubtful ones too (ADR-0143 P3i)", () => {
    const { houses, doubtful } = loadRegister();
    for (const list of [houses, doubtful]) {
      const own = list.map((h) => h.id).find((id) => !LISTED_BUILDINGS.has(id))!;
      expect(own).toBeDefined();
      expect(decals(row({ osm: own })).of("graffiti"), own).toHaveLength(0);
      expect(decals(row({ osm: `${own}/1` })).of("graffiti"), own).toHaveLength(0);
    }
  });

  it("keeps off what is bolted on the wall, the venues' fronts and the bands that stick out of it (ADR-0143 P3i)", () => {
    const span = { u0: 0, u1: 10, bottom: 0, top: 9 };
    expect(decals(row()).of("graffiti").length).toBeGreaterThan(0);
    expect(decals(row({ fixtures: [span] })).of("graffiti").filter((i) => GRAFFITI_TABLE[graffitiLayout(i.variant!).design]!.kind !== "roller")).toHaveLength(0);
    expect(decals(row({ fronts: [span] })).of("graffiti")).toHaveLength(0);
    // Under a cornice: every piece ends 0.2 m below it at least.
    for (const [trim, end] of [[{ bottom: 2.3, top: 2.6 }, 3], [{ bottom: 1.7, top: 1.9 }, 4.5]] as const) {
      const low = decals(row({ trims: [trim], top: end })).of("graffiti");
      // The hand takes the larger free part of such a wall: 10 and 17 pieces, 3 and 5 when it only gave up what lies across.
      expect(low.length, `${trim.bottom}`).toBeGreaterThan(7);
      for (const i of low) {
        const g = graffitiLayout(i.variant!);
        const [bottom, top] = [i.y + g.lift, i.y + g.lift + g.height];
        expect(top <= trim.bottom - TRIM_ROOM + 0.11 || bottom >= trim.top + TRIM_ROOM - 0.11, `${bottom}..${top}`).toBe(true);
      }
    }
  });

  it("measures its room by these numbers, on every kind of wall (ADR-0143 P3i)", () => {
    expect({ END_ROOM, BOARD_ROOM, STREET_LIFT, MURAL_LIFT, PLINTH_MIN, BAND_ROOM, PANE_ROOM, WALL_STEP, DECAL_ROOM, TRIM_ROOM }).toEqual({ END_ROOM: 0.3, BOARD_ROOM: 0.3, STREET_LIFT: 0.3, MURAL_LIFT: 0.5, PLINTH_MIN: 0.9, BAND_ROOM: 0.05, PANE_ROOM: 0.1, WALL_STEP: 9, DECAL_ROOM: 0.1, TRIM_ROOM: 0.3 });
    // Those that no other test reads (the plinth's foot and head, the wall's top, what is bolted on), by where every piece stands.
    const long = (patch: Partial<DecalWall>): DecalWall[] => Array.from({ length: 9 }, (_, k) => wall(k * 30, { b: { x: k * 30 + 26, z: 40 }, length: 26, ...patch }));
    const sum = (patch: Partial<DecalWall>): number => decals(long(patch)).of("graffiti").reduce((h, i) => (Math.imul(h, 31) + Math.round(i.x * 100) + i.variant! + Math.round(i.y * 100)) | 0, 7);
    expect([
      sum({ glassFree: false, base: 1.8 }),
      sum({ top: 4 }),
      sum({ top: 4, fixtures: [4, 7, 10, 13, 16, 19, 22].map((u) => ({ u0: u, u1: u + 0.5, bottom: 0, top: 2 })) }),
    ]).toEqual([-841177660, -1555554429, -782970860]);
  });

  it("keeps 5 cm off what is bolted on the wall", () => {
    const stays = (gap: number): boolean => {
      const first = decals(row()).of("graffiti").find((i) => GRAFFITI_TABLE[graffitiLayout(i.variant!).design]!.kind !== "roller")!;
      const u = (first.x % 10) + graffitiLayout(first.variant!).width / 2 + gap;
      const walls = row().map((w, k) => (k === Math.floor(first.x / 10) ? { ...w, fixtures: [{ u0: u, u1: u + 0.1, bottom: 0.5, top: 2.5 }] } : w));
      return decals(walls).of("graffiti").some((i) => i.x === first.x && i.variant === first.variant);
    };
    expect([stays(0.035), stays(0.065)]).toEqual([false, true]);
  });

  it("writes beside a pipe, not beside a small thing on the wall", () => {
    // Over the wall's top it takes no room, so only the hand's place by it changes.
    const by = (tall: number) => decals(row({ fixtures: [{ u0: 4, u1: 4.3, bottom: 20, top: 20 + tall }] })).of("graffiti");
    expect(by(2.4)).toEqual(decals(row()).of("graffiti"));
    expect(by(2.6)).not.toEqual(by(2.4));
  });

  it("spares landmarks, buildings of historic, sacred or civic use and those the map tags historic or heritage", () => {
    for (const patch of [{ landmark: true }, { use: "historic" }, { use: "church" }, { use: "civic" }]) expect(decals(row(patch)).of("graffiti"), JSON.stringify(patch)).toHaveLength(0);
    for (const t of [{ historic: "building" }, { heritage: "2" }] as Tags[]) {
      const tags = new Map<string, Tags>(row().map((w): [string, Tags] => [w.osm, t]));
      expect(decals(row(), { buildingTags: tags }).of("graffiti"), JSON.stringify(t)).toHaveLength(0);
    }
  });

  it("goes on a glazed wall only on its plinth band's face, where the band stands tall enough over the paving", () => {
    expect(decals(row({ glassFree: false })).of("graffiti")).toHaveLength(0);
    expect(decals(row({ glassFree: false, base: 0.3 })).of("graffiti")).toHaveLength(0);
    // No band drawn (a building with the game's doorways is turned down anyway): no plinth piece.
    expect(decals(row({ glassFree: false, base: 1.6, band: null })).of("graffiti")).toHaveLength(0);
    const g = decals(row({ glassFree: false, base: 1.6 })).of("graffiti");
    expect(g.length).toBeGreaterThan(5);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      expect(l.band).toBe(true);
      expect(i.y + l.lift + l.height).toBeLessThanOrEqual(1.6 + 0.55 - 0.05 + 1e-6);
      expect(i.y + l.lift).toBeGreaterThanOrEqual(0.12 - 1e-6);
    }
  });

  it("starts a piece on the wall itself, a mural and a plate over the plinth band, which would hide it", () => {
    const tags = new Map(row().map((w): [string, Tags] => [w.osm, { "addr:housenumber": "5", "addr:street": "Testowa" }]));
    const { items } = decals(row({ base: 1.2, top: 5 }), { buildingTags: tags });
    const walls = items.filter((i) => i.prop === "house-plate" || (i.prop === "graffiti" && !graffitiLayout(i.variant).band));
    expect(walls.length).toBeGreaterThan(20);
    for (const i of walls) {
      const lift = i.prop === "house-plate" ? plateLayout(i.variant).lift : graffitiLayout(i.variant).lift;
      expect(i.y + lift, i.prop).toBeGreaterThanOrEqual(1.2 + 0.55 + BAND_ROOM - 1e-6);
    }
    const murals = decals(row({ blind: true, from: 0, top: 9 })).of("graffiti");
    expect(murals.length).toBeGreaterThan(5);
    for (const i of murals) expect(i.y + graffitiLayout(i.variant).lift).toBeGreaterThanOrEqual(0.55 + BAND_ROOM - 1e-6);
  });

  it("paints a firewall over its neighbour as a mural, never where a holo-ad may hang", () => {
    const fire = row({ blind: true, from: 6, top: 16 });
    const g = decals(fire).of("graffiti");
    expect(g.length).toBeGreaterThan(5);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      expect(i.y + l.lift).toBeGreaterThanOrEqual(6 + MURAL_LIFT - 1e-6);
      // No smaller than its design is painted.
      expect(l.width).toBeGreaterThanOrEqual(GRAFFITI_TABLE[l.design]!.from - 1e-6);
    }
    expect(decals(row({ blind: true, from: 6, top: 16, holo: true })).of("graffiti")).toHaveLength(0);
    // A firewall the shader glazes (none is: a party wall has no bays) takes none either.
    expect(decals(row({ blind: true, from: 6, top: 16, glassFree: false })).of("graffiti")).toHaveLength(0);
  });

  it("paints nothing on a wall too low for a piece over the pavement", () => {
    expect(decals(row({ top: 0.7 })).of("graffiti")).toHaveLength(0);
    // Room for the smallest designs, never stretched: 0.9 m between the plinth band and the wall's top.
    expect(decals(row({ top: 1.9 })).of("graffiti").length).toBeGreaterThan(0);
  });

  it("keeps out of taller neighbours, the venues' boards, the passages and an open front's lack", () => {
    expect(decals(row({ neighbourTop: () => 2.5 })).of("graffiti")).toHaveLength(0);
    // A neighbour lower than its bottom is no obstacle.
    expect(decals(row({ neighbourTop: () => 0.2 })).of("graffiti").length).toBeGreaterThan(15);
    expect(decals(row({ boards: [{ u0: 0, u1: 8, bottom: 0.2, top: 2.5 }] })).of("graffiti")).toHaveLength(0);
    expect(decals(row({ passages: true })).of("graffiti")).toHaveLength(0);
    // The walls turned to face into the garages' row: no open ground in front.
    const inward = row().map((w) => ({
      ...w,
      a: { x: w.a.x, z: 41 },
      b: { x: w.b.x, z: 41 },
    }));
    expect(decals(inward).of("graffiti")).toHaveLength(0);
  });

  it("looks for a taller neighbour along the whole piece, from the wall's face to before the paint on a plinth band (ADR-0143 P3i)", () => {
    /** Neighbours over the wall's face from `from` to `to` before it, `wide` of each 10 m of the row, 4 m from the wall's start. */
    const beside = (from: number, to: number, wide = 10, top = 9) => ({ neighbourTop: (x: number, z: number) => (40 - z > from && 40 - z < to && Math.abs((x % 10) - 4) < wide / 2 ? top : null) });
    const all = decals(row()).of("graffiti").length;
    const count = (patch: Partial<DecalWall>): number => decals(row(patch)).of("graffiti").length;
    expect([count(beside(0.02, 0.04)), count(beside(0.08, 0.12))]).toEqual([0, 0]);
    expect([count(beside(-1, 0.02)), count(beside(0.12, 1))]).toEqual([all, all]);
    // A post in the middle of the wall, between the pieces' ends: none lies over it.
    const walls = row(beside(-1, 1, 0.24));
    const g = decals(walls).of("graffiti");
    expect(g.length).toBeGreaterThan(5);
    for (const i of g) expect(Math.abs((i.x % 10) - 4)).toBeGreaterThan(graffitiLayout(i.variant).width / 2 - 0.02);
    expect(decals(row()).of("graffiti").some((i) => Math.abs((i.x % 10) - 4) < graffitiLayout(i.variant).width / 2 - 0.2)).toBe(true);
  });

  it("goes on no house on church land and on no wall with a masonry one right before it (ADR-0143 P3i)", () => {
    const walls = row();
    const g = decals(walls, { church: new Set(walls.slice(0, 15).map((w) => w.osm)) }).of("graffiti");
    expect(g.length).toBeGreaterThan(5);
    expect(g.every((i) => i.x > 149)).toBe(true);
    // The map's wall 0.1 m before the row's first half: 2 m of it hide the piece, 0.2 m do not.
    const before = (height: number, kind = "wall") => decals(row(), {}, "targ", [], undefined, { barriers: [{ id: "w9", kind, height, line: [0, 39.9, 149, 39.9] }] } as never).of("graffiti").filter((i) => i.x < 149).length;
    expect(before(2)).toBe(0);
    expect([before(0.2), before(2, "fence")].every((n) => n > 5)).toBe(true);
  });

  it("stands its bottom over the paving under both its ends", () => {
    // The paving rising 2 m along every wall: the bottom over its higher end.
    const g = decals(row(), { surfaceY: (p: Pt) => (p.x % 10) * 0.25 }).of("graffiti");
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      const high = ((i.x + l.width / 2) % 10) * 0.25;
      expect(i.y + l.lift).toBeGreaterThanOrEqual(high + 0.05 - 1e-6);
    }
  });
});

describe("decals on one wall", () => {
  it("keep apart: the plate first, the graffiti of the street and of the plinth round it, a younger layer over an older one only", () => {
    // Walls without glass on a 1.6 m plinth: both zones offer graffiti; the first wall also a plate.
    const walls = row({ base: 1.6, top: 6 });
    const { items } = decals(walls, { buildingTags: new Map(walls.map((w): [string, Tags] => [w.osm, { "addr:housenumber": "3", "addr:street": "Testowa" }])) });
    expect(items.filter((i) => i.prop === "house-plate").length).toBeGreaterThan(20);
    const rect = (i: StreetPropItem) => {
      if (i.prop === "house-plate") {
        const p = plateLayout(i.variant);
        return { u0: i.x - HOUSE_PLATE.width / 2, u1: i.x + HOUSE_PLATE.width / 2, bottom: i.y + p.lift, top: i.y + p.lift + HOUSE_PLATE.height, layer: null };
      }
      const g = graffitiLayout(i.variant);
      return { u0: i.x - g.width / 2, u1: i.x + g.width / 2, bottom: i.y + g.lift, top: i.y + g.lift + g.height, layer: g.layer ?? 0 };
    };
    let pairs = 0;
    for (const w of walls) {
      const on = items.filter((i) => i.prop !== "drain-grate" && i.prop !== "sticker" && Math.abs(i.z - 40) < 0.01 && i.x >= w.a.x && i.x <= w.b.x).map(rect);
      for (const a of on) {
        for (const b of on) {
          if (a === b) continue;
          pairs++;
          if (a.layer !== null && b.layer !== null && a.layer !== b.layer) continue;
          expect(a.u0 >= b.u1 || a.u1 <= b.u0 || a.bottom >= b.top || a.top <= b.bottom, `${w.building}`).toBe(true);
        }
      }
    }
    expect(pairs).toBeGreaterThan(10);
  });
});

describe("the rooms a wall decal keeps", () => {
  it("keeps 0.3 m (`BOARD_ROOM`) under a venue's board over it", () => {
    // A board along every wall from 2.35 m: the highest pieces (to 2.2 m) come within 0.3 m of it.
    const g = decals(row({ boards: [{ u0: 0, u1: 8, bottom: 2.35, top: 2.9 }] })).of("graffiti");
    expect(g.length).toBeGreaterThan(10);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      expect(i.y + l.lift + l.height).toBeLessThanOrEqual(2.35 - 0.3 + 1e-6);
    }
  });

  it("keeps 3 m (`PASSAGE_ROOM`) from a passage's axis", () => {
    // A passage through the middle of every wall.
    const passages = row().map((w) => ({ building: w.building, from: { x: w.a.x + 4, z: 38 }, to: { x: w.a.x + 4, z: 50 }, width: 3, height: 3, rise: 0.5 }));
    const g = decals(row(), {}, "targ", [], undefined, { passages }).of("graffiti");
    for (const i of g) expect(Math.abs(((i.x % 10) + 10) % 10 - 4), `${i.x}`).toBeGreaterThanOrEqual(3 - 1e-6);
    // Without them the middles are painted.
    expect(decals(row()).of("graffiti").some((i) => Math.abs((i.x % 10) - 4) < 3)).toBe(true);
  });

  it("counts a door's frame (`DOOR_FRAME`, 0.15 m) round its leaf", () => {
    const w = wall(0);
    const door: StreetPropItem = { prop: "door", x: 3, y: 0.1, z: 40, yaw: Math.PI, variant: doorVariant({ model: "steel", width: 1.2, height: 2.3 }) };
    const [r] = doorsOn(w, [door]);
    expect(r!.u0).toBeCloseTo(3 - 0.6 - 0.15, 6);
    expect(r!.u1).toBeCloseTo(3 + 0.6 + 0.15, 6);
    expect(r!.bottom).toBeCloseTo(0.1 - 0.15, 6);
    expect(r!.top).toBeCloseTo(0.1 + 2.3 + 0.15, 6);
    // A door of another wall (turned away, or off the face) is not this wall's.
    expect(doorsOn(w, [{ ...door, yaw: 0 }])).toEqual([]);
    expect(doorsOn(w, [{ ...door, z: 40.5 }])).toEqual([]);
  });
});

describe("decals and the doors of the facades (ADR-0058 stage 9)", () => {
  it("keep off a door of their wall, its frame included", () => {
    // A roller shutter 2.4 m wide in the middle of every wall, its foot on the pavement.
    const doors = row().map((w): StreetPropItem => ({ prop: "door", x: w.a.x + 4, y: 0, z: 40, yaw: Math.PI, variant: doorVariant({ model: "shutter", width: 2.4, height: 2.6 }) }));
    const g = [3, 3.4, 3.8].flatMap((top) => decals(row({ top }), {}, "targ", doors).of("graffiti"));
    expect(g.length).toBeGreaterThan(5);
    for (const i of g) {
      const l = graffitiLayout(i.variant);
      const d = doors.find((x) => Math.abs(x.x - i.x) < 4)!;
      expect(i.x + l.width / 2 <= d.x - 1.2 - DOOR_FRAME + 1e-6 || i.x - l.width / 2 >= d.x + 1.2 + DOOR_FRAME - 1e-6, `${i.x}`).toBe(true);
    }
  });
});

describe("decals in the renderer's furniture blocks", () => {
  it("go only into a block the furniture already fills: a block of decals alone would be a mesh more", () => {
    // Blocks of 100 m along x: a bench in the first only.
    const blockOf = (p: Pt) => String(Math.floor(p.x / 100));
    const bench: StreetPropItem = { prop: "bench", x: 50, y: 0, z: 24, yaw: 0, variant: 0 };
    const { items, out } = decals(row(), { blockOf }, "targ", [bench]);
    expect(items.length).toBeGreaterThan(10);
    for (const i of items) expect(blockOf(i), `${i.prop} at ${i.x}`).toBe("0");
    expect(out.rejected["graffiti block"]).toBeGreaterThan(0);
    expect(out.rejected["drain-grate block"]).toBeGreaterThan(0);
  });
});

describe("house number plates", () => {
  it("puts the map's number on the building's street wall without glass, the plate over the pavement", () => {
    const walls = [wall(0)];
    const p = decals(walls, {
      buildingTags: new Map([["w0", { "addr:housenumber": "12a", "addr:street": "Testowa" }]]),
    }).of("house-plate");
    expect(p).toHaveLength(1);
    const l = plateLayout(p[0]!.variant);
    expect([l.number, l.letter]).toEqual([12, 1]);
    expect(p[0]!.y + l.lift).toBeCloseTo(PLATE_LIFT, 1);
    onItsWall(p[0]!, walls, HOUSE_PLATE.width);
  });

  it("puts the plate only on a wall facing the street of its `addr:street` (T-125)", () => {
    // The building's south wall (8 m) faces Testowa, its east wall (6 m) Boczna along x = 15.
    const south = wall(0);
    const east = wall(0, { a: { x: 8, z: 40 }, b: { x: 8, z: 46 }, nx: 1, nz: 0, length: 6 });
    // No row of buildings behind them here: both walls look onto open ground.
    const boczna = { buildings: [], streets: [{ name: "Boczna", kind: "residential", line: [15, 0, 15, 60] }] };
    const plateOn = (street?: string) => {
      const tags = new Map([["w0", { "addr:housenumber": "4", ...(street ? { "addr:street": street } : {}) }]]);
      const p = decals([south, east], { buildingTags: tags }, "targ", [], undefined, boczna).of("house-plate");
      return p.length === 0 ? "none" : p.length === 1 ? (Math.abs(p[0]!.x - 8) < 0.01 ? "east" : "south") : "both";
    };
    expect(plateOn("Boczna")).toBe("east");
    expect(plateOn("Testowa")).toBe("south");
    // No street in the address, or one the building does not face: no plate (a number on another street reads as its).
    expect(plateOn()).toBe("none");
    expect(plateOn("Inna")).toBe("none");
    // Only the east wall to take a plate, the address on Testowa: none on Boczna's side.
    const tags = new Map([["w0", { "addr:housenumber": "4", "addr:street": "Testowa" }]]);
    expect(decals([east], { buildingTags: tags }, "targ", [], undefined, boczna).of("house-plate")).toHaveLength(0);
  });

  it("lifts the plate over the plinth band, but not out of sight over a steep street", () => {
    const tags = new Map([["w0", { "addr:housenumber": "9", "addr:street": "Testowa" }]]);
    const over = decals([wall(0, { base: 2, top: 9 })], { buildingTags: tags }).of("house-plate");
    expect(over).toHaveLength(1);
    expect(over[0]!.y + plateLayout(over[0]!.variant).lift).toBeGreaterThanOrEqual(2 + 0.55 + BAND_ROOM - 1e-6);
    expect(decals([wall(0, { base: 2.9, top: 9 })], { buildingTags: tags }).of("house-plate")).toHaveLength(0);
  });

  it("puts none without a number, on a glazed wall, a landmark or a wall facing no street; on the old town's houses it does", () => {
    const tags = new Map([["w0", { "addr:housenumber": "7", "addr:street": "Testowa" }]]);
    expect(decals([wall(0)], {}).of("house-plate")).toHaveLength(0);
    expect(
      decals([wall(0)], {
        buildingTags: new Map([["w0", { "addr:housenumber": "bez numeru", "addr:street": "Testowa" }]]),
      }).of("house-plate"),
    ).toHaveLength(0);
    expect(decals([wall(0, { glassFree: false })], { buildingTags: tags }).of("house-plate")).toHaveLength(0);
    expect(decals([wall(0, { landmark: true })], { buildingTags: tags }).of("house-plate")).toHaveLength(0);
    const back = wall(0, { a: { x: 8, z: 50 }, b: { x: 0, z: 50 }, nz: 1 });
    expect(decals([back], { buildingTags: tags }).of("house-plate")).toHaveLength(0);
    expect(decals([wall(0, { district: "kanal", use: "historic" })], { buildingTags: tags }, "kanal").of("house-plate")).toHaveLength(1);
    // What the graffiti keeps off, a plate does not.
    const all = { u0: 0, u1: 8, bottom: 0, top: 3 };
    for (const over of [{ fixtures: [all] }, { fronts: [all] }, { trims: [all] }]) expect(decals([wall(0, over)], { buildingTags: tags }).of("house-plate"), JSON.stringify(over)).toHaveLength(1);
  });
});

describe("stickers", () => {
  const lamps = Array.from(
    { length: 40 },
    (_, k): StreetPropItem => ({
      prop: "lamp-road",
      x: 2 + k * 7,
      y: 0,
      z: 24,
      yaw: 0.3,
      variant: 0,
    }),
  );
  // Modern lamps' square shafts take three faces only: two stickers meet on a face often.
  const modern = Array.from(
    { length: 140 },
    (_, k): StreetPropItem => ({
      prop: "lamp-modern-pole",
      x: 1 + k * 2,
      y: 0,
      z: 37,
      yaw: -0.2,
      variant: 0,
    }),
  );

  it("sticks them on the hosts' faces at their heights, at their feet with their yaw, apart on one face", () => {
    const hosts = [...lamps, ...modern];
    const s = decals([], {}, "targ", hosts).of("sticker");
    expect(s.length).toBeGreaterThan(100);
    for (const i of s) {
      const l = stickerLayout(i.variant);
      const h = STICKER_HOSTS[l.host]!;
      expect(hosts.some((p) => p.prop === h.kind && p.x === i.x && p.z === i.z && p.yaw === i.yaw)).toBe(true);
      expect(hostFaces(h)).toContain(l.face);
      expect(l.lift).toBeGreaterThanOrEqual(h.low - 1e-6);
      expect(l.lift).toBeLessThanOrEqual(h.high + 1e-6);
      for (const o of s) {
        if (o === i || o.x !== i.x || o.z !== i.z) continue;
        const m = stickerLayout(o.variant);
        if (m.face === l.face) expect(Math.abs(m.lift - l.lift)).toBeGreaterThanOrEqual(STICKER_GAP - 1e-6);
      }
    }
  });

  it("sticks fewer in the Old Town, none on a lamp drawn as a utility pole nor on a pole of another kind", () => {
    expect(decals([], {}, "kanal", lamps).of("sticker").length).toBeLessThan(decals([], {}, "targ", lamps).of("sticker").length / 2);
    expect(decals([], { poleLamp: () => true }, "targ", lamps).of("sticker")).toHaveLength(0);
    expect(
      decals(
        [],
        {},
        "targ",
        lamps.map((l) => ({ ...l, prop: "lamp-pastoral" })),
      ).of("sticker"),
    ).toHaveLength(0);
  });
});

describe("gully grates", () => {
  it("lays them in the carriageway at both kerbs, apart, off the zebra and its band", () => {
    const g = decals([]).of("drain-grate");
    expect(g.length).toBeGreaterThan(10);
    for (const i of g) {
      const kerb = i.z < 30 ? 26 : 34;
      // Facing the kerb, its kerb side `KERB_GAP` short of it.
      expect(Math.abs(Math.cos(i.yaw) - (i.z < 30 ? -1 : 1))).toBeLessThan(1e-3);
      expect(Math.abs(Math.abs(i.z - kerb) - (KERB_GAP + DRAIN_GRATE.width / 2))).toBeLessThan(0.06);
      expect(i.x < 60 - 0.5 - DRAIN_GRATE.length / 2 || i.x > 64 + 0.5 + DRAIN_GRATE.length / 2, `${i.x}`).toBe(true);
      for (const o of g) if (o !== i) expect(Math.hypot(o.x - i.x, o.z - i.z)).toBeGreaterThanOrEqual(GRATE_SPACING - 1e-6);
    }
    expect(g.some((i) => i.z < 30)).toBe(true);
    expect(g.some((i) => i.z > 30)).toBe(true);
    // Before and after the zebra, on both kerbs.
    for (const side of [-1, 1])
      for (const z of [26, 34])
        expect(
          g.some((i) => Math.abs(i.x - (62 + side * 3.7)) < 1 && Math.abs(i.z - z) < 0.5),
          `${side} ${z}`,
        ).toBe(true);
  });

  it("keeps off a manhole and records the road's fall under it, none on a road steeper than the casting takes", () => {
    const base = decals([]).of("drain-grate");
    const hole: StreetPropItem = {
      prop: "manhole",
      x: base[0]!.x,
      y: 0,
      z: base[0]!.z,
      yaw: 0,
      variant: 0,
    };
    expect(
      decals([], {}, "targ", [hole])
        .of("drain-grate")
        .some((i) => Math.hypot(i.x - hole.x, i.z - hole.z) < 0.8),
    ).toBe(false);
    // 5 % up along x: the fall along the kerb is in the variant (local x runs along the kerb).
    const tilted = decals([], { groundY: (p: Pt) => p.x * 0.05 }).of("drain-grate");
    expect(tilted.length).toBe(base.length);
    for (const i of tilted) expect(Math.abs(Math.abs(grateLayout(i.variant).slopeX) - 0.05)).toBeLessThan(0.006);
    expect(decals([], { groundY: (p: Pt) => p.x * 0.2 }).of("drain-grate")).toHaveLength(0);
  });

  it("lays none with a corner off the plane of its variant, where the terrain bends under it (G-522)", () => {
    // A ridge every 1.3 m along the kerb, its sides 10 % steep: a grate across one fits no plane.
    const ridged = (p: Pt) => 0.13 * Math.abs((((p.x / 1.3) % 1) + 1) % 1 - 0.5);
    const g = decals([], { groundY: ridged }).of("drain-grate");
    expect(g.length).toBeGreaterThan(0);
    for (const i of g) {
      const { slopeX, slopeZ } = grateLayout(i.variant);
      const [cos, sin] = [Math.cos(i.yaw), Math.sin(i.yaw)];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const [lx, lz] = [(a * DRAIN_GRATE.length) / 2, (b * DRAIN_GRATE.width) / 2];
        const y = ridged({ x: i.x + lx * cos + lz * sin, z: i.z - lx * sin + lz * cos });
        expect(Math.abs(y - (i.y + slopeX * lx + slopeZ * lz)), `${i.x},${i.z}`).toBeLessThanOrEqual(GRATE_PLANE);
      }
    }
  });

  it("keeps every grate wholly on the carriageway, off the zebras' bands and apart, on a street of kerb extensions and zebras", () => {
    const c = chunk("targ");
    // A kerb extension 0.3 m wide every 2 m on the north side (the sidewalk drawn 0.8 m over the road),
    // and a zebra every 20 m.
    const nubs = Array.from({ length: 150 }, (_, k) => ({
      surface: "sidewalk" as const,
      outline: [k * 2, 33.2, k * 2 + 0.3, 33.2, k * 2 + 0.3, 34, k * 2, 34],
    }));
    const zebras = Array.from({ length: 15 }, (_, k) => ({
      surface: "crossing" as const,
      outline: [k * 20 + 8, 26, k * 20 + 12, 26, k * 20 + 12, 34, k * 20 + 8, 34],
    }));
    const site = new Site([{ ...c, ground: [...c.ground.slice(0, 3), ...nubs, ...zebras] }]);
    const byChunk = new Map<string, StreetPropItem[]>([["t-0-0", []]]);
    addDecals(byChunk, site, [], ctx());
    const g = byChunk.get("t-0-0")!.filter((i) => i.prop === "drain-grate");
    expect(g.length).toBeGreaterThan(10);
    const inBox = (p: Pt, o: readonly number[]) => p.x >= o[0]! && p.x <= o[2]! && p.z >= o[1]! && p.z <= o[5]!;
    for (const i of g) {
      const n = { x: Math.sin(i.yaw), z: Math.cos(i.yaw) };
      const corners = grateCorners(i, n);
      for (const q of corners) {
        expect(q.z > 26 && q.z < 34, `${i.x},${i.z} on the road`).toBe(true);
        expect(
          nubs.some((s) => inBox(q, s.outline)),
          `${i.x},${i.z} under a kerb extension`,
        ).toBe(false);
        // A zebra's band: its outline, 0.5 m past its sides.
        expect(
          zebras.some((s) => q.x > s.outline[0]! - 0.5 && q.x < s.outline[2]! + 0.5),
          `${i.x},${i.z} on a zebra`,
        ).toBe(false);
      }
      for (const o of g) if (o !== i) expect(Math.hypot(o.x - i.x, o.z - i.z), `${i.x},${i.z}`).toBeGreaterThanOrEqual(GRATE_SPACING - 1e-6);
    }
  });

  it("finds the kerb where a sidewalk is drawn over the road's edge", () => {
    const c = chunk("targ");
    // The north sidewalk reaching a metre over the carriageway: its kerb at z = 33.
    const site = new Site([
      {
        ...c,
        ground: [c.ground[0]!, { surface: "sidewalk", outline: [0, 33, 300, 33, 300, 38, 0, 38] }, c.ground[2]!],
      },
    ]);
    const byChunk = new Map<string, StreetPropItem[]>([["t-0-0", []]]);
    addDecals(byChunk, site, [], ctx());
    const north = byChunk.get("t-0-0")!.filter((i) => i.prop === "drain-grate" && i.z > 30);
    expect(north.length).toBeGreaterThan(5);
    for (const i of north) expect(i.z).toBeCloseTo(33 - KERB_GAP - DRAIN_GRATE.width / 2, 1);
  });

  it("lays none beside a road with no ground for a kerb beside it", () => {
    const c = chunk("targ");
    const site = new Site([
      {
        ...c,
        ground: [
          { surface: "road", outline: [0, 26, 300, 26, 300, 34, 0, 34] },
          { surface: "rail", outline: [0, 34, 300, 34, 300, 38, 0, 38] },
          { surface: "water", outline: [0, 20, 300, 20, 300, 26, 0, 26] },
        ],
      },
    ]);
    const byChunk = new Map<string, StreetPropItem[]>([["t-0-0", []]]);
    addDecals(byChunk, site, [], ctx());
    expect(byChunk.get("t-0-0")!.filter((i) => i.prop === "drain-grate")).toHaveLength(0);
  });
});
