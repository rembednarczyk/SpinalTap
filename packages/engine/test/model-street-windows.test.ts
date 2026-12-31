import { describe, expect, it } from "vitest";
import { DUSK, DUSK_GLSL, DUSK_WALL_GLSL } from "../src/npr/dusk-look";
import { LIT_HOMES, LIT_HOMES_GLSL, homeMore, homeRoll } from "../src/npr/lit-homes";
import { NEON } from "../src/npr/neon-look";
import { SHOP_ROLL, shopLight, warmFront } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { LAMPED, ROOMS, ROOMS_GLSL, ROOM_LOOK } from "../src/npr/toon-rooms";
import { PANE_MARK, PANE_STEP } from "../src/npr/toon-panes";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WORN } from "../src/npr/wall-wear";
import { WORN_MARK } from "../src/npr/worn-mark";
import { wallDecoded } from "../src/renderer/mapcity/door-slots";
import { type FacadeFrame, type Wall, frameWallMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { upperGlass } from "../src/renderer/mapcity/facade2077/window-grid";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { functionText, glslProgram } from "./glsl-functions";

/** The windows of the model street (ADR-0143, the full look): more lit homes on the fourteen houses, grey glass in steel where nobody is home, piers between wide shop windows, the bar's light on the ground floor of the Stary Buks. */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const parts = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const program = (...defines: string[]) => glslProgram(helpers + DUSK_GLSL + parts + DUSK_WALL_GLSL + ROOMS_GLSL, ["FACADE", DUSK, ROOMS, NEON, ...defines]);
const [worn, bare] = [program(WORN), program()];
const { fronts, over } = clinicCell();
const N = [0, 0, -1];
const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
type V2 = readonly [number, number];
const globals = (night: number, at: readonly number[], color: readonly number[] = [0.5, 0.5, 0.5, 1]) => ({ vWorldPos: [...at], vColor: [...color], vNormal: N, duskNow: [night, 0, 0, 0], fogColor: [0.1, 0.09, 0.15] });
const FAR_OFF = [0, 0, 0];
/** What the wall has at q: the flat glass, and the room drawn over it from `dist` metres straight in front. */
const flat = (p: typeof worn, q: V2, meta: V2, night: number, at: readonly number[] = FAR_OFF, color?: readonly number[]) => p.call("facadeGlass", [[...q], [...meta], N, N, 6, night, 0], globals(night, at, color));
const room = (p: typeof worn, q: V2, meta: V2, night: number, at: readonly number[] = FAR_OFF, wall = 0.3): number[] => {
  const g = flat(p, q, meta, night, at);
  return p.call("facadeRoom", [g.value, [wall, wall, wall], [...q], [...meta], N, N, [1, 0, 0], 1.2, night, g.out["glow"]!], globals(night, at)).value as number[];
};
/** Every wall to the street of the fourteen, with its windows over the ground floor: the bay and the storey each is in. */
const homes = fronts.flatMap(({ d, f }) => f.walls.filter((w) => isFront(f, w)).map((w) => {
  const { seed, bay } = wallDecoded(f, w);
  return { id: d.id, f, w, bin: Math.floor(seed * 256), panes: upperGlass(f, w).map((g) => ({ g, c: Math.floor((g.u0 + g.u1) / 2 / bay), row: g.row })) };
}));

describe("more lit homes on the fourteen houses", () => {
  const glow = (f: FacadeFrame, w: Wall, q: V2, mark: number, night: number, alpha = 1): number => {
    const m = frameWallMeta(f, w);
    return flat(worn, q, [m[0], m[1] + mark], night, FAR_OFF, [0.5, 0.5, 0.5, alpha]).out["glow"] as number;
  };

  it("are lit where the roll says and where they were, on every window of the fourteen by full night", () => {
    let [more, all] = [0, 0];
    for (const { id, f, w, bin, panes } of homes) for (const { g, c, row } of panes) {
      // Beside the bars and the curtains' folds.
      const q: V2 = [g.u0 + 0.2 * (g.u1 - g.u0), g.y0 + 0.15 * (g.y1 - g.y0)];
      const [was, is] = [glow(f, w, q, 0, 1) > 0.1, glow(f, w, q, WORN_MARK, 1) > 0.1];
      const rolled = homeRoll(bin, c, row) < LIT_HOMES.lit || homeMore(bin, c, row);
      expect(is, `${id} ${c} ${row}`).toBe(was || rolled);
      // A town's wall keeps to the old ones.
      expect(glow(f, w, q, WORN_MARK, 1, 0.99) > 0.1, `${id} ${c} ${row}`).toBe(was);
      more += Number(rolled);
      all++;
    }
    expect(more / all).toBeGreaterThan(0.2);
    expect(more / all).toBeLessThan(0.33);
  });

  it("are these, from the top storey down, as they were looked at: no whole row and no line of every fifth", () => {
    const drawn = homes.map(({ id, bin, panes }) => {
      const rows = [...new Set(panes.map((p) => p.row))].sort((a, b) => b - a);
      return `${id} ${rows.map((r) => panes.filter((p) => p.row === r).map((p) => (homeRoll(bin, p.c, r) < LIT_HOMES.lit ? "#" : homeMore(bin, p.c, r) ? "+" : ".")).join("")).join(" ")}`;
    });
    expect(drawn).toMatchInlineSnapshot(`
      [
        "w67499295 .#. .#. ..#",
        "w67499280 #...#.. ..#..#.",
        "w67499283 ...# .#..",
        "w67499274 ... .+. #..",
        "w67499276 ... ... .#.",
        "w67499277 ... ... #..",
        "w67499278 ..#.",
        "w67498732 .",
        "w67498732 ..",
        "w67498732 ..#",
        "w67504364 ...#.. ...#.. #...#.",
        "w66330642 ..#. +..#",
        "w66330644 ...#...# .#..#...",
        "w66330638 ..# ..# #..",
        "w67498760 . .",
        "w67498760 ...#.. .#...#",
        "r1156579 .#.. ...#",
      ]
    `);
  });

  it("are told to the card in numbers with a point, the only ones it takes beside a float", () => {
    expect(LIT_HOMES_GLSL.replace(/^#.*$/gm, "").match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });

  it("come on through the evening, the single ones at its half, and none is lit by day or on the ground floor", () => {
    const { f, w, bin, panes } = homes.find((h) => h.id === "w66330644")!;
    const last = panes.filter((p) => homeRoll(bin, p.c, p.row) < LIT_HOMES.lit).map((p) => ({ ...p, from: (homeRoll(bin, p.c, p.row) + 0.5) / LIT_HOMES.lit }));
    expect(last.length).toBeGreaterThan(3);
    for (const { g, from } of last) {
      const q: V2 = [g.u0 + 0.2 * (g.u1 - g.u0), g.y0 + 0.15 * (g.y1 - g.y0)];
      expect(glow(f, w, q, WORN_MARK, Math.min(from + 0.02, 1)) > 0.05).toBe(true);
      expect(glow(f, w, q, WORN_MARK, Math.max(from - 0.02, 0)) > 0.05).toBe(glow(f, w, q, 0, Math.max(from - 0.02, 0)) > 0.05);
      expect(glow(f, w, q, WORN_MARK, 0)).toBe(0);
    }
    let single = 0;
    for (const h of homes) for (const { g, c, row } of h.panes) if (homeMore(h.bin, c, row)) {
      const q: V2 = [g.u0 + 0.2 * (g.u1 - g.u0), g.y0 + 0.15 * (g.y1 - g.y0)];
      expect([0.48, 0.52].map((n) => glow(h.f, h.w, q, WORN_MARK, n) > 0.05), h.id).toEqual([false, true]);
      single++;
    }
    expect(single).toBe(LIT_HOMES.more.length);
  });
});

/** A tenement's wall of one bay of 3 m and storeys of 3.2, its shop fronts none; the window in the bay `c` of the first storey over the ground. */
const HOME = wallMeta(3.2, 3, 1, 0.3) as V2;
const pane = { u0: 0.9, u1: 2.1, y0: 4 + 0.24 * 3.2, y1: 4 + 0.8 * 3.2 };
const lit = (c: number, row = 1): boolean => (flat(bare, [3 * c + 1.1, 4 + (row - 1) * 3.2 + 1.2], HOME, 1).out["glow"] as number) > 0.05;
const [DARK, LIT] = [Array.from({ length: 40 }, (_, c) => c).find((c) => c > 1 && !lit(c))!, Array.from({ length: 40 }, (_, c) => c).find((c) => c > 1 && lit(c))!];
/** Where along a line what is there passes from one side of a value to the other, to 2 mm. */
const turns = (at: (t: number) => number, a: number, b: number, value: number): number[] => {
  const out: number[] = [];
  let last = at(a) > value;
  for (let t = a; t < b; t += 0.002) {
    const now = at(t) > value;
    if (now !== last) out.push(t);
    last = now;
  }
  return out;
};
const close = (got: readonly number[], want: readonly number[], by = 0.006): void => {
  expect(got.length, got.join(" ")).toBe(want.length);
  got.forEach((t, i) => expect(Math.abs(t - want[i]!), `${got.map((x) => x.toFixed(3)).join(" ")} at ${i}`).toBeLessThan(by));
};

describe("a window where nobody is home", () => {
  const at = (x: number, y: number, c = DARK, night = 1): number[] => room(bare, [3 * c + x, y], HOME, night);
  const steel = (x: number, y: number, c = DARK): number => luma(at(x, y, c));

  it("has six fields: a frame, a bar upright 7 cm wide, two across at 0.64 and 0.32 of its height, the lower one thinner", () => {
    const tall = pane.y1 - pane.y0;
    const [bar, low] = [pane.y0 + 0.64 * tall, pane.y0 + 0.32 * tall];
    close(turns((x) => steel(x, pane.y0 + 0.2 * tall), pane.u0 + 0.03, pane.u1 - 0.03, 0.3), [pane.u0 + 0.04, 1.464, 1.536, pane.u1 - 0.04]);
    close(turns((y) => steel(1.2, y), pane.y0 + 0.03, pane.y1 - 0.2, 0.3), [pane.y0 + 0.04, low - 0.024, low + 0.024, bar - 0.036, bar + 0.036]);
  });

  it("is of a cold steel by L 0.4, and before a lit room a third of it", () => {
    const [cold, warm] = [at(1.5, pane.y0 + 0.2), at(1.5, pane.y0 + 0.2, LIT)];
    expect(cold[2]!).toBeGreaterThan(cold[0]!);
    expect(luma(cold)).toBeGreaterThan(0.36);
    expect(luma(cold)).toBeLessThan(0.48);
    expect(luma(warm) / luma(cold)).toBeCloseTo(ROOM_LOOK.steel.lit, 1);
    expect(luma(warm) / luma(cold)).toBeGreaterThan(0.28);
    expect(luma(warm) / luma(cold)).toBeLessThan(0.45);
  });

  it("has glass of L 0.13 to 0.21, each field its own shade, and one glint across it", () => {
    const fields = Array.from({ length: 30 }, (_, i) => i + 2).filter((c) => !lit(c)).flatMap((c) => [[1.02, 0.12], [1.9, 0.12], [1.02, 0.5], [1.9, 0.5]].map(([x, t]) => steel(x!, pane.y0 + t! * (pane.y1 - pane.y0), c)));
    const sorted = [...fields].sort((a, b) => a - b);
    const mid = sorted[Math.floor(sorted.length / 2)]!;
    expect(mid).toBeGreaterThan(0.13);
    expect(mid).toBeLessThan(0.21);
    // Without the glint, within an eighth of it from field to field.
    const [from, to] = [sorted[Math.floor(0.05 * sorted.length)]!, sorted[Math.floor(0.8 * sorted.length)]!];
    expect((to - from) / mid).toBeGreaterThan(0.12);
    expect((to - from) / mid).toBeLessThan(0.36);
    // The glint, along a line low on the pane: 18 cm wide, two fifths brighter.
    const wide = Array.from({ length: 30 }, (_, i) => i + 2).filter((c) => !lit(c)).flatMap((c) => {
      const row = Array.from({ length: 100 }, (_, i) => pane.u0 + 0.05 + 0.011 * i).filter((x) => Math.abs(x - 1.5) > 0.05).map((x) => steel(x, pane.y0 + 0.15, c));
      const plain = [...row].sort((a, b) => a - b)[Math.floor(row.length / 3)]!;
      const bright = row.filter((v) => v > 1.25 * plain);
      return bright.length > 12 && Math.max(...row) < 0.33 ? [[bright.length * 0.011, Math.max(...bright) / plain] as const] : [];
    });
    expect(wide.length).toBeGreaterThan(3);
    const mean = (k: 0 | 1): number => wide.reduce((s, w) => s + w[k], 0) / wide.length;
    expect(mean(0)).toBeGreaterThan(0.12);
    expect(mean(0)).toBeLessThan(0.24);
    expect(mean(1)).toBeGreaterThan(1.25);
    expect(mean(1)).toBeLessThan(1.65);
  });

  it("is the same grey in steel from afar, where no room is drawn", () => {
    const far = (x: number, y: number, c = DARK): number[] => (flat(bare, [3 * c + x, y], HOME, 1).value as number[]).slice(0, 3);
    const tall = pane.y1 - pane.y0;
    expect(luma(far(1.2, pane.y0 + 0.2 * tall))).toBeGreaterThan(0.13);
    expect(luma(far(1.2, pane.y0 + 0.2 * tall))).toBeLessThan(0.21);
    close(turns((x) => luma(far(x, pane.y0 + 0.2 * tall)), pane.u0 + 0.01, pane.u1 - 0.01, 0.3), [1.464, 1.536]);
    close(turns((y) => luma(far(1.2, y)), pane.y0 + 0.01, pane.y1 - 0.01, 0.3), [pane.y0 + 0.32 * tall - 0.036, pane.y0 + 0.32 * tall + 0.036, pane.y0 + 0.64 * tall - 0.036, pane.y0 + 0.64 * tall + 0.036]);
    expect(luma(far(1.5, pane.y0 + 0.2 * tall, LIT)) / luma(far(1.5, pane.y0 + 0.2 * tall))).toBeLessThan(0.45);
  });

  it("has a reveal never darker than the last light on it by night, and as dark as its wall by day", () => {
    const p = (night: number, wall: number): number[] => {
      const g = flat(bare, [3 * DARK + 0.903, pane.y0 + 0.8], HOME, night);
      const v = [-Math.SQRT1_2, 0, -Math.SQRT1_2];
      return bare.call("facadeRoom", [g.value, [wall, wall, wall], [3 * DARK + 0.903, pane.y0 + 0.8], [...HOME], N, v, [-1, 0, 0], 1.2, night, 0], globals(night, FAR_OFF)).value as number[];
    };
    const reveal = Math.max(luma(p(1, 0.02)), luma(room(bare, [3 * DARK + 0.903, pane.y0 + 0.8], HOME, 1, FAR_OFF, 0.02)));
    expect(reveal).toBeGreaterThan(0.05);
    expect(luma(p(0, 0.02))).toBeLessThan(luma(p(1, 0.02)) + 0.5);
    // The jamb in shadow, seen from the side, on a wall that gives it next to no light.
    const jamb = (x: number, night: number): number => {
      const q = [3 * DARK + x, pane.y0 + 0.8];
      const g = flat(bare, q as [number, number], HOME, night);
      return luma(bare.call("facadeRoom", [g.value, [0.02, 0.02, 0.02], q, [...HOME], N, [0.7, 0, -Math.sqrt(0.51)], [1, 0, 0], 1.2, night, g.out["glow"]!], globals(night, FAR_OFF)).value as number[]);
    };
    for (const x of [0.96, 1.02, 1.08]) {
      expect(jamb(x, 1), `${x}`).toBeGreaterThan(0.08);
      expect(jamb(x, 1), `${x}`).toBeLessThan(0.12);
      expect(jamb(x, 0), `${x}`).toBeLessThan(0.01);
    }
  });
});

describe("wide shop windows by the clinic", () => {
  const META = wallMeta(3.6, 3, 9, 0.3) as V2;
  const IN = [333, 1.5, -74];
  const SEED = 0.3;
  const wide = 3 * ((SEED * 3.1) % 1 > 0.5 ? 1 : 2);
  const opening = (x: number, at: readonly number[], w = wide): number[] => worn.call("shopOpening", [x, w], globals(1, at)).value as number[];
  const pier = (x: number, y: number, at: readonly number[] = IN, meta: V2 = META): boolean => worn.call("shopPier", [[x, y], [...meta]], globals(1, at)).value as boolean;

  it("are parted on the clinic, the Siec and the rings' corner alone", () => {
    for (const [a, b, c, d] of ROOM_LOOK.parted.at as readonly (readonly [number, number, number, number])[]) {
      const [x, z] = [(a + b) / 2, (c + d) / 2];
      const on = (px: number, pz: number): boolean => worn.call("shopParted", [], globals(1, [px, 1.5, pz])).value as boolean;
      for (const [px, pz, is] of [[a + 0.05, z, true], [a - 0.05, z, false], [b - 0.05, z, true], [b + 0.05, z, false], [x, c + 0.05, true], [x, c - 0.05, false], [x, d - 0.05, true], [x, d + 0.05, false]] as const) expect(on(px, pz), `${px} ${pz}`).toBe(is);
    }
    const reach = (id: string): number[] => fronts.filter((c) => c.d.id === id).flatMap(({ f }) => f.walls.filter((w) => isFront(f, w)).flatMap((w) => [w.a.x, w.b.x, w.a.z, w.b.z]));
    // Whole fronts of the three houses, no part of their neighbours'.
    for (const id of ["w67499277", "w67499278", "w67498732"]) {
      const f = fronts.find((c) => c.d.id === id)!.f;
      for (const w of f.walls.filter((q) => isFront(f, q))) for (const t of [0.01, 0.5, 0.99]) {
        const p = [w.a.x + (w.b.x - w.a.x) * t, 1.5, w.a.z + (w.b.z - w.a.z) * t];
        expect(worn.call("shopParted", [], globals(1, p)).value, `${id} ${p.map((v) => v.toFixed(1)).join(" ")}`).toBe(true);
      }
    }
    expect(reach("w67499277").length).toBeGreaterThan(0);
    for (const id of ["w67499276", "w66330644", "w67498760"]) {
      const f = fronts.find((c) => c.d.id === id)!.f;
      for (const w of f.walls.filter((q) => isFront(f, q))) expect(worn.call("shopParted", [], globals(1, [(w.a.x + w.b.x) / 2, 1.5, (w.a.z + w.b.z) / 2])).value, id).toBe(false);
    }
  });

  it("have a pier 40 cm wide for every 2.2 m of glass and no more, the openings all as wide", () => {
    // 0.9 of the front is glass: 2.2 m of it stay whole, a hand more is two.
    for (const [w, count] of [[2.4, 1], [2.43, 1], [2.46, 2], [5.2, 2], [5.3, 2], [5.4, 3]] as const) {
      const all = new Map<string, number[]>();
      for (let x = 0.05 * w; x < 0.95 * w; x += 0.02) { const o = opening(x, IN, w); all.set(o.map((v) => v.toFixed(3)).join(), o); }
      const list = [...all.values()].sort((a, b) => a[0]! - b[0]!);
      expect(list.length, `${w}`).toBe(count);
      expect(list[0]![0]).toBeCloseTo(0.05 * w, 6);
      expect(list.at(-1)![1]).toBeCloseTo(0.95 * w, 6);
      list.slice(1).forEach((o, i) => expect(o[0]! - list[i]![1]!).toBeCloseTo(0.4, 6));
    }
    expect(opening(1, FAR_OFF)).toEqual([0.05 * wide, 0.95 * wide]);
  });

  it("have a low arch over each opening, an eighth of its width high at its ends, and none where the front is whole", () => {
    const [a, b] = opening(0.5, IN) as [number, number];
    const top = 3.6 * 1.25 - 0.85;
    expect(pier((a + b) / 2, top - 0.01)).toBe(false);
    expect(pier(a + 0.01, top - 0.01)).toBe(true);
    const drop = turns((y) => Number(pier(a + 0.001, y)), top - 0.8, top, 0.5);
    close(drop, [top - 0.14 * (b - a)], 0.01);
    expect(pier(b + 0.2, 1.5)).toBe(wide > b + 0.4);
    expect(pier(a + 0.01, top - 0.01, FAR_OFF)).toBe(false);
  });

  it("have bars of a lighter steel by night, and the old black ones elsewhere", () => {
    const [a, b] = opening(0.5, IN) as [number, number];
    const bar = (at: readonly number[]): number[] => {
      const o = opening(0.5, at) as [number, number];
      return room(worn, [(o[0] + o[1]) / 2, 1.2], META, 1, at);
    };
    expect(b).toBeGreaterThan(a);
    expect(luma(bar(IN))).toBeGreaterThan(0.17);
    expect(luma(bar(IN))).toBeLessThan(0.27);
    expect(luma(bar(FAR_OFF))).toBeLessThan(0.05);
  });

  it("leave no sliver of a window beside the clinic's portal, and none that looks out over its door", () => {
    // The clinic's own front as the game has it: from 317.7 along x, its shop fronts two bays wide.
    const { f } = fronts.find((c) => c.d.id === "w67499277")!;
    const w = f.walls.find((q) => !q.blind)!;
    const meta = frameWallMeta(f, w) as V2;
    const holes = turns((u) => Number(!pier(u, 1.5, [w.a.x + u, 1.5, -72.5], meta)), 0.01, w.length - 0.01, 0.5).map((u) => Number((w.a.x + u).toFixed(1)));
    const { portal } = ROOM_LOOK;
    for (let i = 0; i + 1 < holes.length; i += 2) {
      const [from, to] = [holes[i]!, holes[i + 1]!];
      const free = Math.max(Math.min(to, portal.from) - from, 0) + Math.max(to - Math.max(from, portal.to), 0);
      expect(free, `${from} ${to}`).toBeGreaterThanOrEqual(portal.least - 0.1);
    }
    expect(holes).toMatchInlineSnapshot(`
      [
        317.9,
        319.1,
        322.6,
        323.7,
        324.1,
        325.3,
        325.7,
        326.8,
      ]
    `);
  });
});

describe("the bar's light on the ground floor of the Stary Buks", () => {
  const { f } = fronts.find((c) => c.d.id === "w66330638")!;
  const [w] = f.walls.filter((q) => isFront(f, q));
  const meta = frameWallMeta(f, w!) as V2;
  const [a, b, c, d] = LAMPED.at;
  const glow = (p: typeof worn, at: readonly number[], night = 1): number => {
    const g = flat(p, [2.94 * 0.4, 1.4], meta, night, at);
    return g.out["glow"] as number;
  };

  it("is in its place alone, by night, where the fronts of 2077 are not", () => {
    const [x, z] = [(a + b) / 2, (c + d) / 2];
    expect(glow(bare, [x, 1.4, z])).toBe(1);
    expect(glow(bare, [x, 1.4, z], 0)).toBe(0);
    expect(glow(worn, [x, 1.4, z])).toBe(0);
    for (const [px, pz, is] of [[a + 0.05, z, 1], [a - 0.05, z, 0], [b - 0.05, z, 1], [b + 0.05, z, 0], [x, c + 0.05, 1], [x, c - 0.05, 0], [x, d - 0.05, 1], [x, d + 0.05, 0]] as const) expect(glow(bare, [px, 1.4, pz]), `${px} ${pz}`).toBe(is);
    for (const q of [w!.a, w!.b]) expect([q.x > a - 0.2 && q.x < b + 0.2, q.z > c && q.z < d]).toEqual([true, true]);
  });

  it("has nothing in it lighter than L 0.56, and leaves every other light as it is", () => {
    const room2 = (color: readonly number[], light: readonly number[]): number[] => bare.call("lampLit", [[...color], [...light]]).value as number[];
    for (const v of [[1, 1, 1], [1, 0.9, 0.6], [0.7, 0.6, 0.5], [0.2, 0.1, 0.05]]) expect(luma(room2(v, LAMPED.color))).toBeLessThan(0.565);
    expect(luma(room2([0.9, 0.7, 0.4], LAMPED.color))).toBeGreaterThan(0.5);
    // What is under it keeps its own colour.
    for (const v of [[0.2, 0.6, 0.9], [0.8, 0.45, 0.3], [0.2, 0.1, 0.05]]) room2(v, LAMPED.color).forEach((c, i) => expect(c).toBeCloseTo(v[i]!, 6));
    expect(room2([1, 1, 1], [1, 0.8, 0.52])).toEqual([1, 1, 1]);
  });

  it("is given to its two whole windows as panes with the fronts of 2077, and to no other house", () => {
    for (const { d: design, f: frame } of fronts) for (const lite of [false, true]) {
      const sink = new MeshSink();
      const built = planFacade2077(sink, frame, lite, over)!;
      const panes = [...built.values()].flat().filter((q) => q.part === "pane");
      if (design.id === "w66330638") {
        expect(panes.length, `${lite}`).toBe(2);
        // Each tells the room its own size.
        const told = Array.from({ length: sink.vertexCount }, (_, v) => v).filter((v) => sink.uvs2[2 * v + 1]! >= PANE_MARK).map((v) => sink.uvs2[2 * v]!);
        expect([...new Set(told)].map((m) => [Math.floor(m / 512), m % 512])).toEqual([...new Set(panes.map((q) => `${Math.round((q.u1 - q.u0) / 2 / PANE_STEP.size)} ${Math.round((q.y1 - q.y0) / PANE_STEP.size)}`))].map((q) => q.split(" ").map(Number)));
        // Off the wall by what the depth buffer tells apart from across the street.
        for (const q of panes) expect([q.y0 > 0.3, q.y1 < 3.4, q.to > 0.015, q.to < 0.03]).toEqual([true, true, true, true]);
      } else expect(panes.length, design.id).toBeLessThan(2);
    }
  });
});

describe("the light of the model street's shops", () => {
  it("is pink up to its roll past a wall's fourth front, at most twice a wall", () => {
    for (let bin = 0; bin < 256; bin++) {
      const seed = (bin + 0.5) / 256;
      const pink = Array.from({ length: 12 }, (_, c) => shopLight(seed, c)).flatMap((l, c) => (l && l[0] === 0.9 ? [c] : []));
      expect(pink.length, `${bin}`).toBeLessThan(4);
      for (const c of pink) expect(c % 2).toBe(0);
    }
    const rollOf = (bin: number, c: number): number => ((bin * SHOP_ROLL.light[0]! + c * SHOP_ROLL.light[1]! + SHOP_ROLL.light[2]!) % SHOP_ROLL.light[3]!) / SHOP_ROLL.light[3]!;
    let [kept, warm] = [0, 0];
    for (let bin = 0; bin < 256; bin++) for (const c of [4, 6, 8]) {
      const h = rollOf(bin, c);
      const l = shopLight((bin + 0.5) / 256, c);
      if (!l || h <= SHOP_ROLL.pink[0] || h > SHOP_ROLL.pink[1]) continue;
      const is = l[0] === 0.9;
      expect(is, `${bin} ${c}`).toBe(h < 78.5 / 107);
      if (is) kept++;
      else warm++;
    }
    expect(Math.min(kept, warm)).toBeGreaterThan(10);
  });

  it("is never pink at the rings' corner past its street, nor on the Siec past its first front", () => {
    const at = (bin: number, c: number, x: number, z: number, nz = -1): boolean => warmFront((bin + 0.5) / 256, c, x, z, nz);
    expect([at(215, 0, 330, -72), at(215, 1, 330, -72), at(215, 0, 330, -72, 0), at(214, 1, 330, -72)]).toEqual([false, true, true, false]);
    expect([at(199, 0, 355, -80), at(199, 9, 355, -80), at(199, 10, 355, -80), at(199, 0, 355, -80, -0.89), at(199, 0, 355, -80, -0.91)]).toEqual([false, false, true, true, false]);
    for (const [bin, [a, b, c, d]] of [[199, [350, 372, -88, -63]], [215, [324, 345, -73, -47]]] as const) {
      const [x, z] = [(a + b) / 2, (c + d) / 2];
      for (const [px, pz, is] of [[a + 0.1, z, true], [a - 0.1, z, false], [b - 0.1, z, true], [b + 0.1, z, false], [x, c + 0.1, true], [x, c - 0.1, false], [x, d - 0.1, true], [x, d + 0.1, false]] as const) expect(at(bin, 0, px, pz, 0), `${bin} ${px} ${pz}`).toBe(is);
    }
  });

  it("is a plain grey by day in all the windows of the Siec, L 0.22, and of no other house", () => {
    const { f } = fronts.find((c) => c.d.id === "w67499278")!;
    const m = frameWallMeta(f, f.walls.find((q) => isFront(f, q))!) as V2;
    const day = (c: number, at: readonly number[]): number[] => (flat(worn, [2.68 * 2 * c + 0.9, 1.6], m, 0, at).value as number[]).slice(0, 3);
    const hues = [0, 1, 2].map((c) => day(c, [330, 1.6, -72]));
    for (const h of hues) expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.036);
    expect(day(0, [330, 1.6, -72])).toEqual(day(0, [340, 1.6, -60]));
    expect(luma(hues[0]!)).toBeGreaterThan(0.08);
    expect(luma(hues[0]!)).toBeLessThan(0.2);
    const other = [0, 1, 2].map((c) => day(c, [300, 1.6, -72])).map((h) => Math.max(...h) - Math.min(...h));
    expect(Math.max(...other)).toBeGreaterThan(0.05);
  });
});
