// @ts-expect-error The engine is typed for the browser; the test reads the packed files off disk.
import { readFileSync } from "node:fs";
import { MAP_CHUNKS, rawHeight } from "@seki/sim";
import { type LublinBuildingData, buildingView, keptWalls, wallStateAt } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { TOWN_CODE, townAlpha } from "../src/npr/town-mark";
import { WORN_MARK, WORN_TOP } from "../src/npr/worn-mark";
import { type FacadeFrame, PLINTH_BAND, type Wall, facadeFrame, plinthBand } from "../src/renderer/mapcity/facade-frame";
import { planNearBuilding } from "../src/renderer/mapcity/facade-plan";
import { WINDOW_STYLE } from "../src/renderer/mapcity/facade-style";
import { mapBuilding } from "../src/renderer/mapcity/map-building";
import { centroid } from "../src/renderer/mapcity/polygon";
import { townState, townWalls } from "../src/renderer/mapcity/town-walls";
import { drainpipes } from "../src/renderer/mapcity/wall-clutter";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";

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
  });

  it("is 0 on every wall of the houses of the register of monuments, and the other houses keep theirs (G-2253)", () => {
    const register = JSON.parse(readFileSync(new URL("../../../data/nid/register.json", import.meta.url), "utf8")) as Record<"houses" | "doubtful", { id: string; entry?: string; address: string }[]>;
    const by = new Map(all.map((h) => [h.b.id, h]));
    expect(register.houses.length).toBeGreaterThan(100);
    for (const { id, entry, address } of register.houses) {
      const f = by.get(id)?.f;
      expect(f && [townState(f), marked(f).at.length], `${entry} ${address} ${id}`).toEqual([0, 0]);
    }
    // Not theirs: the confectioners' tenement (Rynek 20) and the House of Words, of no entry; and
    // the neighbours of the Lubomelskis' tenement and of Lubartowska 27 in no list wear as their district does.
    for (const id of ["w66286367", "w66335142"]) {
      expect(register.doubtful.map((d) => d.id), id).toContain(id);
      expect(townState(by.get(id)!.f), id).toBeGreaterThan(0);
    }
    const ids = new Set(register.houses.map((h) => h.id));
    const plain = all.filter(({ b, f }) => !ids.has(b.id) && !keptWalls(b) && !f.b.remembrance?.length && !f.style.tower && !f.style.freeTower && !f.b.lifted);
    const middle = (f: FacadeFrame) => { const c = centroid(f.b.ring); return wallStateAt(c.x, c.z); };
    expect(plain.length).toBeGreaterThan(700);
    expect(plain.filter(({ f }) => Math.abs(townState(f) - middle(f)) > 0.2501).map(({ b }) => b.id)).toEqual([]);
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
    // At its middle and not at a corner of it: the house by a border whose first corner has the most of another state.
    const corner = (f: FacadeFrame) => { const m = centroid(f.b.ring); const p = f.b.ring[0]!; return Math.abs(wallStateAt(m.x, m.z) - wallStateAt(p.x, p.z)); };
    const across = all.filter(({ f }) => townState(f) > 0).reduce((p, h) => (corner(h.f) > corner(p.f) ? h : p)).f;
    const m = centroid(across.b.ring);
    expect(corner(across)).toBeGreaterThan(0.2);
    expect(townState(withB(across, { look: 0 }))).toBeCloseTo(wallStateAt(m.x, m.z) - 0.25, 9);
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
  const LONG = HOUSE.walls.reduce((p, w) => (w.length > p.length ? w : p));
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

  it("say how many storeys it has, one a twentieth short of whole among them", () => {
    const floors = (whole: number) => {
      const f = { ...HOUSE, eave: HOUSE.b.base + HOUSE.ground + whole * HOUSE.storey };
      const sink = new MeshSink();
      sink.quad([[0, 5], [1, 5], [1, 6], [0, 6]].map(([u, y]) => ({ x: LONG.a.x + ((LONG.b.x - LONG.a.x) * (1 + u!)) / LONG.length, y: y!, z: LONG.a.z + ((LONG.b.z - LONG.a.z) * (1 + u!)) / LONG.length })) as never, { x: LONG.nx, y: 0, z: LONG.nz }, hexColor(f.style.plaster));
      townWalls(sink, 0, 4, f);
      return [0, 1, 2, 3, 4].find((n) => Math.abs(sink.colors[3]! - townAlpha(townState(f), "plaster", n)) < 1e-9);
    };
    expect([2, 2.94, 2.96, 3, 3.04].map(floors)).toEqual([2, 2, 3, 3, 3]);
  });

  it("say the end of a pipe on a wall without windows too", () => {
    const w = { ...LONG, bay: 0 };
    const f = { ...HOUSE, walls: HOUSE.walls.map((v) => (v === LONG ? w : v)) };
    expect(marked(f, [{ wall: w, u: 0.25 }]).codes).toContain(2);
    expect(marked(f, [{ wall: w, u: w.length - 0.25 }]).codes).toContain(3);
  });

  /** One face of the house's own paint before a wall of it, `out` metres off its plane, from `u0` to `u1` along it, facing `turn` degrees off it: the mark on each of its corners. */
  const faceOn = (f: FacadeFrame, w: Wall, o: { out?: number; u0?: number; u1?: number; turn?: number; pipes?: Parameters<typeof townWalls>[4] } = {}): number[] => {
    const sink = new MeshSink();
    const at = (u: number, y: number) => ({ x: w.a.x + ((w.b.x - w.a.x) * u) / w.length + w.nx * (o.out ?? 0), y, z: w.a.z + ((w.b.z - w.a.z) * u) / w.length + w.nz * (o.out ?? 0) });
    const [u0, u1] = [o.u0 ?? 0, o.u1 ?? w.length];
    const [cos, sin] = [Math.cos(((o.turn ?? 0) * Math.PI) / 180), Math.sin(((o.turn ?? 0) * Math.PI) / 180)];
    sink.quad([at(u0, 5), at(u1, 5), at(u1, 9), at(u0, 9)], { x: w.nx * cos - w.nz * sin, y: 0, z: w.nx * sin + w.nz * cos }, hexColor(f.style.plaster));
    townWalls(sink, 0, 4, f, o.pipes ?? []);
    return [0, 1, 2, 3].map((i) => sink.uvs2[2 * i + 1]! / WORN_MARK);
  };
  /** The house with its longest wall so many bays long. */
  const baysLong = (bays: number) => { const w = { ...LONG, bay: LONG.length / bays }; return { w, f: { ...HOUSE, walls: HOUSE.walls.map((v) => (v === LONG ? w : v)) } }; };

  it("tell the length of a wall of up to twenty bays, and of a longer one only that it is worn: past that begin the panes", () => {
    const mark = (bays: number) => { const { w, f } = baysLong(bays); return faceOn(f, w, { pipes: [{ wall: w, u: w.length }] }); };
    expect([mark(2), mark(19), mark(20)]).toEqual([9, 60, 63].map((m) => [m, m, m, m]));
    expect([mark(21), mark(60)]).toEqual([[1, 1, 1, 1], [1, 1, 1, 1]]);
    expect(WORN_MARK * (mark(20)[0]! + 1)).toBe(WORN_TOP);
  });

  it("are on a face within three centimetres of a wall's plane, whichever side of it, and between its ends", () => {
    const { w, f } = baysLong(5);
    expect([0.028, -0.028].map((out) => faceOn(f, w, { out })[0])).toEqual([16, 16]);
    expect([0.032, -0.032, 0.5].map((out) => faceOn(f, w, { out })[0])).toEqual([0, 0, 0]);
    // By its middle: it may reach past an end.
    const L = w.length;
    expect([[-1, 1.1], [L - 1.1, L + 1]].map(([u0, u1]) => faceOn(f, w, { u0: u0!, u1: u1! }))).toEqual([[16, 16, 16, 16], [16, 16, 16, 16]]);
    expect([[-1.1, 1], [L - 1, L + 1.1]].map(([u0, u1]) => faceOn(f, w, { u0: u0!, u1: u1! }))).toEqual([[0, 0, 0, 0], [0, 0, 0, 0]]);
  });

  it("are on a face that looks the wall's way, to two degrees, and not on its back or across it", () => {
    const { w, f } = baysLong(5);
    expect([2, -2].map((turn) => faceOn(f, w, { turn })[0])).toEqual([16, 16]);
    expect([3, -3, 90, 180].map((turn) => faceOn(f, w, { turn })[0])).toEqual([0, 0, 0, 0]);
  });

  it("are one on a face whose corner lies on the next wall too, nearly in line with it", () => {
    const { w, f } = baysLong(5);
    const next = { ...w, a: { x: w.a.x - (w.b.x - w.a.x), z: w.a.z - (w.b.z - w.a.z) }, b: w.a, bay: w.length / 3 };
    const both = { ...f, walls: [next, ...f.walls] };
    expect([faceOn(both, w), faceOn(both, next)]).toEqual([[16, 16, 16, 16], [10, 10, 10, 10]]);
  });

  it("leave the houses before and after it in the sink alone", () => {
    const sink = new MeshSink();
    const ranges = [0, 1, 2].map(() => { const from = sink.vertexCount; planNearBuilding(sink, HOUSE, false); return [from, sink.vertexCount] as const; });
    townWalls(sink, ...ranges[1]!, HOUSE);
    const on = ([from, to]: readonly [number, number]) => Array.from({ length: to - from }, (_, i) => sink.colors[4 * (from + i) + 3]!).filter(worn).length;
    expect(ranges.map(on)).toEqual([0, marked(HOUSE, []).at.length, 0]);
  });

  it("go by the walls the map gives a house: its bare brick is left alone", () => {
    const brick = all.filter(({ b }) => b.material !== undefined);
    expect(brick.length).toBeGreaterThan(3);
    for (const { b, f } of brick) expect(f.b.mapped?.material, b.id).toBe(b.material);
  });

  it("are looked for on the plaster of the colour the map gives a house", () => {
    const coloured = all.filter(({ b, f }) => b.colour !== undefined && b.material === undefined && f.style.wallDetail === "plaster");
    expect(coloured.length).toBeGreaterThan(3);
    for (const { b, f } of coloured) expect(f.b.mapped?.wallColour, b.id).toBe(b.colour);
    const of = (wallColour: string) => hexColor(facadeFrame({ ...HOUSE.b, mapped: { wallColour } }, () => null).style.plaster);
    const [red, green] = [of("#c04030"), of("#40a050")];
    expect(red[0]).toBeGreaterThan(red[1]! * 1.1);
    expect(green[1]).toBeGreaterThan(green[0]);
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

  it("are on a face of the plinth's paint only if all of it is under the plinth's edge", () => {
    const f = withB(HOUSE, { look: 255 << 9 });
    const mark = (top: number) => {
      const sink = new MeshSink();
      sink.quad([[0, -1], [3, -1], [3, top], [0, top]].map(([x, y]) => ({ x: x!, y: f.b.base + y!, z: 0 })) as never, { x: 0, y: 0, z: 1 }, hexColor(f.style.plinth));
      townWalls(sink, 0, 4, f);
      return [0, 1, 2, 3].map((i) => [sink.uvs2[2 * i + 1]! / WORN_MARK, worn(sink.colors[4 * i + 3]!)]);
    };
    expect(mark(PLINTH_BAND.above)).toEqual([[1, true], [1, true], [1, true], [1, true]]);
    for (const top of [PLINTH_BAND.above + 0.02, 3]) expect(mark(top), String(top)).toEqual([[0, false], [0, false], [0, false], [0, false]]);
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
