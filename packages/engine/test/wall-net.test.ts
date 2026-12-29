import { describe, expect, it } from "vitest";
import { RIB, netDepths, wearPattern } from "../src/npr/wall-wear-pattern";
import { INSERT, INSERT_MARK, INSERT_UV, NET_FIELD, WORN_MARK } from "../src/npr/worn-mark";
import { WINDOW_RECT } from "../src/renderer/mapcity/door-slots";
import { metaStorey } from "../src/renderer/mapcity/facade-frame";
import { fieldPlan, fieldsOn } from "../src/renderer/mapcity/facade2077/fields";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { wallGrid } from "../src/renderer/mapcity/facade2077/window-grid";
import { clinicCell } from "./facade2077-fixture";
import { front } from "./facade2077-mesh";
import { type WallAt, wall, wear } from "./worn-wall";

/** Lublin's net in relief on the fronts of 2077 (ADR-0143 P3a-3): its pattern, its fields in their frames, their light and the metal tracks to a panel. */

const UP = [0, 1];
/** A field of one motif of 0.6 m; its halves with the frame and the gap: 0.366. */
const HALF = 0.366;
const field = (x: number, y: number, o: { net?: number | ((u: number, v: number) => number); px?: number; lamp?: readonly number[]; lite?: boolean } = {}): number[] => {
  const px = o.px ?? 0.001;
  const net = o.net ?? 0;
  return wear("netField", [[x, y], [HALF, HALF], 0.6, [0, 0], [...(o.lamp ?? UP)], [px, px], [px, 0], [0, px]], { lite: o.lite ?? false, drawn: (u, v) => ({ net: typeof net === "number" ? net : net(u * 1.2, v * 1.2) }) }).value as number[];
};

describe("a field of the net", () => {
  it("is a frame of 5 cm round a darker ground, a finger off it, and nothing past its shade", () => {
    // At the middle of the frame's side, away from its corners.
    const face = (off: number) => field(HALF - off, 0)[0]!;
    expect(face(0.02)).toBeCloseTo(1.24, 3);
    expect(face(0.04)).toBeCloseTo(1.24, 3);
    expect(face(0.052)).toBeCloseTo(0.7, 3);
    // Where the net would be, it begins 16 mm further in.
    const rib = (off: number) => field(HALF - off, 0, { net: 1 })[0]!;
    expect(rib(0.0645)).toBeLessThan(0.75);
    expect(rib(0.0675)).toBeGreaterThan(1.2);
    expect(field(0, HALF + 0.03)).toEqual([1, 0]);
    expect(field(HALF + 0.05, 0)).toEqual([1, 0]);
    expect(field(0, 0)[1]).toBe(1);
  });

  it("has a bright edge to the light and a dark one from it, 13 mm each, and throws its shade 26 mm down", () => {
    const down = (d: number, o = {}) => field(0, HALF - d, o)[0]!;
    // The frame's upper side from its top down, then its shade on the ground.
    expect([down(0.006), down(0.0115)].map((x) => Number(x.toFixed(2)))).toEqual([1.6, 1.6]);
    expect([down(0.0145), down(0.0355)].map((x) => Number(x.toFixed(2)))).toEqual([1.24, 1.24]);
    expect([down(0.0385), down(0.0485)].map((x) => Number(x.toFixed(2)))).toEqual([0.72, 0.72]);
    expect([down(0.052), down(0.0745)].map((x) => Number(x.toFixed(2)))).toEqual([0.42, 0.42]);
    expect(down(0.0775)).toBeCloseTo(0.7, 2);
    // And under the field, on the plaster.
    expect(field(0, -HALF - 0.02)).toEqual([expect.closeTo(0.42, 3), expect.closeTo(1, 3)]);
    expect(field(0, -HALF - 0.0275)[0]).toBeCloseTo(1, 3);
    // By the light along the wall: from the right the shade falls to the left.
    expect(field(-HALF - 0.02, 0, { lamp: [1, 0] })[0]).toBeCloseTo(0.42, 3);
    expect(field(HALF + 0.02, 0, { lamp: [1, 0] })[0]).toBeCloseTo(1, 3);
  });

  it("has edges no thinner than nine tenths of a pixel and a shade of 1.2, and on a phone one face without them", () => {
    const px = 0.03;
    // A pixel of 3 cm: the bright edge 27 mm, the shade 36.
    expect(field(0, HALF - 0.02, { px, net: 1 })[0]).toBeGreaterThan(field(0, HALF - 0.02, { px, lite: true, net: 1 })[0]!);
    const bright = (d: number, p: number) => field(0, HALF - d, { px: p })[0]!;
    expect(bright(0.0145, 0.018)).toBeGreaterThan(1.4);
    expect(bright(0.0145, 0.004)).toBeLessThan(1.3);
    // At 18 mm to a pixel the edge is 16 mm: 3 cm down it is over.
    expect(bright(0.03, 0.018)).toBeLessThan(1.2);
    expect([0.006, 0.02, 0.0485].map((d) => Number(field(0, HALF - d, { lite: true })[0]!.toFixed(2)))).toEqual([1.24, 1.24, 1.24]);
    expect(field(0, HALF - 0.06, { lite: true })[0]).toBeCloseTo(0.42, 3);
  });

  it("goes into its mean between one pixel and a half to a rib and seven tenths of one, before it would crawl", () => {
    // A rib is 8.5 hundredths of a motif: 51 mm.
    const seen = (toRib: number) => 1 - Math.abs(field(0, 0, { px: 0.051 / toRib, lite: true })[0]! - 1) / 0.58;
    const left = (toRib: number) => 1 - seen(toRib);
    expect(left(0.69)).toBeCloseTo(0, 6);
    expect(left(1.51)).toBeGreaterThan(0.4);
    expect(left(1.1) / left(1.51)).toBeGreaterThan(0.35);
    expect(left(1.1) / left(1.51)).toBeLessThan(0.65);
    expect(left(0.8)).toBeGreaterThan(0);
  });

  it("goes out with its frame, which stays longer than the ribs on the belt alone", () => {
    // 9 cm to a pixel: the frame's side, a rib and the ground are all the wall.
    for (const [x, y] of [[HALF - 0.02, 0], [0, HALF - 0.02], [0, 0]] as const) expect(field(x, y, { px: 0.09, net: 1 })[0], `${x}, ${y}`).toBeCloseTo(1, 3);
  });

  it("reads two motifs to its texture and cuts a rib where the texture is a half", () => {
    const at = (net: number) => field(0.1, 0, { net, lamp: [0, 0] as never })[0]!;
    expect([at(0.44), at(0.56)].map((x) => x > 1)).toEqual([false, true]);
    const { looks } = wear("netRaised", [[0.3, 0.12], [HALF, HALF], 0.6, [0.25, 0.75], 0.001, [0, 0], [0, 0]]);
    expect(looks[0]!.at[0]).toBeCloseTo(0.25 + 0.25, 6);
    expect(looks[0]!.at[1]).toBeCloseTo(0.1 + 0.75, 6);
  });
});

describe("the light on it", () => {
  const lamp = (sunDir: readonly number[], night: number) => wear("wearLamp", [[0, 0, 1], night], { globals: { sunDir: [...sunDir] } }).value as number[];
  it("comes from the lanterns over it by night and in the shade, and from the sun along the wall by day", () => {
    expect(lamp([-0.8, 0.4, 0.45], 1)).toEqual([0, 1]);
    expect(lamp([-0.8, 0.4, -0.45], 0)).toEqual([0, 1]);
    const [x, y] = lamp([-0.8, 0.4, 0.45], 0) as [number, number];
    expect(x / y).toBeCloseTo(2, 4);
    // A low sun stands no lower than a quarter for it, and one along the wall fades in from 0.02 to 0.1 of facing it.
    const [u, v] = lamp([-0.9, 0.05, 0.43], 0) as [number, number];
    expect(u / v).toBeCloseTo(3.6 / Math.hypot(0.9, 0.05, 0.43), 1);
    const grazing = (z: number) => lamp([-Math.sqrt(1 - 0.09 - z * z), 0.3, z], 0)[0]!;
    expect([grazing(0.019), grazing(0.101)].map((g) => Number(g.toFixed(2)))).toEqual([0, 0.95]);
    expect(grazing(0.06)).toBeGreaterThan(0.5);
    expect(grazing(0.06)).toBeLessThan(0.7);
  });
});

describe("where the fields are", () => {
  /** `wearField` at a place of a wall: the motif (0 none), the place from the field's middle, its halves. */
  const of = (q: readonly number[], pane: readonly number[], g: { bay: number; bays: number; storey: number; ground: number }, rows: number, under: boolean, tracks = false) => {
    const { value, out } = wear("wearField", [[...q], [0.5 - pane[0]!, pane[2]!, pane[3]!, 1], g.bay, g.bays, g.storey, g.ground, rows, under, tracks]);
    return { motif: value as number, p: out["p"] as number[], hs: out["hs"] as number[], way: out["way"] as number[] };
  };

  it("draws every field of the fourteen fronts where the plan keeps the rest off, and none beside them", () => {
    let n = 0;
    for (const { d, f } of clinicCell().fronts) {
      const g = wallGrid(f, front(f))!;
      const pane = WINDOW_RECT[f.style.window]!;
      const { rows, under } = fieldPlan(d);
      const fields = fieldsOn(g, d, pane);
      for (const x of fields) {
        const got = of([(x.u0 + x.u1) / 2, (x.y0 + x.y1) / 2], pane, g, rows, under);
        expect(got.motif, `${d.id} ${x.at}/${x.row}`).toBeCloseTo(x.motif, 6);
        got.p.forEach((c) => expect(c).toBeCloseTo(0, 6));
        expect(got.hs[0]).toBeCloseTo((x.u1 - x.u0) / 2, 6);
        expect(got.hs[1]).toBeCloseTo((x.y1 - x.y0) / 2, 6);
        n++;
      }
      // Storeys without them, the ground floor and past the last pier.
      for (let row = 0; row <= g.rows; row++) for (let at = 0; at <= g.bays; at++) {
        if (under || fields.some((x) => x.at === at && x.row === row)) continue;
        expect(of([at * g.bay, g.ground + (row - 0.48) * g.storey], pane, g, rows, under).motif, `${d.id} ${at}/${row}`).toBe(0);
      }
    }
    expect(n).toBeGreaterThan(50);
  });

  const PANE = [0.3, 0.7, 0.24, 0.8];
  const G = { bay: 3, bays: 3, storey: 3, ground: 3.75 };
  it("stacks as many motifs as go in at 58 cm and more, 37.5 cm off the glass at each side", () => {
    // 1.68 m of glass: two of 0.84 high; the pier of 1.8 m leaves 1.05.
    const two = of([3, 3.75 + 1.56], PANE, G, 7, false);
    expect(two.motif).toBeCloseTo(0.84, 6);
    expect(two.hs).toEqual([expect.closeTo(0.42 + 0.066, 6), expect.closeTo(0.84 + 0.066, 6)]);
    const narrow = of([2, 3.75 + 1.56], PANE, { ...G, bay: 2 }, 7, false);
    expect(narrow.motif).toBeCloseTo(1.2 - 0.75, 6);
    const high = (storey: number) => of([6, 3.75 + 0.52 * storey], PANE, { ...G, bay: 6, storey }, 7, false).motif;
    expect(high(2.05)).toBeCloseTo(0.56 * 2.05, 6);
    expect(high(2.1)).toBeCloseTo((0.56 * 2.1) / 2, 6);
  });

  it("lies under the sills of an order: from 27 cm over the head below to 17 under the sill, over a third of the bay", () => {
    const got = of([1.5, 3.75 + 3], PANE, G, 4, true);
    // Between 0.27 over the head at -0.6 and 0.55 over the floor.
    expect(of([1.5, 3.75 + 3], PANE, G, 1, true).motif).toBe(0);
    const [y0, y1] = [-0.6 + 0.27, 0.72 - 0.17];
    const third = of([1.5, 3.75 + 6 + (y0 + y1) / 2], PANE, G, 4, true);
    expect(got.motif).toBe(0);
    expect(third.motif).toBeCloseTo(y1 - y0 - 0.132, 6);
    expect(third.p.map(Math.abs).every((x) => x < 1e-6)).toBe(true);
    expect(third.hs[0]).toBeCloseTo(0.5 * (y1 - y0 - 0.132) * 1 + 0.066, 6);
    expect(of([4.5, 9.86], PANE, { ...G, bay: 6 }, 4, true).hs[0]).toBeCloseTo(0.5 * 0.748 * 3 + 0.066, 6);
  });

  it("gives up its uppermost motif to a panel over it, on the stretch with the tracks", () => {
    const plain = of([3, 3.75 + 1.56], PANE, G, 7, false);
    const less = of([3, 3.75 + 1.56], PANE, G, 7, false, true);
    expect(less.hs[1]).toBeCloseTo(0.42 + 0.066, 6);
    expect(less.p[1]).toBeCloseTo(plain.p[1]! + 0.42, 6);
    // On a house with fields in its second storey alone the panel hangs under them: the field is that one's from below too.
    const hung = of([3, 3.75 + 2.9], PANE, G, 2, false, true);
    expect(hung.motif).toBeCloseTo(0.84, 6);
    expect(hung.hs[1]).toBeCloseTo(0.906, 6);
    expect(of([3, 3.75 + 2.9], PANE, G, 2, false).motif).toBe(0);
  });

  it("turns the net from pier to pier and storey to storey", () => {
    const way = (at: number, row: number) => of([3 * at, 3.75 + 3 * row + 1.56], PANE, G, 7, false).way;
    expect([way(1, 0), way(2, 0), way(1, 1)]).toEqual([[0.75, 0.5], [0.25, 0.5], [0.75, 1]]);
  });

  it("is read off the wall's code: the storeys, the place under the sills, and none on a wall whose length nobody told", () => {
    const depth = (y: number, o: Partial<WallAt>) => Math.abs(wall({ q: [3, y], px: 0.002, ...o }).k[0]! / 1.55 - 1);
    const [first, third] = [3.75 + 1.56, 3.75 + 6 + 1.56];
    expect([depth(first, { code: { rows: 1 } }) > 0.1, depth(third, { code: { rows: 1 } }) > 0.1]).toEqual([true, false]);
    expect([depth(first, { code: { rows: 4 } }) > 0.1, depth(third, { code: { rows: 4 } }) > 0.1]).toEqual([false, true]);
    expect(depth(first, { code: { rows: 7 }, bays: 0 })).toBeCloseTo(0, 6);
    // Its ground is 0.7 of the plaster as it is seen, three quarters stronger on an ochre house, and no brick is bare near it.
    const g = (o: Partial<WallAt>) => wall({ q: [3, first], code: { rows: 1 }, ...o }).paint[0]! / wall({ q: [3, first], ...o }).paint[0]!;
    expect(g({})).toBeCloseTo(0.7, 3);
    expect(g({ hue: [0.5, 0.49, 0.2] })).toBeCloseTo(0.475, 3);
    const edge = 3 + 0.486;
    const bare = (off: number) => wall({ q: [edge + off, first], code: { rows: 1 }, drawn: { coarse: 1.2 } }).bare;
    expect([bare(0.09), bare(0.17)]).toEqual([0, 1]);
    expect(bare(0.13)).toBeCloseTo(0.5, 2);
  });
});

describe("the tracks", () => {
  const { from, to, at, apart, line } = INSERT.tracks;
  const on = (x: number, t: number): number => wear("netTracks", [x, t, 0.0005]).value as number;

  it("run up from three nodes by the field, over at half a right angle and on to the panel, 7.5 cm apart", () => {
    for (const i of [-1, 0, 1]) {
      const o = i * apart;
      // Before the step, on the slant and after it.
      expect(on(from + o, 0.17), `${i} foot`).toBe(1);
      const step = at - 0.414 * o;
      expect(on(from + o - 0.15, step + 0.15), `${i} slant`).toBeGreaterThan(0.95);
      expect(on(to + o, 0.75), `${i} head`).toBe(1);
      for (const s of [-1, 1]) {
        expect(on(to + o + s * (line - 0.001), 0.75)).toBeGreaterThan(0.95);
        expect(on(to + o + s * (line + 0.001), 0.75)).toBeLessThan(0.05);
      }
    }
    expect([from, to, at, apart, line]).toEqual([0.2, -0.1, 0.24, 0.075, 0.0125]);
  });

  it("begin at rings of 32 mm with a hole of 12, and have one node on a branch", () => {
    // The outer two at 5 cm, the middle one at 13.
    for (const [o, t] of [[-apart, 0.05], [0, 0.13], [apart, 0.05]] as const) {
      expect(on(from + o + 0.0105, t)).toBeLessThan(0.05);
      expect(on(from + o + 0.0135, t)).toBeGreaterThan(0.95);
      expect(on(from + o + 0.031, t)).toBeGreaterThan(0.95);
      expect(on(from + o + 0.033, t)).toBeLessThan(0.05);
      // The line comes out of the frame, to the ring.
      expect(on(from + o, t - 0.034)).toBe(1);
      expect(on(from + o, -0.015)).toBe(1);
      expect(on(from + o + 0.014, -0.015)).toBeLessThan(0.05);
    }
    const [bx, bt] = [to + apart + 0.11, at + from - to + 0.06 + 0.11];
    expect([on(bx, bt), on(bx + 0.02, bt), on(bx - 0.05, bt - 0.05), on(bx + 0.034, bt)].map(Math.round)).toEqual([0, 1, 1, 0]);
  });

  it("are steel on the wall, with a thread of shade, up over a field and down under a hung one", () => {
    const o: Partial<WallAt> = { code: { rows: 1, tracks: true }, px: 0.0005 };
    // The field has lost its upper motif: its edge is at 5.31 - 0.42 + 0.486 = 5.376.
    const at2 = (x: number, y: number, more: Partial<WallAt> = {}) => wall({ q: [3 + x, y], ...o, ...more });
    const steel = at2(to, 5.376 + 0.75);
    expect(steel.k[0]).toBeCloseTo(2.4, 2);
    expect(steel.out["wearWall"]).toBeCloseTo(0.2, 3);
    expect(steel.bare).toBeCloseTo(0.7, 3);
    expect(steel.out["wearBrick"]).toEqual([0.72, 0.8, 0.9]);
    expect(at2(to, 5.376 + 0.75, { night: 0 }).k[0]).toBeCloseTo(2.4 * 0.62, 2);
    // Its shade 14 mm under a node.
    expect(at2(from + 0.02, 5.376 + 0.13 - 0.034).k[0]! / 1.55).toBeCloseTo(0.45, 2);
    const hung = { code: { rows: 2, tracks: true } };
    // The field of the second storey from 8.31 - 0.906 = 7.404 down.
    expect(at2(to, 7.404 - 0.75, hung).k[0]).toBeCloseTo(2.4, 2);
    expect(at2(to, 6.3, { code: { rows: 1 } }).k[0]).toBeCloseTo(1.55, 3);
    expect(at2(to, 6.3).k[0]).toBeCloseTo(2.4, 2);
    // No brick is bare among them.
    expect(at2(0.45, 5.376 + 0.75, { drawn: { coarse: 1.2 } }).bare).toBe(0);
  });
});

describe("the belt over the shop fronts", () => {
  it("is a field of motifs of 26 cm on a light wall, as long as its mark says", () => {
    const belt = (x: number, y: number, night = 1) => wall({ q: [16 * 3 + 8 + x, 40 + y], meta: [0.125, 0.4 + 0.5 / 256 + 64 * 8], night });
    const plain = (1.4 * 1.55) ** (1.9 / 2.2);
    const face = (x: number, y: number) => belt(x, y).paint[0]! / 0.4 / plain;
    // Five motifs: 0.65 and its frame each way.
    expect(face(0.65 + 0.066 - 0.04, 0)).toBeCloseTo(1.24, 2);
    expect(face(0.65 + 0.066 + 0.01, 0)).toBeCloseTo(1, 2);
    expect(face(0, 0.13 + 0.066 - 0.025)).toBeCloseTo(1.24, 2);
    expect(face(0, 0)).toBeCloseTo(0.7, 2);
    expect(belt(1, 0, 0).paint[0]! / 0.4).toBeCloseTo((1.4 * 1.55 * 0.62) ** (1 / 2.2), 3);
    expect(belt(0, 0).out["wearDeep"]).toBeCloseTo(0.3, 6);
  });
});

describe("the belt from afar", () => {
  /** Its light at p, all of it drawn as from px0 metres to a pixel: five motifs, 0.716 by 0.196. */
  const belt = (p: readonly number[], px0: number, net = 0) => (wear("netBelt", [[...p], 5, UP, [0.001, 0.001], [0.001, 0], [0, 0.001], px0], { drawn: { net } }).value as number[])[0]!;
  const ss = (from: number, to: number, x: number) => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };

  it("loses its ribs all at once, from 6.2 to 8.5 cm to a pixel, and its frame after them, from 7 to 10", () => {
    for (const px0 of [0.05, 0.0615, 0.066, 0.08, 0.0855]) expect(belt([0, 0], px0), `ribs ${px0}`).toBeCloseTo(1 - 0.3 * (1 - ss(0.062, 0.085, px0)), 6);
    // On its left side as on its right.
    expect(belt([-0.4, 0], 0.07)).toBeCloseTo(belt([0.4, 0], 0.07), 9);
    const frame = (px0: number) => (belt([0, 0.196 - 0.025], px0) - 1) / 0.24;
    for (const px0 of [0.0855, 0.092, 0.0985, 0.1005]) expect(frame(px0), `frame ${px0}`).toBeCloseTo(1 - ss(0.07, 0.1, px0), 5);
    expect(frame(0.0695)).toBeCloseTo(1, 5);
  });

  it("has a frame no thinner than 1.3 of a pixel, and no edges on its face from 3.2 cm to a pixel on", () => {
    const wide = (off: number) => belt([0, 0.196 - off], 0.09) > 1.01;
    expect([wide(0.115), wide(0.119)]).toEqual([true, false]);
    // Its upper edge to the light: 1.6 near, the face's 1.24 from afar.
    const edge = (px0: number) => (belt([0, 0.196 - 0.006], px0) - 1.24) / 0.36;
    for (const px0 of [0.018, 0.022, 0.029, 0.033]) expect(edge(px0), String(px0)).toBeCloseTo(1 - ss(0.019, 0.032, px0), 5);
  });

  it("is drawn bolder from 2 to 4.2 cm to a pixel, for the pixels wash it out, and by the pixel of its middle", () => {
    const tone = (px: number, more: Partial<WallAt> = {}) => wall({ q: [16 * 3 + 8, 40], meta: [0.125, 0.4 + 0.5 / 256 + 64 * 8], px, ...more }).k[0]! / 1.55 / 1.4;
    const power = (px: number) => Math.log(tone(px)) / Math.log(0.7) / (2.2 / 1.9);
    for (const px of [0.019, 0.024, 0.036, 0.043]) expect(power(px), String(px)).toBeCloseTo(1 + 1.1 * ss(0.02, 0.042, px), 4);
    // Twice as far from the eye as its middle is, a point has twice the pixel; the belt fades by its middle's.
    expect(tone(0.03, { globals: { cameraPosition: [0, 0, 5], vWorldPos: [0, 0, -5] } })).toBeCloseTo(tone(0.03), 6);
    // From a metre under it, 5 cm up from its middle.
    expect(tone(0.03 * 1.05, { q: [16 * 3 + 8, 40.05], globals: { cameraPosition: [0, -1, 0], vWorldPos: [0, 0.05, 0] } })).toBeCloseTo(tone(0.03), 6);
  });

  it("fades at one go all along itself, seen aslant from either end, by the metres the plan lays on it", () => {
    // A front of the clinic with its belt as the plan lays it: which way along the wall its metres run is told by the mesh.
    const { frames, over } = clinicCell();
    const s = planFronts2077(frames, false, over).sink;
    const v3 = (a: ArrayLike<number>, i: number) => [a[3 * i]!, a[3 * i + 1]!, a[3 * i + 2]!];
    const met = new Set<number>();
    for (let i = 0; i < s.vertexCount; i++) {
      const [m0, m1, n] = [s.uvs2[2 * i]!, s.uvs2[2 * i + 1]!, v3(s.normals, i)];
      if (metaStorey(m0) !== 0 || Math.floor(m1 / WORN_MARK) !== INSERT_MARK.belt || Math.abs(n[1]!) > 0.5) continue;
      const [ax, ay] = [s.uvs[2 * i]! - (Math.floor(s.uvs[2 * i]! / INSERT_UV.step) + 0.5) * INSERT_UV.step, s.uvs[2 * i + 1]! - INSERT_UV.high];
      // Its corners round the same middle, by the mesh alone: the other end of it has the other sign.
      const j = Array.from({ length: s.vertexCount }, (_, k) => k).find((k) => s.uvs2[2 * k] === m0 && s.uvs2[2 * k + 1] === m1 && Math.abs(s.uvs[2 * k]! - s.uvs[2 * i]! + 2 * ax) < 1e-3 && Math.abs(s.uvs[2 * k + 1]! - s.uvs[2 * i + 1]!) < 1e-3);
      if (j === undefined || met.has(m0)) continue;
      met.add(m0);
      const [here, there] = [v3(s.positions, i), v3(s.positions, j)];
      const along = here.map((x, k) => (x - there[k]!) / (2 * ax));
      // The frieze over the clinic's door is the same drawing made smaller.
      if (Math.abs(Math.hypot(...along) - 1) > 0.01) continue;
      const mid = here.map((x, k) => x - along[k]! * ax - (k === 1 ? ay : 0));
      for (const side of [14, -14]) {
        const eye = mid.map((x, k) => x + 6 * n[k]! + side * along[k]! - (k === 1 ? 2.5 : 0));
        // Down where no edge of the frame nor its shade is, on a net with no ribs however wide they blur: those go by the pixel itself.
        const tone = (x: number, y = -0.06) => {
          const pos = mid.map((c, k) => c + along[k]! * x + (k === 1 ? y : 0));
          const px = 0.0043 * Math.hypot(...pos.map((c, k) => c - eye[k]!));
          return wall({ q: [INSERT_UV.step * 3.5 + x, INSERT_UV.high + y], meta: [m0, m1], n, px, drawn: { net: -9 }, globals: { cameraPosition: eye, vWorldPos: pos } }).k[0]!;
        };
        const half = Math.abs(ax) - 0.5;
        for (const x of [-half, -half / 2, half / 2, half]) expect(tone(x), `${m0} ${side} ${x}`).toBeCloseTo(tone(0), 4);
      }
    }
    expect(met.size).toBeGreaterThan(1);
  });

  it("stands 3.8 m over the street for the shop fronts' light, and is turned to the hue those spill, but on the silver house", () => {
    const seen = wall({ q: [16 * 3 + 8, 40], meta: [0.125, 0.4 + 0.5 / 256 + 64 * 8] });
    expect(seen.out["wearLift"]).toBeCloseTo(36.2, 6);
    expect(wall({ q: [3, 7] }).out["wearLift"]).toBe(0);
    const lit = (o: Record<string, number>) => wear("wearLit", [[0.3, 0.3, 0.3], [0.5, 0.5, 0.5], 1], { neon: true, globals: { wearLift: 36.2, wearWall: 1, ...o } }).value as number[];
    const c = lit({});
    expect([c[0]! / c[2]!, c[1]! / c[2]!].map((x) => Number(x.toFixed(4)))).toEqual([1.2, 0.95]);
    const plain = lit({ wearLift: 0 });
    expect(plain[0]! / plain[2]!).toBeCloseTo(1, 6);
    const [silver, wallToo] = [lit({ wearSilver: 1 }), lit({ wearSilver: 1, wearLift: 0 })];
    silver.forEach((x, i) => expect(x).toBeCloseTo(wallToo[i]!, 6));
  });
});

describe("the patterns", () => {
  const SIZE = 256;
  const net = netDepths(SIZE);
  const at = (x: number, y: number): number => net[Math.floor(((y % 4) / 4) * SIZE) * SIZE + Math.floor(((x % 4) / 4) * SIZE)]!;

  it("are the net of Lublin: stars, hearts and rings in turn, ribs of 8.5 hundredths of half a tile", () => {
    const share = net.reduce((s, x) => s + (x > 0.5 ? 1 : 0), 0) / net.length;
    expect(share).toBeCloseTo(0.577, 2);
    expect(RIB).toBe(0.085);
    // The bead in each tile's middle, the ring at their corners, and a gap between the ribs.
    for (const [x, y] of [[1, 1], [3, 1], [1, 3], [3, 3]] as const) expect(at(x + 0.01, y + 0.01), `${x} ${y}`).toBeGreaterThan(0.5);
    // Along the big ring of the last tile: on its line and half a rib off it.
    const ring = (r: number) => at(3 + r * Math.cos(0.55), 3 + r * Math.sin(0.55));
    expect(ring(0.84)).toBeGreaterThan(0.9);
    expect(ring(0.98)).toBeLessThan(0.45);
    expect(Math.min(...net)).toBe(0);
    expect(Math.max(...net)).toBeGreaterThan(0.99);
  });

  it("have the noises and the cracks in their bytes, the same on every run, without a seam", () => {
    const bytes = wearPattern(128);
    expect(bytes).toHaveLength(4 * 128 * 128);
    const mean = [0, 1, 2, 3].map((c) => bytes.reduce((s, x, i) => s + (i % 4 === c ? x : 0), 0) / (128 * 128) / 255);
    expect(mean[0]).toBeCloseTo(0.65, 1);
    expect(mean[1]).toBeCloseTo(0.54, 1);
    // The cracks are thin: a few hundredths of the wall.
    expect(mean[2]).toBeGreaterThan(0.02);
    expect(mean[2]).toBeLessThan(0.06);
    // Five cells to a side: a line across the tile meets six or seven.
    const large = wearPattern(256);
    let met = 0;
    for (let y = 0; y < 256; y++) for (let x = 1; x < 256; x++) if (large[4 * (y * 256 + x) + 2]! > 40 && large[4 * (y * 256 + x - 1) + 2]! <= 40) met++;
    expect(met / 256).toBeGreaterThan(5);
    expect(met / 256).toBeLessThan(9);
    expect(wearPattern(128)).toEqual(bytes);
    const step = (c: number, x0: number, x1: number) => Array.from({ length: 128 }, (_, y) => Math.abs(bytes[4 * (y * 128 + x0) + c]! - bytes[4 * (y * 128 + x1) + c]!)).reduce((s, x) => s + x, 0);
    for (const c of [0, 1]) expect(step(c, 127, 0)).toBeLessThan(2 * step(c, 60, 61));
  });

  it("the frame, the gap and the share of a bay the plan and the shader both read", () => {
    expect(NET_FIELD).toEqual({ least: 0.58, off: 0.75, frame: 0.05, gap: 0.016, share: 0.36, sill: 0.17, head: 0.27 });
  });
});
