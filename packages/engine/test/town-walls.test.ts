import { MAP_CHUNKS, rawHeight } from "@seki/sim";
import { type LublinBuildingData, buildingView, keptWalls, wallStateAt } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { TOWN_CODE, townAlpha } from "../src/npr/town-mark";
import { WORN_MARK } from "../src/npr/worn-mark";
import { type FacadeFrame, PLINTH_BAND, facadeFrame, plinthBand } from "../src/renderer/mapcity/facade-frame";
import { planNearBuilding } from "../src/renderer/mapcity/facade-plan";
import { WINDOW_STYLE } from "../src/renderer/mapcity/facade-style";
import { mapBuilding } from "../src/renderer/mapcity/map-building";
import { centroid } from "../src/renderer/mapcity/polygon";
import { townState, townWalls } from "../src/renderer/mapcity/town-walls";
import { drainpipes } from "../src/renderer/mapcity/wall-clutter";
import { MeshSink } from "../src/renderer/mesh-sink";

/** The marks of the worn walls on the houses without a front of 2077 (`town-walls.ts`, ADR-0143 P3a-3). */

type Chunk = (typeof MAP_CHUNKS)[number];
const frameOf = (b: LublinBuildingData, d: Chunk["district"]): FacadeFrame | null => {
  const view = buildingView(b, d);
  if (view.kind !== "building") return null;
  const ring = Array.from({ length: b.outline.length / 2 }, (_, i) => ({ x: b.x + b.outline[2 * i]!, z: b.z + b.outline[2 * i + 1]! }));
  return facadeFrame(mapBuilding(1, { ring, view, at: { x: b.x, y: b.y, z: b.z } }, (x, z) => rawHeight(x, z)), () => null);
};
const all = MAP_CHUNKS.flatMap((c) => c.buildings.flatMap((b) => { const f = frameOf(b, c.district); return f ? [{ b, f }] : []; }));
const worn = (a: number): boolean => a > 0.9865 && a < 0.9995;
/** The house in the mesh with its marks on: its vertices, and the first of them that carry one. */
const marked = (f: FacadeFrame, pipes: Parameters<typeof townWalls>[4] = drainpipes(f)) => {
  const sink = new MeshSink();
  planNearBuilding(sink, f, false);
  const plain = [...sink.uvs2];
  townWalls(sink, 0, sink.vertexCount, f, pipes);
  const at = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => worn(sink.colors[4 * i + 3]!));
  return { sink, at, codes: at.map((i) => Math.round((sink.uvs2[2 * i + 1]! - plain[2 * i + 1]!) / WORN_MARK)) };
};
const withB = (f: FacadeFrame, b: Partial<FacadeFrame["b"]>): FacadeFrame => ({ ...f, b: { ...f.b, ...b } });
const withStyle = (f: FacadeFrame, s: Partial<FacadeFrame["style"]>): FacadeFrame => ({ ...f, style: { ...f.style, ...s } });
/** A plastered tenement of Podzamcze, with a pipe and a plinth. */
const HOUSE = all.find(({ b, f }) => wallStateAt(b.x, b.z) === 1.3 && townState(f) >= 1 && f.style.wallDetail === "plaster" && f.b.levels <= 5 && plinthBand(f.b) && drainpipes(f).length > 0 && !f.b.remembrance?.length)!.f;

describe("the state of a house", () => {
  it("is 0 for every monument, church, public and listed house and by every place of remembrance, and none of them has a mark", () => {
    const kept = all.filter(({ b, f }) => keptWalls(b) || f.b.use === "church");
    expect(kept.length).toBeGreaterThan(150);
    expect(kept.filter(({ f }) => townState(f) !== 0).map(({ b }) => b.id)).toEqual([]);
    for (const id of ["r18246399", "w66293636"]) expect(marked(kept.find(({ b }) => b.id === id)!.f).at, id).toEqual([]);
  });

  it("is 0 on a public house as high as a tower, which the frame tells by its height", () => {
    const of = (height: number) => facadeFrame({ ...HOUSE.b, use: "civic", height }, () => null);
    expect([of(200).style.freeTower, of(12).style.freeTower]).toEqual([true, false]);
    expect(townState(of(200))).toBe(0);
    expect(townState(of(12))).toBeGreaterThan(0);
  });

  it("is its district's at its middle, a quarter more or less by its look", () => {
    const c = centroid(HOUSE.b.ring);
    const state = wallStateAt(c.x, c.z);
    const of = (look: number) => townState(withB(HOUSE, { look }));
    expect([of(0), of(255 << 9), of(0x1ff), of(256 << 9)]).toEqual([expect.closeTo(state - 0.25, 9), expect.closeTo(state + 0.25, 9), of(0), of(0)]);
    // Off the map there is no district, whatever its look.
    expect(townState(withB(HOUSE, { ring: HOUSE.b.ring.map((p) => ({ x: p.x + 90000, z: p.z })), look: 255 << 9 }))).toBe(0);
    // No less than 0 and no more than 2 anywhere, and most houses have some.
    const states = all.map(({ f }) => townState(f));
    expect(Math.min(...states)).toBe(0);
    expect(Math.max(...states)).toBe(2);
    expect(states.filter((s) => s > 0).length).toBeGreaterThan(all.length / 2);
    // The two ends of the range alone are cut: the houses of Nabrzeże go to 2 and none of the kept ones to a quarter.
    expect(states.filter((s) => s > 0 && s < 0.25)).toEqual([]);
  });

  it("is 0 for a church, a house on posts, a canopy and a tower, and for a kept one", () => {
    for (const b of [{ use: "church" }, { lifted: true }, { canopy: {} }, { mapped: { kept: true } }]) expect(townState(withB(HOUSE, b as never)), JSON.stringify(b)).toBe(0);
    for (const s of [{ tower: true }, { freeTower: true }]) expect(townState(withStyle(HOUSE, s as never)), JSON.stringify(s)).toBe(0);
    expect(townState(withB(HOUSE, { mapped: {} }))).toBeGreaterThan(0);
  });

  it("is 0 within three metres of a place of remembrance, on each side of it", () => {
    const xs = HOUSE.b.ring.map((p) => p.x), zs = HOUSE.b.ring.map((p) => p.z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const by = (off: number, side: number) => {
      const place = [{ x0: x1 + off, x1: x1 + off + 1, z0, z1 }, { x0: x0 - off - 1, x1: x0 - off, z0, z1 }, { x0, x1, z0: z1 + off, z1: z1 + off + 1 }, { x0, x1, z0: z0 - off - 1, z1: z0 - off }][side]!;
      return townState(withB(HOUSE, { remembrance: [place] as never }));
    };
    for (const side of [0, 1, 2, 3]) expect([by(2.95, side), by(3.05, side) > 0], String(side)).toEqual([0, true]);
  });
});

describe("the marks on the walls", () => {
  it("say how long the wall is and at which end its pipe runs, on its paint alone", () => {
    const { sink, at, codes } = marked(HOUSE);
    expect(at.length).toBeGreaterThan(20);
    const pipes = drainpipes(HOUSE);
    for (const w of HOUSE.walls.filter((v) => v.bay > 0 && !v.blind)) {
      const pipe = pipes.find((p) => p.wall === w);
      const code = 1 + 3 * Math.round(w.length / w.bay) + (!pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2);
      expect(codes, `${w.length}`).toContain(code);
    }
    // Each of them on an upright face, with the one alpha of the house.
    expect(new Set(at.map((i) => sink.colors[4 * i + 3]!)).size).toBe(1);
    for (const i of at) expect(Math.abs(sink.normals[3 * i + 1]!)).toBeLessThan(0.5);
    const floors = Math.floor((HOUSE.eave - HOUSE.b.base - HOUSE.ground) / HOUSE.storey + 0.05);
    expect(sink.colors[4 * at[0]! + 3]!).toBeCloseTo(townAlpha(townState(HOUSE), "plaster", floors), 7);
    // Without pipes, as from afar and on a phone, none.
    expect(marked(HOUSE, []).codes.every((c) => c % 3 === 1)).toBe(true);
    expect(codes.some((c) => c % 3 !== 1)).toBe(true);
  });

  it("say the end of a pipe on a wall without windows too", () => {
    const long = HOUSE.walls.reduce((p, w) => (w.length > p.length ? w : p));
    const w = { ...long, bay: 0 };
    const f = { ...HOUSE, walls: HOUSE.walls.map((v) => (v === long ? w : v)) };
    expect(marked(f, [{ wall: w, u: 0.25 }]).codes).toContain(2);
    expect(marked(f, [{ wall: w, u: w.length - 0.25 }]).codes).toContain(3);
  });

  it("go by the walls the map gives a house: its bare brick is left alone", () => {
    const brick = all.filter(({ b }) => b.material !== undefined);
    expect(brick.length).toBeGreaterThan(3);
    for (const { b, f } of brick) expect(f.b.mapped?.material, b.id).toBe(b.material);
  });

  it("are on the top of the plinth from state 1 on", () => {
    // Its look turns the state of the house round 1: here to just under it and just over.
    const c = centroid(HOUSE.b.ring);
    const turn = (state: number) => Math.round((((state - wallStateAt(c.x, c.z)) / 0.25 + 1) / 2) * 255);
    const plinth = (f: FacadeFrame) => { const { sink, at } = marked(f); return at.filter((i) => sink.positions[3 * i + 1]! <= f.b.base + PLINTH_BAND.above + 0.001 && Math.abs(sink.uvs2[2 * i]!) < 0.001).length; };
    expect(turn(1.06)).toBeGreaterThan(0);
    expect(plinth(withB(HOUSE, { look: turn(1.06) << 9 }))).toBeGreaterThan(0);
    const calm = all.find(({ f }) => townState(f) > 0.7 && townState(f) < 0.99 && f.style.wallDetail === "plaster" && plinthBand(f.b) && f.b.levels <= 5 && marked(f).at.length > 0)!.f;
    expect(plinth(calm)).toBe(0);
  });

  it("are on plaster up to six storeys and on the slabs of a block or a garage, and on nothing else", () => {
    const some = (f: FacadeFrame) => marked(f).at.length > 0;
    expect([some(withB(HOUSE, { levels: 6 })), some(withB(HOUSE, { levels: 7 }))]).toEqual([true, false]);
    for (const wallDetail of ["brick", "stone", "metal"]) expect(some(withStyle(HOUSE, { wallDetail } as never)), wallDetail).toBe(false);
    const block = all.find(({ f }) => f.style.wallDetail === "concrete" && f.style.window === WINDOW_STYLE.block && townState(f) > 0)!.f;
    const alpha = (f: FacadeFrame) => { const { sink, at } = marked(f); return at.length > 0 ? sink.colors[4 * at[0]! + 3]! : 1; };
    const slab = (a: number) => Math.floor(Math.round((TOWN_CODE.from - a) * TOWN_CODE.steps) / TOWN_CODE.states) % 2;
    expect([slab(alpha(block)), slab(alpha(HOUSE))]).toEqual([1, 0]);
    expect(some(withStyle(block, { window: 1 }))).toBe(false);
    expect(some(withB(withStyle(block, { window: 1 }), { use: "garage" }))).toBe(true);
  });
});

describe("a wall's code in the alpha", () => {
  it("keeps the state in eighths, the kind of wall and the storeys, clear of a plain wall's 1 and of a figure's 0.97", () => {
    const read = (a: number) => { const told = Math.floor((TOWN_CODE.from - Math.fround(a)) * TOWN_CODE.steps + 0.5); return [(told % 32) / 8, Math.floor(told / 32) % 2, Math.floor(told / 64)]; };
    for (const s of [0, 0.5, 1, 1.625, 2]) for (const of of ["plaster", "concrete"] as const) for (const floors of [0, 3, 15]) {
      const a = townAlpha(s, of, floors);
      expect(read(a)).toEqual([s, of === "concrete" ? 1 : 0, floors]);
      expect(worn(a)).toBe(true);
    }
    expect(read(townAlpha(9, "plaster", 40))).toEqual([2, 0, 15]);
    expect(read(townAlpha(-1, "plaster", -3))).toEqual([0, 0, 0]);
    expect([1, 0.985, 0.97].map(worn)).toEqual([false, false, false]);
  });
});
