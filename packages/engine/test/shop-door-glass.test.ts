import { describe, expect, it } from "vitest";
import { DOOR_PANES, DOOR_PANES_GLSL, SHOP_PANES } from "../src/npr/door-panes";
import { DUSK, DUSK_GLSL, DUSK_WALL_GLSL } from "../src/npr/dusk-look";
import { NEON } from "../src/npr/neon-look";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WORN } from "../src/npr/wall-wear";
import { planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { doorGlass, plainDoorGlass } from "../src/renderer/mapcity/facade2077/door-glass";
import { type Block, Front } from "../src/renderer/mapcity/facade2077/front";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { Taken } from "../src/renderer/mapcity/facade2077/taken";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { functionText, glslProgram } from "./glsl-functions";

/** The glass of the shops' doors on the model street (ADR-0143): the room behind it, and on a phone the whole door drawn on one pane, run on the CPU (`glsl-functions.ts`). */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const parts = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const glsl = glslProgram(helpers + DUSK_GLSL + parts + DUSK_WALL_GLSL + ROOMS_GLSL + DOOR_PANES_GLSL, ["FACADE", DUSK, ROOMS, NEON, WORN]);
const HALF = 1.12;
const PX = 0.002;
const { phone: P } = DOOR_PANES;
const STEEL = P.steel;
const near = (a: readonly number[], b: readonly number[]): boolean => a.every((v, i) => Math.abs(v - b[i]!) < 1e-6);

describe("a shop's door on a phone, drawn on one pane", () => {
  const leaf = (x: number, y: number, top: number = P.leaf): number[] => glsl.call("phoneLeaf", [[x, y], HALF, top, PX]).value as number[];
  const glass = (x: number, y: number, top?: number): boolean => leaf(x, y, top)[3]! < 0.01;
  const tone = (x: number, y: number, top?: number): string => {
    const c = leaf(x, y, top);
    return c[3]! < 0.5 ? "glass" : near(c.slice(0, 3), STEEL.plate) ? "plate" : near(c.slice(0, 3), STEEL.field) ? "field" : near(c.slice(0, 3), STEEL.dark) ? "dark" : "between";
  };
  /** Where along a line from a to b what is there changes, to the millimetre. */
  const edges = (at: (t: number) => string, a: number, b: number): (readonly [number, string])[] => {
    const out: (readonly [number, string])[] = [];
    let last = "";
    for (let t = a; t < b; t += 0.001) {
      const now = at(t);
      if (now !== "between" && now !== last) out.push([Math.round(t * 1000) / 1000, (last = now)]);
    }
    return out;
  };
  const same = (got: readonly (readonly [number, string])[], want: readonly (readonly [number, string])[]): void => {
    expect(got.map(([, k]) => k)).toEqual(want.map(([, k]) => k));
    got.forEach(([t], i) => expect(Math.abs(t - want[i]![0]), `${got.join(" ")} at ${i}`).toBeLessThan(0.004));
  };

  it("has two lights on each half, from 1.25 to 1.9 m, and a slit between the halves", () => {
    // Each half: the slit, the plate, then two lights 0.415 m wide in a dark line, 7 cm between them and 14 to the edge.
    same(edges((x) => tone(x, 1.6), 0, HALF), [[0, "dark"], [0.015, "plate"], [0.055, "dark"], [0.08, "glass"], [0.495, "dark"], [0.52, "plate"], [0.54, "dark"], [0.565, "glass"], [0.98, "dark"], [1.005, "plate"]]);
    for (const x of [0.2, 0.3, 0.45, 0.6, 0.9]) expect(glass(-x, 1.6)).toBe(glass(x, 1.6));
    same(edges((y) => tone(0.3, y), 1.18, 2.5), [[1.18, "plate"], [1.225, "dark"], [1.25, "glass"], [1.9, "dark"], [1.925, "plate"], [2.3, "dark"], [2.36, "glass"]]);
  });

  it("has the slit from its foot to the top of the leaf and none in the glass over it", () => {
    for (const y of [0.05, 0.5, 1, 1.24, 1.5, 1.95, 2.29]) for (const x of [0, 0.012]) expect(tone(x, y), `${y}`).toBe("dark");
    for (const y of [0.5, 1, 1.5, 1.95, 2.29]) expect(tone(0.02, y), `${y}`).toBe("plate");
    expect(tone(0, 2.4)).toBe("glass");
  });

  it("has a plinth and two fields on each half under the lights, each in a dark line", () => {
    same(edges((y) => tone(0.5, y), 0, 1.22), [[0, "dark"], [0.28, "plate"], [0.35, "dark"], [0.375, "field"], [0.705, "dark"], [0.73, "plate"], [0.8, "dark"], [0.825, "field"], [1.155, "dark"], [1.18, "plate"]]);
    same(edges((x) => tone(x, 0.5), 0.02, HALF), [[0.02, "plate"], [0.07, "dark"], [0.095, "field"], [1.025, "dark"], [1.05, "plate"]]);
  });

  it("ends lower where the lintel is low: its frame and the glass over it with it, the lights as they were", () => {
    same(edges((y) => tone(0.3, y, P.low.leaf), 1.3, 2.5), [[1.3, "glass"], [1.9, "dark"], [1.925, "plate"], [2, "dark"], [2.06, "glass"]]);
  });

  it("is steel between L 0.18 and 0.25, darker in its lines", () => {
    const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    for (const c of [STEEL.plate, STEEL.field]) expect(Math.abs(luma(c) - 0.215)).toBeLessThan(0.035);
    expect(luma(STEEL.dark)).toBeLessThan(0.12);
    expect(luma(STEEL.dark)).toBeGreaterThan(0.06);
  });
});

describe("what a shop's door shows", () => {
  const META = [...wallMeta(3.2, 3, 9, 0.41)];
  const N = [0, 0, 1];
  /** The pane of the kind at x metres from the door's middle and y over its foot; `side`: how far aside the eye is a metre away. */
  const seen = (kind: number, x: number, y: number, night = 1, more: { side?: number; behind?: number; dist?: number; foot?: number; front?: number } = {}): { color: number[]; glow: number } => {
    const { side = 0, dist = 6, foot = 0, front = 1 } = more;
    const behind = more.behind ?? (kind >= SHOP_PANES.phone ? HALF : -0.105);
    const l = Math.hypot(side, 1);
    const r = glsl.call("doorGlass", [x + kind * DOOR_PANES.shop.off, y + foot, META, [0, behind, front + foot, DOOR_PANES.mark], [front * 6 + 3 + x, y, 0], N, [-side / l, 0, 1 / l], [1, 0, 0], dist, night, 0], { vWorldPos: [0, 0, 0], fogColor: [0.1, 0.09, 0.15], duskNow: [night, 0, 0, 0] });
    return { color: (r.value as number[]).slice(0, 3), glow: r.out["glow"] as number };
  };
  const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  const grid = (kind: number, y0: number, y1: number, night = 1, more = {}): number[][] => Array.from({ length: 60 }, (_, i) => seen(kind, -1 + (i % 12) * 0.17, y0 + ((y1 - y0) * Math.floor(i / 12)) / 5, night, more).color);
  const mean = (l: readonly number[][]): number => l.reduce((s, c) => s + luma(c), 0) / l.length;
  const apart = (a: readonly number[][], b: readonly number[][]): number => a.reduce((s, c, i) => s + Math.abs(luma(c) - luma(b[i]!)), 0) / a.length;

  it("is smoked by night: a room's light, three quarters of it, and by day the room as it is", () => {
    const [door, clinic] = [grid(SHOP_PANES.pane, 0.6, 1.0), grid(0, 0.6, 1.0, 1, { behind: -0.105 })];
    expect(mean(door) / mean(clinic)).toBeGreaterThan(0.6);
    expect(mean(door) / mean(clinic)).toBeLessThan(0.77);
    // By day beside the arms that hang behind the clinic's.
    const day = (kind: number): number[][] => [0.6, 0.7, 0.8, 0.9, 1].flatMap((x) => [0.6, 0.9, 1.5].map((y) => seen(kind, x, y, 0, { behind: -0.105 }).color));
    expect(apart(day(SHOP_PANES.pane), day(0))).toBeLessThan(1e-6);
  });

  it("has no arm behind it, which hangs in the clinic's", () => {
    const at = [0.35, 1.0] as const;
    expect(luma(seen(0, ...at, 0, { behind: -0.105 }).color)).toBeLessThan(0.95 * luma(seen(SHOP_PANES.pane, ...at, 0).color));
  });

  it("tells a phone's whole door from the plain pane, and is steel there, which does not glow", () => {
    const steel = (kind: number, x: number, y: number): boolean => seen(kind, x, y).glow < 0.01;
    for (const kind of [SHOP_PANES.pane, SHOP_PANES.barred]) expect(steel(kind, 0.3, 0.8)).toBe(false);
    for (const kind of [SHOP_PANES.phone, SHOP_PANES.phoneBarred, SHOP_PANES.phoneLow]) {
      expect(steel(kind, 0.3, 0.8), `${kind}`).toBe(true);
      expect(steel(kind, 0.3, 1.6), `${kind}`).toBe(false);
      expect(steel(kind, 0.3, 2.5), `${kind}`).toBe(false);
    }
    // The low one's glass begins under the others' leaf.
    expect([SHOP_PANES.phone, SHOP_PANES.phoneBarred, SHOP_PANES.phoneLow].map((k) => steel(k, 0.3, 2.15))).toEqual([true, true, false]);
  });

  it("counts its heights from the door's own foot", () => {
    for (const foot of [-0.29, -0.14, 0.2]) for (const y of [0.1, 0.5, 1.6, 2.33]) expect(seen(SHOP_PANES.phone, 0.3, y, 1, { foot }).glow, `${foot} ${y}`).toBeCloseTo(seen(SHOP_PANES.phone, 0.3, y).glow, 6);
  });

  it("has two bars 4 cm wide in the fanlight of a high one, over the leaf alone", () => {
    for (const kind of [SHOP_PANES.barred, SHOP_PANES.phoneBarred]) {
      for (const x of [-0.38, 0.38, 0.365, 0.395]) expect(seen(kind, x, 2.7).glow, `${kind} ${x}`).toBeLessThan(0.01);
      for (const x of [0, 0.34, 0.42]) expect(seen(kind, x, 2.7).glow, `${kind} ${x}`).toBeGreaterThan(0.9);
      expect(seen(kind, 0.38, 1.7).glow).toBeGreaterThan(0.9);
    }
    for (const kind of [SHOP_PANES.pane, SHOP_PANES.phone, SHOP_PANES.phoneLow]) expect(seen(kind, 0.38, 2.7).glow, `${kind}`).toBeGreaterThan(0.9);
  });

  it("evens the room's light in a phone's lights by night, not in the glass over them, and dims those of the low one by a tenth", () => {
    const spread = (l: readonly number[][]): number => Math.max(...l.map(luma)) - Math.min(...l.map(luma));
    const lights = (kind: number, night: number): number[][] => [0.15, 0.25, 0.35, 0.45, 0.6, 0.7, 0.8, 0.9].flatMap((x) => [1.3, 1.45, 1.6, 1.75, 1.85].map((y) => seen(kind, x, y, night).color));
    const [even, room] = [lights(SHOP_PANES.phone, 1), lights(SHOP_PANES.pane, 1)];
    expect(spread(even) / spread(room)).toBeGreaterThan(0.35);
    expect(spread(even) / spread(room)).toBeLessThan(0.6);
    expect(mean(lights(SHOP_PANES.phoneLow, 1)) / mean(even)).toBeCloseTo(0.9, 2);
    // Their brightness as it was looked at: over the smoked room's, and by day dull.
    expect(mean(even)).toBeGreaterThan(0.45);
    expect(mean(even)).toBeLessThan(0.62);
    const day = mean(lights(SHOP_PANES.phone, 0));
    expect(day).toBeGreaterThan(0.2);
    expect(day).toBeLessThan(0.7);
    const over = (kind: number): number[][] => [0.1, 0.4, 0.8].map((x) => seen(kind, x, 2.45, 1, { behind: kind === SHOP_PANES.pane ? -DOOR_PANES.phone.out : HALF }).color);
    expect(apart(over(SHOP_PANES.phone), over(SHOP_PANES.pane))).toBeLessThan(1e-6);
  });

  it("looks into the room from where its pane stands, not from the half width it tells", () => {
    const over = (kind: number, behind: number): number[][] => Array.from({ length: 40 }, (_, i) => seen(kind, -1 + 0.05 * i, 2.45, 1, { side: 1, behind }).color);
    expect(apart(over(SHOP_PANES.phone, HALF), over(SHOP_PANES.pane, -P.out))).toBeLessThan(1e-6);
    expect(apart(over(SHOP_PANES.pane, HALF), over(SHOP_PANES.pane, -P.out))).toBeGreaterThan(0.001);
  });

  it("keeps its room up to where the windows' go flat", () => {
    expect(apart(grid(SHOP_PANES.pane, 0.6, 1.0, 1, { dist: 300 }), grid(SHOP_PANES.pane, 0.6, 1.0, 1))).toBeGreaterThan(0.02);
  });
});

describe("the panes on the doors of the fourteen houses", () => {
  const build = (lite: boolean) =>
    clinicCell().fronts.map((c) => {
      const sink = new MeshSink();
      const built = planFacade2077(sink, c.f, lite, clinicCell().over)!;
      return { id: c.d.id, c, sink, panes: [...built.values()].flat().filter((b) => b.part === "door-glass") };
    });
  const kindsOf = (sink: MeshSink): number[] => {
    const out: number[] = [];
    for (let i = 0; i < sink.vertexCount; i += 1) if (Math.abs(sink.colors[4 * i + 3]! - DOOR_PANES.mark) < 1e-9) out.push(Math.floor(sink.uvs[2 * i]! / DOOR_PANES.shop.off + 0.5));
    return out.filter((_, i) => i % 4 === 0);
  };
  const DOORS = ["w67499276", "w67499278", "w67504364", "w67498760"];
  const high = (b: Block): number => b.y1 - b.y0;

  it("are on the shops' five and on no other house's narrow door", () => {
    for (const lite of [false, true]) {
      const all = build(lite).filter((b) => b.panes.length > 0);
      expect(all.map((b) => b.id), `${lite}`).toEqual(DOORS);
      // A phone's is one pane a door; a computer's the leaf's lights and the fanlight.
      expect(all.map((b) => b.panes.length)).toEqual(lite ? [1, 1, 1, 2] : [2, 2, 2, 4]);
      expect(all.map((b) => kindsOf(b.sink))).toEqual(lite ? [[SHOP_PANES.phoneLow], [SHOP_PANES.phoneBarred], [SHOP_PANES.phoneLow], [SHOP_PANES.phone, SHOP_PANES.phone]] : [[1, 1], [2, 2], [1, 1], [1, 1, 1, 1]]);
    }
  });

  it("are of the lower leaf, of the plain one or with the bars by how high the fanlight is, and on no door under 2 m wide", () => {
    const { d, f } = clinicCell().fronts.find((c) => c.d.id === "w67499278")!;
    const w = f.walls.find((q) => isFront(f, q))!;
    // The fanlight begins 6 cm over a leaf of 2.3 m and ends 14 under the door's top.
    const kind = (fanlight: number, lite: boolean, width = 2.5): number[] => {
      const sink = new MeshSink();
      doorGlass(new Front(sink, f, w, Taken.of(f, d, { threads: [], bridges: [] })(w, 0)), [{ u: 6.7, width, height: 2.5 + fanlight, foot: 0 }], lite);
      return [...new Set(kindsOf(sink))];
    };
    expect([0.1, 0.29, 0.31, 0.6, 1.04, 1.06, 1.5].map((h) => kind(h, true))).toEqual([[SHOP_PANES.phoneLow], [SHOP_PANES.phoneLow], [SHOP_PANES.phone], [SHOP_PANES.phone], [SHOP_PANES.phone], [SHOP_PANES.phoneBarred], [SHOP_PANES.phoneBarred]]);
    expect([0.1, 0.6, 1.04, 1.06].map((h) => kind(h, false))).toEqual([[SHOP_PANES.pane], [SHOP_PANES.pane], [SHOP_PANES.pane], [SHOP_PANES.barred]]);
    for (const lite of [false, true]) expect([1.2, 1.98, 2.02].map((wide) => kind(0.6, lite, wide).length), `${lite}`).toEqual([0, 0, 1]);
  });

  it("cover a phone's door from its sill to the lintel between the jambs, before the wall by 12.6 cm; a low lintel leaves 30 cm of glass over the leaf", () => {
    for (const { c, panes, id } of build(true)) panes.forEach((b, i) => {
      const d = c.d.doors[i]!;
      expect([b.u0, b.u1, b.y0, b.y1, b.to].map((v) => Number(v.toFixed(4))), id).toEqual([d.u - d.width / 2 + 0.13, d.u + d.width / 2 - 0.13, d.foot + 0.03, d.foot + d.height - 0.14, 0.126].map((v) => Number(v.toFixed(4))));
      const low = d.height - 0.14 - 2.36 < 0.3;
      const glass = d.height - 0.14 - (low ? P.low.leaf : P.leaf) - P.over;
      expect(glass, id).toBeGreaterThan(0.3);
    });
  });

  it("stand over the glass of a computer's door and behind the rails of its leaf", () => {
    for (const { c, panes, id } of build(false)) for (const b of panes) {
      const d = c.d.doors.find((q) => b.u0 > q.u - q.width / 2 && b.u1 < q.u + q.width / 2)!;
      expect(b.to, id).toBeGreaterThan(0.095);
      expect(b.to, id).toBeLessThan(0.115);
      const [from, to] = [b.y0 - d.foot, b.y1 - d.foot];
      if (from < 2) {
        expect(from).toBeCloseTo(1.4306, 3);
        expect(high(b)).toBeCloseTo(0.798, 2);
        expect(b.u1 - b.u0).toBeCloseTo((d.width - 0.26) * 0.93, 3);
      } else {
        expect(from).toBeCloseTo(2.36, 3);
        expect(to).toBeCloseTo(d.height - 0.14, 3);
      }
    }
  });

  it("are there without the fronts of 2077 too, the same ones, and only with the rooms", () => {
    const { fronts } = clinicCell();
    for (const lite of [false, true]) for (const { d, f } of fronts) {
      const own = new MeshSink();
      plainDoorGlass(own, f, lite);
      const with2077 = build(lite).find((b) => b.id === d.id)!;
      expect(kindsOf(own), d.id).toEqual(kindsOf(with2077.sink));
      const cell = (rooms: boolean): number => {
        const sink = new MeshSink();
        planNearFrames(sink, [f], lite, undefined, () => [], null, false, rooms);
        return kindsOf(sink).length;
      };
      expect([cell(false), cell(true)], d.id).toEqual([0, kindsOf(own).length]);
    }
  });
});
