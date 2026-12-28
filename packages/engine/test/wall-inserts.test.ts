import { describe, expect, it } from "vitest";
import { INSERT, INSERT_MARK, INSERT_UV, WORN_SPOTS } from "../src/npr/worn-mark";
import { PANEL_ROOM } from "../src/npr/wall-phone";
import { WINDOW_RECT } from "../src/renderer/mapcity/door-slots";
import { seedBin } from "../src/renderer/mapcity/facade-frame";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { fieldPlan, fieldsOn } from "../src/renderer/mapcity/facade2077/fields";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { wornSpots } from "../src/renderer/mapcity/facade2077/spots";
import { wallState } from "../src/renderer/mapcity/facade2077/state";
import { type WallGrid, wallGrid } from "../src/renderer/mapcity/facade2077/window-grid";
import { drainpipes } from "../src/renderer/mapcity/wall-clutter";
import { clinicCell } from "./facade2077-fixture";
import { hexOf } from "./neon-wall";
import { type WallAt, wall, wear } from "./worn-wall";

/** What the shader draws on the electronics of a front of 2077, and where it leaves the plaster off (ADR-0143 P3a-3). */

/** The electronics at a place of their own metres: the metal's light, a colour of its own, a light. */
const read = (kind: keyof typeof INSERT_MARK, x: number, y: number, o: { wide?: boolean; px?: number; night?: number } = {}) => {
  const { out } = wear("wearInsert", [[INSERT_UV.step * 3.5 + x, INSERT_UV.high + (o.wide ? INSERT_UV.wide : 0) + y], INSERT_MARK[kind], 3, o.night ?? 1, o.px ?? 0.0005]);
  return { tone: out["tone"] as number, own: out["own"] as number[], glow: out["wearGlow"] as number[] };
};
const color = (got: readonly number[], hex: string) => hexOf(hex).forEach((c, i) => expect(got[i]).toBeCloseTo(c, 3));

describe("a service panel", () => {
  it("is a plate with a bright edge over it and a dark one under, a seam, a grille and a blank label", () => {
    const tone = (x: number, y: number) => read("panel", x, y).tone;
    const at: readonly (readonly [number, number, number])[] = [
      [0, 0.29, 1.45], [0, -0.29, 0.55], [0.19, 0.25, 1.12], [0.17, 0, 1], [0.178, 0, 0.25],
      // The grille: a slot, the hood over it, the bar between.
      [0, 0.115, 0.2], [0, 0.12, 1.5], [0, 0.128, 0.95],
      [0.112, -0.17, 1.35], [0.16, 0.26, 0.35], [0.169, 0.26, 1],
    ];
    for (const [x, y, k] of at) expect(tone(x, y), `${x}, ${y}`).toBeCloseTo(k, 3);
  });

  it("has a small dark display and three diodes, no other light", () => {
    const light = (x: number, y: number) => read("panel", x, y).glow;
    color(light(-0.055, -0.135), "#123238");
    expect([light(-0.055, -0.135)[3], light(-0.148, -0.135)[3], read("panel", -0.055, -0.135, { night: 0 }).glow[3]]).toEqual([1, 0, 0.75]);
    (["#39ff8a", "#ffb84a", "#ff5a6a"] as const).forEach((hex, i) => {
      color(light(0.075 + 0.037 * i, -0.095), hex);
      expect(light(0.075 + 0.037 * i, -0.095 + 0.013)[3]).toBe(0);
    });
    let [lit, bars] = [0, 0];
    for (let y = -0.2975; y < 0.3; y += 0.005) for (let x = -0.1975; x < 0.2; x += 0.005) {
      const g = light(x, y);
      if (g[3]! > 0.5) lit++;
      if (g[3]! > 0.5 && Math.abs(g[1]! - hexOf("#4fb8b0")[1]) < 0.01) bars++;
    }
    // Of its 0.24 m2 the display is a fourteenth, its bars less.
    expect(lit * 0.005 ** 2).toBeCloseTo(0.16 * 0.11 + 0.001, 3);
    expect(bars).toBeGreaterThan(20);
    expect(bars).toBeLessThan(lit / 2);
  });

  it("laid across has a fan behind its grating, a tall display, two diodes and a row of plugs", () => {
    const at = (x: number, y: number) => read("panel", x, y, { wide: true });
    const tones: readonly (readonly [number, number, number])[] = [
      [-0.13, 0, 1.3], [-0.1, 0.05, 0.2], [-0.1, 0.065, 1.05], [0.008, 0, 0.45], [0.105, 0.145, 0.3],
      [0.075, -0.135, 0.28], [0.1, -0.135, 1], [0.125, -0.135, 0.28], [0, -0.135, 1], [0.29, 0, 1.12], [0, 0.19, 1.45],
    ];
    for (const [x, y, k] of tones) expect(at(x, y).tone, `${x}, ${y}`).toBeCloseTo(k, 3);
    color(at(0.105, 0.09).glow, "#123238");
    color(at(0.225, 0.11).glow, "#ffb84a");
    color(at(0.225, 0.06).glow, "#39ff8a");
    // The line on the display.
    const x = 0.105;
    color(at(x, 0.035 + 0.035 * Math.sin(x * 95)).glow, "#4fb8b0");
  });

  it("loses its small things where a pixel is from 1.4 to 4 cm: a flat grille from afar", () => {
    const slot = (px: number) => read("panel", 0, 0.11, { px }).tone;
    expect(slot(0.0005)).toBeCloseTo(0.2, 3);
    expect(slot(0.01 / 0.72)).toBeLessThan(0.25);
    expect(slot(0.01 / 0.475)).toBeGreaterThan(0.35);
    expect(slot(0.01 / 0.24)).toBeGreaterThan(0.6);
  });
});

describe("a channel and a sensor", () => {
  it("is two rails with a groove, a flap to a storey, its slot and its shade", () => {
    const at: readonly (readonly [number, number, number])[] = [
      [-0.03, 4, 1.18], [0.03, 4, 0.92], [0.052, 4, 0.25], [0, 4, 0.5],
      [0, 4.86 + 0.03, 1.45], [0, 4.74, 0.35], [0.045, 5.035, 0.58], [0, 4.635, 0.275], [0.07, 4.9, 1.624],
      // A storey on the same; in the length with the window lower.
      [0, 7.89, 1.45], [0, 0.95, 1.45],
    ];
    for (const [x, y, k] of at) expect(read("channel", x, y).tone, `${x}, ${y}`).toBeCloseTo(k, 3);
  });

  it("shows its five cables in one window at 2.4 m, under a strap", () => {
    const cable = (x: number, y: number) => read("channel", x, y).own;
    const seen = ["#c23a6a", "#2f8fa8", "#c9a23a", "#8a8fa0", "#7a4ac0"].map((hex, i) => {
      // The dark flank of each, 0.85 of it.
      const c = cable(-0.055 + 0.022 * (i + 0.6), 2.5);
      hexOf(hex).forEach((x, k) => expect(c[k], `${hex} ${k}`).toBeCloseTo(0.85 * x, 3));
      return c[3];
    });
    expect(seen).toEqual([1, 1, 1, 1, 1]);
    [0.16, 0.17, 0.2].forEach((c, i) => expect(cable(0, 2.42)[i]).toBeCloseTo(c, 6));
    expect([cable(0, 2.12)[3], cable(0, 2.13)[3], cable(0, 2.67)[3], cable(0, 2.68)[3], cable(0.0575, 2.4)[3]]).toEqual([0, 1, 1, 0, 0]);
    expect(cable(0, 5.4)[3]).toBe(0);
  });

  it("is a box with a lens, a glint on it and one diode", () => {
    expect([[0.03, 0], [-0.025, 0.039], [0, 0.06], [0, -0.06]].map(([x, y]) => Number(read("sensor", x!, y!).tone.toFixed(2)))).toEqual([1.15, 1.6, 1.67, 0.63]);
    color(read("sensor", -0.025, 0).glow, "#10202c");
    color(read("sensor", -0.036, 0.013).glow, "#8fd8ff");
    color(read("sensor", 0.058, 0.03).glow, "#ffb84a");
    expect([read("sensor", 0.03, 0).glow[3], read("sensor", 0.07, -0.03).glow[3]]).toEqual([0, 0]);
  });

  it("wears the house's metal, a quarter lighter by night and over twice by day, which keeps 0.7 of its hue under the neons", () => {
    const panel = (o: Partial<WallAt> = {}) => wall({ q: [INSERT_UV.step * 3.5 + 0.17, INSERT_UV.high], trim: INSERT_MARK.panel, albedo: [0.2, 0.3, 0.4], ...o });
    expect(panel().k[0]).toBeCloseTo(1.25, 3);
    expect(panel({ night: 0 }).k[0]).toBeCloseTo(2.2, 3);
    expect(panel().bare).toBeCloseTo(0.7, 6);
    expect(panel().out["wearBrick"]).toEqual([0.2, 0.3, 0.4]);
    // A cable's colour is its own.
    const cable = wall({ q: [INSERT_UV.step * 3.5, INSERT_UV.high + 2.42], trim: INSERT_MARK.channel });
    [0.16, 0.17, 0.2].forEach((c, i) => expect(cable.paint[i]).toBeCloseTo(c, 6));
    expect([cable.bare, cable.out["wearTone"]]).toEqual([1, [1, 1, 1]]);
  });
});

/** A front's walls with windows, each with what the shader knows of it. */
const walls = (visit: (at: { id: string; g: WallGrid; pane: readonly [number, number, number, number]; pipe: number; seed: number; state: number; length: number }, c: ReturnType<typeof clinicCell>["fronts"][number], w: ReturnType<typeof clinicCell>["fronts"][number]["f"]["walls"][number]) => void): void => {
  for (const c of clinicCell().fronts) for (const w of c.f.walls) {
    const g = wallGrid(c.f, w);
    if (!g || !isFront(c.f, w)) continue;
    const pipe = drainpipes(c.f).find((p) => p.wall === w);
    visit({ id: c.d.id, g, pane: WINDOW_RECT[c.f.style.window]!, pipe: !pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2, seed: Math.floor(seedBin(c.f.style.seed) * 256), state: wallState(c.f), length: w.length }, c, w);
  }
};

describe("the places without plaster", () => {
  type At = { bays: number; bay: number; ground: number; storey: number; floors: number; pipe: number; seed: number; x0: number; sill: number; head: number };
  const spots = (q: readonly number[], state: number, a: At, ragged = 0.5) => wear("wearSpots", [[...q], ragged, state, a.bays, a.bay, a.ground, a.storey, a.floors, a.pipe, a.seed, a.x0, a.sill, a.head]).value as number;
  const A: At = { bays: 3, bay: 3, ground: 3.75, storey: 3, floors: 3, pipe: 1, seed: 102, x0: 0.9, sill: 0.72, head: 2.4 };

  it("are where the plan keeps the electronics off them, on every wall of the fourteen", () => {
    let n = 0;
    walls(({ id, g, pane, pipe, seed, state, length }, c, w) => {
      const told = wornSpots(c.f, w, g, pane);
      const a: At = { ...g, floors: Math.min(3, g.rows), pipe, seed, x0: pane[0] * g.bay, sill: pane[2] * g.storey, head: pane[3] * g.storey };
      // The shader counts a wall in whole bays, a centimetre a bay off the plan's.
      const slack = Math.abs(length - g.bays * g.bay) + 0.011;
      for (const s of told) {
        const [u, y] = [(s.u0 + s.u1) / 2, (s.y0 + s.y1) / 2];
        expect(spots([u, y], state, a), `${id} ${u.toFixed(2)}`).toBeGreaterThan(0.08);
        for (const [x, v] of [[s.u0 - slack, y], [s.u1 + slack, y], [u, s.y0 - 0.01], [u, s.y1 + 0.01]] as const) {
          const others = told.some((o) => o !== s && x > o.u0 && x < o.u1 && v > o.y0 && v < o.y1);
          if (!others) expect(spots([x, v], state, a), `${id} ${x.toFixed(2)}, ${v.toFixed(2)}`).toBeLessThan(0.001);
        }
        n++;
      }
    });
    expect(n).toBeGreaterThan(30);
  });

  it("are three broad ones in the plan of a bare house, and a fourth along the ledge where it has one storey", () => {
    const { f } = clinicCell().fronts.find((c) => c.d.id === "w67499277")!;
    const w = f.walls.filter((x) => isFront(f, x)).reduce((a, b) => (b.length > a.length ? b : a));
    // A sill high enough for one along the ledge.
    const count = (rows: number) => wornSpots(f, w, { ...wallGrid(f, w)!, rows }, [0.3, 0.7, 0.4, 0.8]).length;
    expect([count(3), count(2), count(1)]).toEqual([3, 3, 4]);
  });

  /** How far each way a place goes from its middle: left, right, down, up. */
  const reach = (u: number, y: number, state: number, a: At = A): number[] => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => {
    let d = 0;
    while (d < 1 && spots([u + dx! * d, y + dy! * d], state, a) > 1e-9) d += 0.005;
    return Number(d.toFixed(3));
  });

  it("are three on a house half worn: by the pipe over the ledge, at that end under the cornice, under a sill at the other", () => {
    expect(reach(0.6, 4.67, 0.5)).toEqual([0.3, 0.3, 0.42, 0.42]);
    expect(reach(0.62, 12.25, 0.5)).toEqual([0.36, 0.36, 0.3, 0.3]);
    expect(reach(6.92, 10.14, 0.5)).toEqual([0.4, 0.4, 0.2, 0.2]);
    // With the pipe at the end the other way round; with none by the house's seed.
    for (const [a, u] of [[{ ...A, pipe: 2 }, 8.4], [{ ...A, pipe: 0, seed: 103 }, 8.6]] as const) expect([reach(u, 4.67, 0.5, a)[0], reach(2.08, 10.14, 0.5, a)[0]]).toEqual([0.3, 0.4]);
    expect(reach(0.4, 4.67, 0.5, { ...A, pipe: 0 })[0]).toBe(0.3);
    // None under the cornice of a house of one storey, whose sill has its own.
    expect(spots([0.62, 6.25], 0.5, { ...A, floors: 1 })).toBeLessThan(0);
    expect(reach(6.92, 4.14, 0.5, { ...A, floors: 1 })[0]).toBe(0.4);
  });

  it("are one small one by the pipe on a kept house, none on a whole one, on a wall under 4 m or on the ground floor", () => {
    expect(reach(0.6, 4.67, 0.25)).toEqual([0.2, 0.2, 0.27, 0.27]);
    expect([0.39, 0.41].map((s) => spots([0.6, 5.05], s, A) > 0)).toEqual([false, true]);
    expect([0.05, 0.07].map((s) => spots([0.6, 4.67], s, A) > 0)).toEqual([false, true]);
    expect(spots([0.6, 4.67], 0.25, { ...A, pipe: 0 })).toBeLessThan(0);
    expect([{ bays: 1, bay: 3.95 }, { bays: 1, bay: 4.05 }].map((o) => spots([0.6, 4.67], 0.5, { ...A, ...o }) > 0)).toEqual([false, true]);
    expect(spots([0.4, 3.5], 0.5, A)).toBe(-9);
  });

  it("have an edge that is ragged by 21 cm each way at the most, on the small ones by 13", () => {
    expect(spots([0.6, 4.67], 0.5, A, 1) - spots([0.6, 4.67], 0.5, A, 0.5)).toBeCloseTo(0.21, 6);
    expect(spots([0.6, 4.67], 0.25, A, 0) - spots([0.6, 4.67], 0.25, A, 0.5)).toBeCloseTo(-0.126, 6);
  });

  it("show brick on a kept wall, and nowhere else, however the noises run; from the vision's state on they lead", () => {
    const bare = (q: readonly [number, number], state: number, coarse = 0.5) => wall({ q, pipe: 1, code: { state }, drawn: { coarse } }).bare;
    expect([bare([0.6, 4.67], 0.5), bare([3, 7], 0.5, 1.2)]).toEqual([1, 0]);
    expect([bare([0.6, 4.67], 1), bare([3, 7], 1, 1.2)]).toEqual([0, 1]);
    expect(bare([3, 7], 0.875, 1.2)).toBe(0);
    // The plan's ovals of them, without the shader's ragged edge, which adds up to half: 0.40 to 1.17 hundredths of a front, 2.2 to 2.6 of the three bare ones, none on a wall under 4 m.
    const [shares, bare3]: [number[], number[]] = [[], []];
    walls(({ id, state, length }, c, w) => {
      const area = wornSpots(c.f, w, wallGrid(c.f, w)!, WINDOW_RECT[c.f.style.window]!).reduce((s, x) => s + (Math.PI / 4) * (x.u1 - x.u0) * (x.y1 - x.y0), 0);
      if (length < WORN_SPOTS.short) expect(area, id).toBe(0);
      else (state > WORN_SPOTS.open ? bare3 : shares).push((100 * area) / (length * (c.f.eave - c.f.b.base)));
      expect(state).toBeGreaterThanOrEqual(0.5);
    });
    expect(shares).toHaveLength(12);
    expect(bare3).toHaveLength(3);
    expect(Math.min(...bare3)).toBeCloseTo(2.15, 1);
    expect(Math.max(...bare3)).toBeCloseTo(2.59, 1);
    expect(Math.min(...shares)).toBeCloseTo(0.4, 1);
    expect(Math.max(...shares)).toBeCloseTo(1.17, 1);
  });

  it("begin at once: a metre of place is 0.6 of the loss, so the edge is no wider than a pixel", () => {
    const [far, near] = [0.004, 0.0005].map((steep) => {
      let [first, last] = [1, 0];
      for (let y = 5; y < 5.2; y += 0.0005) {
        const b = wall({ q: [0.6, y], pipe: 1, code: { state: 0.5 }, steep }).bare;
        if (b > 0.01 && b < 0.99) [first, last] = [Math.min(first, y - 5), Math.max(last, y - 5)];
      }
      return last - first;
    }) as [number, number];
    // By the pixel, never by the loss: that leaps where the places begin.
    expect(far).toBe(near);
    expect(near).toBeLessThan(0.004);
    expect(WORN_SPOTS.whole).toBe(0.99);
  });
});

describe("the panel a phone paints for the box it does not build", () => {
  const PANE = [0.2, 0.24, 0.8, 1];
  const panel = (rows: number, under = false, floors = 3, bays = 3, seed = 0) => wear("phonePanel", [PANE, 3, bays, 3, 3.75, floors, rows, under, seed]).value as number[];

  it("hangs on one of the piers, over a field with its tracks or under a hung one", () => {
    // The pier by the seed.
    expect([0, 1, 2].map((s) => panel(7, false, 3, 3, s)[0])).toEqual([3, 6, 3]);
    // Under the field of the second storey (8.31 - 0.906) by a metre of tracks and half the panel.
    expect(panel(2)[1]).toBeCloseTo(8.31 - 0.906 - 1 - 0.3, 5);
    // 12 cm under the field over it, or 25 under the cornice of a house of one storey.
    expect(panel(7)[1]).toBeCloseTo(8.31 - 0.906 - 0.12 - 0.3, 5);
    expect(panel(7, false, 1)[1]).toBeCloseTo(6.75 + 0.1 - 0.25 - 0.3, 5);
    expect([panel(4, true), panel(0), panel(7, false, 3, 1)]).toEqual([[0, 0], [0, 0], [0, 0]]);
    expect(PANEL_ROOM).toEqual({ long: 1, field: 0.12, cornice: 0.25 });
  });

  it("is on the wall itself there, its plate, its lights and its shade, and on a computer's wall not", () => {
    const o: Partial<WallAt> = { code: { rows: 7 }, lite: true, seed: 0 };
    const y = 8.31 - 0.906 - 0.42;
    const at = (x: number, up: number, more: Partial<WallAt> = {}) => wall({ q: [3 + x, y + up], ...o, ...more });
    const plate = at(0.17, 0);
    expect(plate.k[0]).toBeCloseTo(1.2 * 1.55, 2);
    expect([plate.out["wearWall"], plate.bare]).toEqual([0, 0.7]);
    expect((at(-0.055, -0.135).out["wearGlow"] as number[])[3]).toBe(1);
    expect((at(-0.055, -0.135, { lite: false }).out["wearGlow"] as number[])[3]).toBe(0);
    expect(at(0.22, 0).out["wearWall"]).toBe(1);
    expect(at(0, -0.315, { code: { rows: 7, floors: 3 } }).k[0]).toBeLessThan(0.6 * 1.55);
    // Its tracks up from the field: the middle one.
    expect(at(-0.1, -0.5).k[0]).toBeCloseTo(2.4, 1);
    expect(at(-0.1, -0.5, { lite: false }).out["wearWall"]).toBe(1);
    // Down from a hung field.
    const under = wall({ q: [3 - 0.1, 7.404 - 0.75], ...o, code: { rows: 2 } });
    expect(under.k[0]).toBeCloseTo(2.4, 1);
  });

  it("has room on the phones' walls of the fourteen: over the ledge and off the glass", () => {
    walls(({ id, g, pane, seed }, c) => {
      const { rows, under } = fieldPlan(c.d);
      const fields = fieldsOn(g, c.d, pane);
      const p = wear("phonePanel", [[0.5 - pane[0], pane[2], pane[3], 1], g.bay, g.bays, g.storey, g.ground, Math.min(3, g.rows), rows, under, seed]).value as number[];
      if (p[1] === 0) return;
      expect(p[1]! - INSERT.panel.high, id).toBeGreaterThan(g.ground + 0.2);
      const off = Math.abs(p[0]! - Math.round(p[0]! / g.bay) * g.bay);
      expect(off, id).toBeLessThan(1e-6);
      expect(fields.some((f) => f.at === Math.round(p[0]! / g.bay)), id).toBe(true);
    });
  });
});

describe("the light of the electronics", () => {
  it("is under a ten-thousandth of the front, and with all its mesh lights under a fiftieth", () => {
    // What shines on a panel upright and laid across and on a sensor, m2: the diodes and the lines of the displays, not their dark glass.
    const area = (kind: "panel" | "sensor", [w, h]: readonly [number, number], wide = false): number => {
      let n = 0;
      for (let y = -h + 0.0025; y < h; y += 0.005) for (let x = -w + 0.0025; x < w; x += 0.005) {
        const g = read(kind, x, y, { wide }).glow;
        if (g[3]! > 0.5 && Math.max(...g.slice(0, 3)) > 0.5) n++;
      }
      return n * 0.005 ** 2;
    };
    const { panel, sensor } = INSERT;
    const [upright, across, eye] = [area("panel", [panel.half, panel.high]), area("panel", [panel.high, panel.half], true), area("sensor", [sensor.half, sensor.high])];
    for (const a of [upright, across, eye]) expect(a).toBeGreaterThan(0);
    const { fronts, over } = clinicCell();
    for (const { d, f } of fronts) {
      const { built, sink: s } = planFronts2077([f], false, over);
      let mesh = 0;
      for (let t = 0; t < s.indices.length; t += 3) {
        const [i, j, k] = [s.indices[t]!, s.indices[t + 1]!, s.indices[t + 2]!];
        if (s.colors[4 * i + 3] !== 0) continue;
        const [a, b] = [j, k].map((v) => [0, 1, 2].map((c) => s.positions[3 * v + c]! - s.positions[3 * i + c]!)) as [number[], number[]];
        mesh += Math.hypot(a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!) / 2;
      }
      const blocks = [...built.get(f)!.values()].flat();
      const size = f.walls.filter((w) => isFront(f, w)).reduce((sum, w) => sum + w.length * (f.eave - f.b.base), 0);
      const shown = blocks.reduce((sum, b) => sum + (b.part === "service" ? (b.u1 - b.u0 > b.y1 - b.y0 ? across : upright) : b.part === "sensor" ? eye : 0), 0);
      expect(shown, d.id).toBeGreaterThan(0);
      expect(shown / size, d.id).toBeLessThan(0.0001);
      expect((mesh + shown) / size, d.id).toBeLessThan(0.02);
    }
  });
});
