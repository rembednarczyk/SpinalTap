import { doorLayout } from "@seki/core";
import { MAP_CHUNKS, WORLD_STREET_PROPS } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { type FacadeFrame, type Wall, frameWallMeta } from "../src/renderer/mapcity/facade-frame";
import { FRONT, designOf, facadeDesigns, isFront, lookOfId } from "../src/renderer/mapcity/facade2077/assigned";
import { REACH } from "../src/renderer/mapcity/facade2077/parts";
import { CLEAR, NO_FRONT, type Overhead, Taken, UNDER_CABLES } from "../src/renderer/mapcity/facade2077/taken";
import { upperGlass, wallGrid } from "../src/renderer/mapcity/facade2077/window-grid";
import { shaderGlass } from "./facade-glass-mask";
import { type FrontCase, buildingsOfCity, clinicCell } from "./facade2077-fixture";

/**
 * What the fronts of 2077 stand on (ADR-0143, P3a): the table of the fourteen tenements round the clinic, the grid of the
 * windows the shader paints and what the walls hold before.
 */

const fronts = (c: FrontCase): Wall[] => c.f.walls.filter((w) => isFront(c.f, w));

const along = (w: Wall, p: { x: number; z: number }) => ({
  u: ((p.x - w.a.x) * (w.b.x - w.a.x) + (p.z - w.a.z) * (w.b.z - w.a.z)) / w.length,
  out: (p.x - w.a.x) * w.nx + (p.z - w.a.z) * w.nz,
});

/** The street's doors round the clinic. */
const streetDoors = () =>
  MAP_CHUNKS.filter(({ bounds: b }) => b.minX < 384 && b.maxX > 256 && b.minZ < -50 && b.maxZ > -128)
    .flatMap((c) => WORLD_STREET_PROPS[c.id] ?? [])
    .filter((p) => p.prop === "door");

describe("the table of the fronts of 2077 (ADR-0143, P3a)", () => {
  it("finds its fourteen tenements by their look, the hash of their id, which no other building of the city has", () => {
    const { frames } = clinicCell();
    expect(facadeDesigns()).toHaveLength(14);
    expect(frames.filter((f) => designOf(f))).toHaveLength(14);
    const looks = new Map<number, string[]>();
    for (const b of buildingsOfCity()) looks.set(b.look, [...(looks.get(b.look) ?? []), b.id]);
    for (const d of facadeDesigns()) expect(looks.get(lookOfId(d.id)), d.id).toEqual([d.id]);
  });

  it("puts no family next to itself, and no three families twice over along a side of the street", () => {
    const { fronts: cases } = clinicCell();
    const middle = (f: FacadeFrame) => f.b.ring.reduce((s, p) => s + p.x, 0) / f.b.ring.length;
    const side = (north: boolean) => cases.filter((c) => fronts(c)[0]!.nz < 0 === north).sort((a, b) => middle(a.f) - middle(b.f));
    for (const row of [side(true), side(false)]) {
      const families = row.map((c) => c.d.family);
      for (let i = 1; i < row.length; i++) expect(families[i], row[i]!.d.id).not.toBe(families[i - 1]);
      for (let i = 0; i + 5 < row.length; i++) expect(families.slice(i, i + 3)).not.toEqual(families.slice(i + 3, i + 6));
    }
    for (const c of cases) for (const o of cases) if (o !== c && o.d.family === c.d.family) expect(`${o.d.family} ${o.d.layout}`, `${c.d.id} ${o.d.id}`).not.toBe(`${c.d.family} ${c.d.layout}`);
  });

  it("names the doors where the street's furniture has them", () => {
    const doors = streetDoors();
    for (const c of clinicCell().fronts) {
      const own = fronts(c).map((w) => doors.flatMap((p) => {
        const at = along(w, p);
        return Math.abs(at.out) < 0.2 && at.u > 0 && at.u < w.length ? [{ u: at.u, foot: p.y - c.f.b.base, ...doorLayout(p.variant) }] : [];
      }));
      const named = c.d.doors.length;
      expect(own.flat(), c.d.id).toHaveLength(named);
      for (const d of c.d.doors) {
        const real = own[d.front]!.find((p) => Math.abs(p.u - d.u) < 0.03);
        expect(real, `${c.d.id} ${d.u}`).toBeDefined();
        expect(Math.abs(real!.width - d.width)).toBeLessThan(0.01);
        expect(Math.abs(real!.height - d.height)).toBeLessThan(0.01);
        expect(Math.abs(real!.foot - d.foot)).toBeLessThan(0.02);
      }
    }
  });

  it("takes a wall for a front within its reach of the street's middle, and turned to it", () => {
    const c = clinicCell().fronts.find((x) => x.d.id === "w67499277")!;
    const w = fronts(c)[0]!;
    // The street's middle runs from (303.5, -83.8) to (329, -85.8): a wall d metres north of it, facing it.
    const at = (d: number, turn = 0): Wall => {
      const [tx, tz] = [25.5 / Math.hypot(25.5, 2), -2 / Math.hypot(25.5, 2)];
      const mid = { x: 316.25 - tz * d, z: -84.8 + tx * d };
      const [nx, nz] = [tz * Math.cos(turn) - tx * Math.sin(turn) * 1, -tx * Math.cos(turn) - tz * Math.sin(turn)];
      return { ...w, a: { x: mid.x + nz * 3, z: mid.z - nx * 3 }, b: { x: mid.x - nz * 3, z: mid.z + nx * 3 }, length: 6, nx, nz };
    };
    expect(isFront(c.f, at(FRONT.reach - 0.1))).toBe(true);
    expect(isFront(c.f, at(FRONT.reach + 0.1))).toBe(false);
    const edge = Math.acos(FRONT.facing);
    expect(isFront(c.f, at(10, edge - 0.03))).toBe(true);
    expect(isFront(c.f, at(10, edge + 0.03))).toBe(false);
    expect(isFront(c.f, { ...at(10), blind: true })).toBe(false);
  });
});


/** The panes of the storeys the shader paints, sampled off their edges `by` metres (inside with a minus). */
const edges = (g: { u0: number; u1: number; y0: number; y1: number }, by: number) => {
  const [u, y] = [(g.u0 + g.u1) / 2, (g.y0 + g.y1) / 2];
  return [{ x: g.u0 - by, y }, { x: g.u1 + by, y }, { x: u, y: g.y0 - by }, { x: u, y: g.y1 + by }];
};

describe("the windows' grid (ADR-0143, P3a)", () => {
  it("has every pane the shader paints over the ground floor, to 4 mm, and none past a wall's end", () => {
    let panes = 0;
    for (const c of clinicCell().fronts) for (const w of fronts(c)) {
      const { f } = c;
      const grid = wallGrid(f, w)!;
      const glass = upperGlass(f, w);
      const meta = frameWallMeta(f, w) as [number, number];
      expect(glass).toHaveLength(grid.rows * Math.round(w.length / w.bay));
      expect(grid.rows * grid.storey + grid.ground).toBeLessThanOrEqual(f.eave - f.b.base + 1e-6);
      for (const g of glass) {
        panes++;
        expect(g.u1).toBeLessThan(w.length);
        for (const p of edges(g, -0.004)) expect(shaderGlass(p, meta)).toBe("pane");
        for (const p of edges(g, 0.004)) expect(shaderGlass(p, meta)).toBeNull();
      }
    }
    expect(panes).toBeGreaterThan(130);
  });
});

describe("what a wall holds (ADR-0143, P3a)", () => {
  const held = (what: string) => new Taken([{ what, u0: 2, u1: 3, y0: 4, y1: 5, from: 0, to: 0.5 }]);

  it("keeps a hand's breadth round it, whichever side it is asked from", () => {
    const t = held("board");
    for (const [near, far] of [[CLEAR - 0.01, CLEAR + 0.01]] as const) {
      expect(t.free(1, 2 - near, 4, 5, 0.1)).toBe(false);
      expect(t.free(1, 2 - far, 4, 5, 0.1)).toBe(true);
      expect(t.free(3 + near, 4, 4, 5, 0.1)).toBe(false);
      expect(t.free(3 + far, 4, 4, 5, 0.1)).toBe(true);
      expect(t.free(2, 3, 5 + near, 6, 0.1)).toBe(false);
      expect(t.free(2, 3, 5 + far, 6, 0.1)).toBe(true);
    }
    // What starts past it out from the wall is before it, not in it.
    expect(t.free(2, 3, 4, 5, 0.9, 0.51)).toBe(true);
    expect(t.free(2, 3, 4, 5, 0.9, 0.49)).toBe(false);
  });

  it("lets a flat piece lie under a cable's hook, and nothing deeper", () => {
    for (const what of ["cable", "billboard"]) {
      expect(held(what).free(2, 3, 4, 5, UNDER_CABLES - 0.01)).toBe(true);
      expect(held(what).free(2, 3, 4, 5, UNDER_CABLES + 0.01)).toBe(false);
    }
    expect(held("neon").free(2, 3, 4, 5, 0.1)).toBe(false);
    expect(UNDER_CABLES).toBeLessThanOrEqual(0.3);
  });

  it("reads a cable along the wall as far out as anything here reaches, a hand round its thread", () => {
    const c = clinicCell().fronts.find((x) => x.d.id === "w67499274")!;
    const w = fronts(c)[0]!;
    const at = (u: number, out: number) => ({ x: w.a.x + ((w.b.x - w.a.x) * u) / w.length + w.nx * out, y: c.f.b.base + 8, z: w.a.z + ((w.b.z - w.a.z) * u) / w.length + w.nz * out });
    const cable = (out: number): Overhead => ({ threads: [{ what: "cable", a: at(1, out), b: at(4, out), sag: 0 }], bridges: [] });
    const on = (out: number) => Taken.on(c.f, w, c.d, 0, cable(out)).all.filter((h) => h.what === "cable");
    expect(on(1.05).length).toBeGreaterThan(20);
    expect(on(1.15)).toEqual([]);
    const [low, high] = [Math.min(...on(1).map((h) => h.y0)), Math.max(...on(1).map((h) => h.y1))];
    expect(8 - low).toBeGreaterThanOrEqual(0.1);
    expect(8 - low).toBeLessThanOrEqual(0.2);
    expect(high - 8).toBeCloseTo(8 - low, 9);
    // The farthest piece built here (`REACH.high`) and its clearance are within it.
    expect(REACH.high + CLEAR).toBeLessThanOrEqual(1.05);
  });

  it("gives the stretches between, those long enough", () => {
    const t = held("board");
    expect(t.stretches(0, 6, 4, 5, 0.1, 0.5)).toEqual([[0, 2 - CLEAR], [3 + CLEAR, 6]]);
    expect(t.stretches(1.5, 6, 4, 5, 0.1, 0.5)).toEqual([[3 + CLEAR, 6]]);
    expect(t.stretches(0, 6, 5.2, 6, 0.1, 0.5)).toEqual([[0, 6]]);
  });

  it("knows the game's neons, doorways, plates and the cables' ends on the clinic's side of the street", () => {
    const on = (id: string) => {
      const c = clinicCell().fronts.find((x) => x.d.id === id)!;
      return Taken.on(c.f, fronts(c)[0]!, c.d, 0, clinicCell().over).all;
    };
    const kinds = (id: string) => new Set(on(id).map((h) => h.what));
    expect(kinds("w67499277")).toEqual(new Set(["doorway", "neon", "banner", "cable", "clear", "pipe"]));
    // KLINIKA over the clinic's door (ADR-0038), 2.75..3.65 m up.
    const klinika = on("w67499277").find((h) => h.what === "neon")!;
    expect([klinika.y0, klinika.y1].map((y) => +y.toFixed(2))).toEqual([2.75, 3.65]);
    // The hologram of the patroness (P4): the third bay on the second and third storeys, bare but for the windows' frames.
    const clear = on("w67499277").find((h) => h.what === "clear")!;
    const grid = wallGrid(clinicCell().fronts.find((x) => x.d.id === "w67499277")!.f, fronts(clinicCell().fronts.find((x) => x.d.id === "w67499277")!)[0]!)!;
    expect([clear.u0, clear.u1].map((u) => +(u / grid.bay).toFixed(3))).toEqual([2, 3]);
    expect([clear.y0, clear.y1].map((y) => +((y - grid.ground) / grid.storey).toFixed(3))).toEqual([1.1, 2.8]);
    const [u, y] = [(clear.u0 + clear.u1) / 2, (clear.y0 + clear.y1) / 2];
    expect(new Taken([clear]).free(u - 0.5, u + 0.5, y - 0.5, y + 0.5, 0.14)).toBe(true);
    expect(new Taken([clear]).free(u - 0.5, u + 0.5, y - 0.5, y + 0.5, 0.24)).toBe(false);
    expect(kinds("w67499283").has("fixture")).toBe(true);
    expect(kinds("w67499295").has("gate")).toBe(true);
    // The banner by w67499295's end stands a metre off the wall: a bay as deep would cut it, a frame does not.
    const banner = on("w67499295").find((h) => h.what === "banner")!;
    const flat = new Taken([banner]);
    expect(flat.free(banner.u0 - 1, banner.u1 + 1, banner.y0, banner.y1, 0.88)).toBe(false);
    expect(flat.free(banner.u0 - 1, banner.u1 + 1, banner.y0, banner.y1, 0.3)).toBe(true);
    // A table's furniture is on its own front alone.
    const c = clinicCell().fronts.find((x) => x.d.id === "w67498760")!;
    expect(fronts(c).map((w, i) => Taken.on(c.f, w, c.d, i, clinicCell().over).all.filter((h) => h.what === "door").length)).toEqual([0, 2]);
    const one = clinicCell().fronts.find((x) => x.d.id === "w67499280")!;
    const doors = (front: number) => Taken.on(one.f, fronts(one)[0]!, one.d, front, clinicCell().over).all.filter((h) => h.what === "door").length;
    expect([doors(0), doors(NO_FRONT)]).toEqual([1, 0]);
  });
});
