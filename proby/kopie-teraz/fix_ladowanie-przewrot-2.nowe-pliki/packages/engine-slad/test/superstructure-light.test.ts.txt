import { describe, expect, it } from "vitest";
import { GREEN_STEP, PANES, PANES_GLSL, PANE_LOOK, PANE_MARK, PANE_ROOM, PANE_STEP, SUPER_MARK } from "../src/npr/toon-panes";
import { ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { DRESS_FLAG } from "../src/renderer/mesh-sink";
import { AMBER, CREAM, HONEY, LAMPS, LAMP_COLD, LAMP_WARM, type SuperType, lighter, superColors } from "../src/renderer/mapcity/superstructure/colors";
import { type FaceOptions, type Paint, type Pt, type Rgb, type SuperFrame, normalOf, superFront, superSite } from "../src/renderer/mapcity/superstructure/frame";
import { LAMP_SEED, MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { akwedukt } from "../src/renderer/mapcity/superstructure/types/akwedukt";
import { arkada } from "../src/renderer/mapcity/superstructure/types/arkada";
import { golebnik } from "../src/renderer/mapcity/superstructure/types/golebnik";
import { wodociag } from "../src/renderer/mapcity/superstructure/types/wodociag";
import { jarzmo } from "../src/renderer/mapcity/superstructure/types/jarzmo";
import { kapsuly } from "../src/renderer/mapcity/superstructure/types/kapsuly";
import { warsztat } from "../src/renderer/mapcity/superstructure/types/warsztat";
import { functionText, glslProgram } from "./glsl-functions";
import { built, houses } from "./superstructure-kinds";
import { drawn } from "./superstructure-load";

/** The light and the colours of the superstructures of 2077 (ADR-0143 P3b, P3b-2): what the checks of #2072 found untested (G-2087), and the rooms their panes are told. */

interface Face { readonly part: string; readonly pts: readonly Pt[]; readonly colors: readonly Rgb[]; readonly opt: FaceOptions }
/** The faces and the blooms a type draws near, with their colours. */
const faces = (type: SuperType, front: number, draw: (fr: SuperFrame, m: ReturnType<typeof superColors>) => void) => {
  const m = superColors(type, "#d7b289", "#ff7a2f", "#ffbe6a");
  const [solid, bloom]: [Face[], Face[]] = [[], []];
  drawn(front, "full", (fr) => {
    let part = "";
    const [setPart, fan, shine] = [fr.part.bind(fr), fr.fan.bind(fr), fr.bloom.bind(fr)];
    fr.part = (kind: string) => ((part = kind), setPart(kind));
    fr.fan = (pts: readonly Pt[], paint: Paint, opt: FaceOptions = {}) => {
      solid.push({ part, pts, colors: pts.map((p) => (typeof paint === "function" ? paint(p) : paint)), opt });
      fan(pts, paint, opt);
    };
    fr.bloom = (pts, color, strengths, lamp) => {
      bloom.push({ part, pts, colors: strengths.map((s) => color.map((x) => x * s) as unknown as Rgb), opt: {} });
      shine(pts, color, strengths, lamp);
    };
    draw(fr, m);
  });
  return { m, solid, bloom };
};
const near = (c: Rgb, want: Rgb, times = 1): void => c.forEach((x, k) => expect(x).toBeCloseTo(Math.min(1, want[k]! * times), 6));
const sum = (c: Rgb): number => c[0] + c[1] + c[2];

const yoke = () => faces("jarzmo", 10.6, (fr, m) => jarzmo.draw(fr, m, { rise: 18, bay: 2.9, depth: 10.5 }));

/** The pane's own numbers back: its room, whether its lamps are on, how far its walls and its floor are. */
const told = (f: Face) => {
  const code = Math.round((f.opt.meta![1] - PANE_MARK) / 64);
  const room = Math.round(f.opt.alpha! * 262144);
  const green = ((code >> 6) & 7) === PANE_ROOM.green;
  const left = (room >> 10) * PANE_STEP.side + (green ? ((f.opt.meta![0] >> 8) & 1) * GREEN_STEP.side : 0);
  return { lit: ((code >> 5) & 1) === 1, room: (code >> 6) & 7, seed: code & 31, left, right: green ? (code & 31) * GREEN_STEP.wide - left : ((room >> 4) & 63) * PANE_STEP.side, under: (room & 15) * PANE_STEP.under };
};
const panesOf = (solid: readonly Face[]): readonly Face[] => solid.filter((f) => (f.opt.meta?.[1] ?? 0) >= PANE_MARK);

describe("the light of the superstructures of 2077", () => {
  it("lets the aqueduct's walls take more of the sky the higher they are: their own colour over the arches, a quarter more from the cornice up", () => {
    const { m, solid } = faces("akwedukt", 21.3, (fr, c) => akwedukt.draw(fr, c, { rise: 18, bay: 2.9, depth: 8, span: [0.6, 20.7] }));
    const walls = solid.filter((f) => f.part === "wall" && !f.opt.meta);
    const all = walls.flatMap((f) => f.pts.map((p, i) => ({ v: p[1], c: f.colors[i]! })));
    // Eighteen metres of rise: the arches carry the hall at two fifths of it, its cornice is four metres under the top.
    const [low, high] = [all.filter((x) => Math.abs(x.v - 7.2) < 1e-6), all.filter((x) => x.v > 14 - 1e-6)];
    expect(low.length).toBeGreaterThan(3);
    expect(high.length).toBeGreaterThan(3);
    for (const { c } of low) near(c, m.skin, 1);
    for (const { c } of high) near(c, m.skin, 1.25);
  });

  it("lights the thickness of the aqueduct's outer arches from the hall behind them, all the way round, and sets a surround on them lighter than the wall", () => {
    const { m, solid, bloom } = faces("akwedukt", 21.3, (fr, c) => akwedukt.draw(fr, c, { rise: 18, bay: 2.9, depth: 8, span: [0.6, 20.7] }));
    for (const s of [-1, 1]) {
      const mine = (f: Face) => f.pts.every((p) => s * (p[0] - 10.65) > 3);
      // The strips on the arch's inside run in from the front to the glass, a metre and a half.
      const strips = bloom.filter((f) => mine(f) && f.pts.length === 4 && Math.min(...f.pts.map((p) => p[1])) > 0.2 && Math.max(...f.pts.map((p) => p[2])) - Math.min(...f.pts.map((p) => p[2])) > 1.2);
      expect(strips).toHaveLength(10);
      const xs = strips.flatMap((f) => f.pts.map((p) => p[0]));
      const [mid, foot] = [(Math.min(...xs) + Math.max(...xs)) / 2, 0.3];
      for (const f of strips) {
        const n = normalOf(f.pts)!;
        const at = [0, 1].map((k) => f.pts.reduce((sum2, p) => sum2 + p[k]! / 4, 0)) as [number, number];
        // Each looks into the opening, or the card would not draw it at all.
        expect(n[0] * (mid - at[0]) + n[1] * (3 - at[1]), at.join()).toBeGreaterThan(0);
        // Bright by the glass, nothing left at the street.
        f.pts.forEach((p, i) => expect(Math.max(...f.colors[i]!)).toBeCloseTo(p[2] < -4 ? 0.5 : 0, 6));
      }
      expect(Math.min(...strips.flatMap((f) => f.pts.map((p) => p[1])))).toBeCloseTo(foot, 9);
      const ring = solid.filter((f) => mine(f) && f.part === "surround");
      expect(ring).toHaveLength(8);
      for (const f of ring) for (const c of f.colors) near(c, m.trim);
      const [inner, outer] = [Math.min, Math.max].map((pick) => pick(...ring.flatMap((f) => f.pts.map((p) => Math.abs(p[0] - mid))).filter((d) => d > 2)));
      expect(outer! - inner!).toBeGreaterThan(0.2);
      const crown = ring.flatMap((f) => f.pts.filter((p) => Math.abs(p[0] - mid) < 1e-6).map((p) => p[1]));
      expect(Math.max(...crown) - Math.min(...crown)).toBeCloseTo(0.26, 9);
      for (const f of ring) for (const p of f.pts) expect(p[2]).toBeCloseTo(-2.97, 9);
    }
    // The middle arch has its neon, and stays dark for the carp.
    expect(solid.filter((f) => f.part === "surround")).toHaveLength(16);
  });

  it("rails the galleries, the conservatory and the pigeon house with wrought iron, all but black, with no light of its own", () => {
    for (const { type, own } of [
      { type: "arkada", own: faces("arkada", 9.3, (fr, m) => arkada.draw(fr, m, { rise: 9, bay: 3.1, depth: 7.7 })) },
      { type: "golebnik", own: faces("golebnik", 7.26, (fr, m) => golebnik.draw(fr, m, { rise: 6, bay: 2.9, depth: 7 })) },
    ] as const) {
      const rails = own.solid.filter((f) => f.part === "railing");
      // The gallery's bars, two between its posts; before the conservatory's panes posts alone, for the shader draws the pickets there.
      const thin = rails.filter((f) => f.pts.length === 4 && Math.abs(f.pts[0]![0] - f.pts[1]![0]) > 0.03 && Math.abs(f.pts[0]![0] - f.pts[1]![0]) < 0.04 && Math.abs(f.pts[2]![1] - f.pts[1]![1]) > 0.8);
      expect(thin.length > 0, type).toBe(true);
      if (type === "arkada") expect(Math.max(...thin.map((f) => f.pts[0]![1])), type).toBeLessThan(2);
      expect(rails.length, type).toBeGreaterThan(30);
      for (const f of rails) {
        expect(Math.max(...f.colors.flat()), type).toBeLessThan(0.05);
        expect(f.opt.glow ?? 0, type).toBe(0);
      }
    }
  });

  it("sets a keystone of the surrounds' lilac over every arch of an arcade, not of the pilasters' steel", () => {
    const { m, solid } = faces("arkada", 9.3, (fr, c) => arkada.draw(fr, c, { rise: 6, bay: 3.1, depth: 8 }));
    const stones = solid.filter((f) => f.part === "arch");
    expect(stones).toHaveLength(4 * 4);
    for (const f of stones) for (const c of f.colors) near(c, m.trim);
    expect(sum(m.trim) / sum(m.steel)).not.toBeCloseTo(1, 1);
  });

  it("draws every top edge and every arch's surround in a cold lilac of twice its wall's light", () => {
    const luma = (c: Rgb) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    for (const { d, f } of houses()) for (const plaster of ["#d7b289", "#8a8a90"]) {
      const m = superColors(d.type, plaster, "#ff7a2f", "#ffbe6a");
      expect(luma(m.trim) / luma(m.skin), d.id).toBeCloseTo(2, 9);
      expect(m.trim[2] / m.trim[0]).toBeGreaterThan(1.2);
      expect(m.trim[0]).toBeGreaterThan(m.trim[1]);
      // The highest cornice of the front is of it: the line the crown is read by.
      if (plaster !== "#d7b289" || !["arkada", "golebnik", "warsztat", "akwedukt", "nawis", "jarzmo"].includes(d.type)) continue;
      const own = faces(d.type, superSite(f)!.length, (fr, c) => d.draw(fr, c, f.b.rise!, 2.9));
      const edges = own.solid.filter((x) => x.part === "cornice");
      const top = Math.max(...edges.filter((x) => !(x.opt.glow ?? 0)).flatMap((x) => x.pts.map((p) => p[1])));
      const highest = edges.filter((x) => Math.max(...x.pts.map((p) => p[1])) > top - 0.01);
      expect(highest.length, d.id).toBeGreaterThan(0);
      for (const x of highest) near(x.colors[0]!, own.m.trim);
    }
  });

  it("turns every patch of light to who can see it: with the face it lies on, up from a roof, out to the street", () => {
    const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const less = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a: Pt, b: Pt): Pt => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const inside = (c: Pt, f: readonly Pt[], n: Pt): boolean => f.every((a, i) => dot(cross(less(f[(i + 1) % f.length]!, a), less(c, a)), n) > -1e-6);
    let [lying, open] = [0, 0];
    for (const h of houses()) {
      const { solid, bloom } = faces(h.d.type, superSite(h.f)!.length, (fr, m) => h.d.draw(fr, m, h.f.b.rise!, 2.9));
      const backed = solid.map((f) => ({ pts: f.pts, n: normalOf(f.pts)! })).filter((f) => f.n);
      expect(bloom.length > 0, h.d.id).toBe(h.d.type !== "kapsuly");
      for (const { pts } of bloom) {
        const n = normalOf(pts)!;
        const c = [0, 1, 2].map((k) => pts.reduce((sum2, q) => sum2 + q[k]! / pts.length, 0)) as unknown as Pt;
        // The nearest face it lies on, up to a hand and a half off it.
        const under = backed.map((f) => ({ ...f, turn: dot(f.n, n), off: dot(less(c, f.pts[0]!), f.n) })).filter((f) => Math.abs(f.turn) > 0.95 && f.off > -1e-6 && f.off < 0.35 && inside(c, f.pts, f.n)).sort((a, b) => a.off - b.off)[0];
        if (under) lying++;
        else open++;
        if (under) expect(under.turn, `${h.d.id} ${c.map((x) => x.toFixed(1)).join()}`).toBeGreaterThan(0);
        else expect(n[1] + Math.max(0, n[2]) + (Math.abs(n[0]) > 0.9 ? 1 : 0), `${h.d.id} ${c.map((x) => x.toFixed(1)).join()}`).toBeGreaterThan(0.5);
      }
    }
    expect(lying).toBeGreaterThan(80);
    expect(open).toBeGreaterThan(20);
  });

  it("tells the light of lamps and lit windows from a tube's, for it stays warm where a tube turns to its district's neon", () => {
    const hue = (c: readonly number[]): readonly number[] => c.map((x) => x / Math.max(...c));
    const isLamp = (c: readonly number[]): boolean => LAMPS.some((l) => hue(l).every((x, k) => Math.abs(x - hue(c)[k]!) < 1e-3));
    // The rooms' three and the lamps' two; the cold one under Jarzmo's yoke turned violet with its district's tubes.
    expect(LAMPS).toEqual([CREAM, HONEY, AMBER, LAMP_COLD, LAMP_WARM]);
    const count = { lamp: 0, tube: 0 };
    for (const h of houses()) {
      const { colors, uvs2 } = built(h, "full").signs;
      for (let v = 0; v < uvs2.length / 2; v++) {
        const c = colors.slice(v * 4, v * 4 + 3);
        if (uvs2[v * 2 + 1] !== MAP_SIGN_KIND.tube || Math.max(...c) < 0.05) continue;
        expect(uvs2[v * 2], `${h.d.id} ${c.join()}`).toBe(isLamp(c) ? LAMP_SEED : 0);
        count[isLamp(c) ? "lamp" : "tube"]++;
      }
    }
    expect(count.lamp).toBeGreaterThan(60);
    expect(count.tube).toBeGreaterThan(20);
  });

  it("paints the council's drum half as light again as its steel, for its side looks down out of the sky's light", () => {
    const { m, solid } = faces("akwedukt", 21.3, (fr, c) => akwedukt.draw(fr, c, { rise: 18, bay: 2.9, depth: 8, span: [0.6, 20.7] }));
    const drum = solid.filter((f) => f.part === "council lantern" && Math.max(...f.pts.map((p) => p[2])) - Math.min(...f.pts.map((p) => p[2])) > 3.5 && f.pts.length === 4).slice(0, 16);
    expect(drum).toHaveLength(16);
    const paint = m.skin.map((x, k) => x * 0.4 + m.steel[k]! * 0.6) as unknown as Rgb;
    for (const f of drum) near(f.colors[0]!, paint, 1.5);
  });

  it("lets the aqueduct's line light the middle of its piers and nothing at their edges", () => {
    const { m, bloom } = faces("akwedukt", 21.3, (fr, c) => akwedukt.draw(fr, c, { rise: 18, bay: 2.9, depth: 8, span: [0.6, 20.7] }));
    const patches = bloom.filter((f) => f.colors.some((c) => sum(c) > 0 && c.every((x, k) => Math.abs(x / Math.max(...c) - m.accent[k]! / Math.max(...m.accent)) < 1e-6)) && f.pts.every((p) => p[2] === f.pts[0]![2] && p[1] < 7) && Math.max(...f.pts.map((p) => p[1])) - Math.min(...f.pts.map((p) => p[1])) > 4);
    // Two halves on each of the four piers, a metre wide.
    expect(patches).toHaveLength(8);
    for (const f of patches) {
      const lit = f.pts.filter((_, i) => sum(f.colors[i]!) > 0);
      expect(lit).toHaveLength(1);
      expect(f.colors[f.pts.indexOf(lit[0]!)]![0]).toBeCloseTo(m.accent[0] * 0.32, 6);
      // The bright corner opposite the first, so that both triangles of a half take its light.
      expect(f.pts.indexOf(lit[0]!)).toBe(2);
      expect(lit[0]![1]).toBe(Math.max(...f.pts.map((p) => p[1])));
      const across = f.pts.map((p) => Math.abs(p[0] - lit[0]![0]));
      expect(Math.max(...across)).toBeCloseTo(0.5, 6);
    }
    const mids = [...new Set(patches.map((f) => f.pts[2]![0].toFixed(3)))];
    expect(mids).toHaveLength(4);
  });

  it("lays a lamp's patch on the underside it hangs from: bright in its middle, nothing at its rim, as wide as it is told", () => {
    const { bloom } = yoke();
    const under = bloom.filter((f) => f.pts.length === 3 && f.pts.every((p) => p[1] > 3));
    const middle = under[0]!.pts[0]!;
    const own = under.filter((f) => Math.hypot(...f.pts[0]!.map((x, k) => x - middle[k]!)) < 1e-6);
    expect(own).toHaveLength(10);
    for (const f of own) {
      expect(Math.max(...f.colors[0]!)).toBeGreaterThan(0.55);
      expect(Math.max(...f.colors[0]!)).toBeLessThan(0.62);
      expect([sum(f.colors[1]!), sum(f.colors[2]!)]).toEqual([0, 0]);
    }
    const reach = (k: 0 | 2) => Math.max(...own.flatMap((f) => f.pts.map((p) => Math.abs(p[k] - middle[k]))));
    expect(reach(0)).toBeCloseTo(1.4, 6);
    expect(reach(2)).toBeGreaterThan(1.1);
    expect(reach(2)).toBeLessThanOrEqual(1.2);
  });

  it("hangs the yoke's block on rods a third lighter than the girders they come from", () => {
    const { m, solid } = yoke();
    for (const [part, want] of [["rod", lighter(m.steel)], ["yoke girder", m.steel], ["cross girder", m.steel]] as const) {
      const of = solid.filter((f) => f.part === part);
      expect(of.length, part).toBeGreaterThan(3);
      for (const f of of) for (const c of f.colors) near(c, want);
    }
    expect(sum(lighter(m.steel)) / sum(m.steel)).toBeCloseTo(1.35, 6);
  });

  it("sleeps behind the yoke's windows but for three, each a home of its own with its sill, a rib between two bays", () => {
    const { solid } = yoke();
    const panes = panesOf(solid);
    expect(panes.length).toBeGreaterThan(8);
    const on = panes.filter((f) => told(f).lit);
    expect(on.map((f) => [f.part, told(f).room])).toEqual(on.map(() => ["flat", PANE_ROOM.home]));
    // Three of them, on three floors.
    expect(on).toHaveLength(3);
    expect(new Set(on.map((f) => Math.floor(f.pts[0]![1] / 2.75))).size).toBe(3);
    for (const f of panes.filter((x) => !on.includes(x))) {
      expect(told(f).room).toBe(PANE_ROOM.home);
      // What the street shows of a room whose lamps are out: a dim warm grey, not self-lit.
      near(f.colors[0]!, [0.847059, 0.705882, 0.54902], 0.8);
      expect(f.opt.glow).toBeUndefined();
    }
    expect(new Set(panes.map((f) => told(f).seed)).size).toBeGreaterThan(5);
    const count = (part: string) => solid.filter((f) => f.part === part).length;
    // A sill right under a window, but where a cooler hangs.
    const sills = solid.filter((f) => f.part === "sill");
    const silled = panes.filter((f) => sills.some((s) => Math.abs(Math.max(...s.pts.map((p) => p[1])) - f.pts[0]![1]) < 0.02 && Math.min(...s.pts.map((p) => p[0])) <= f.pts[0]![0] && Math.max(...s.pts.map((p) => p[0])) >= f.pts[1]![0]));
    expect(silled.length).toBeGreaterThanOrEqual(panes.length * 0.6);
    expect(count("pilaster")).toBeGreaterThan(0);
  });

  it("burns no capsule in the lowest row, right behind the crown's vases", () => {
    for (const [storeys, open] of [[2, 1], [3, -1], [4, 1], [6, -1], [6, 1]] as const) {
      const { solid } = faces("kapsuly", 8.7, (fr, m) => kapsuly.draw(fr, m, { rise: storeys * 3, bay: 2.9, depth: 9, open }));
      const drums = panesOf(solid).filter((f) => told(f).room === PANE_ROOM.capsule);
      const lit = drums.filter((f) => told(f).lit);
      const foot = (f: Face) => Math.min(...f.pts.map((p) => p[1]));
      expect(lit.length, `${storeys}`).toBeGreaterThan(0);
      const lowest = Math.min(...drums.map(foot));
      if (storeys > 2) for (const f of lit) expect(foot(f), `${storeys} ${open}`).toBeGreaterThan(lowest + 1);
    }
  });
});

/** The panes' shader, for what it makes of what they are told. */
const glsl = glslProgram(["float hash(", "float vnoise(", "float gridLine("].map((x) => functionText(TOON_FRAGMENT, x)).join("\n") + ROOMS_GLSL + PANES_GLSL, [PANES]);

describe("the rooms the panes are told", () => {
  /** Where a pane's room ends along `k` (0 the front, 2 a side's way in), and its floor. */
  const walls = (f: Face, k: 0 | 2) => {
    const t = told(f);
    const [lo, hi] = [Math.min(...f.pts.map((p) => p[k])), Math.max(...f.pts.map((p) => p[k]))];
    // Left as one stands before it: the first corner's side.
    const out = f.pts[1]![k] - f.pts[0]![k] > 0 ? 1 : -1;
    const mid = (lo + hi) / 2;
    return { a: Math.min(mid - out * t.left, mid + out * t.right), b: Math.max(mid - out * t.left, mid + out * t.right), floor: Math.min(...f.pts.map((p) => p[1])) - t.under };
  };

  it("are one hall behind all of a workshop's fields, wall to wall, on one floor", () => {
    const { solid } = faces("warsztat", 13, (fr, m) => warsztat.draw(fr, m, { rise: 6, bay: 2.9, depth: 9 }));
    const hall = panesOf(solid).filter((f) => f.part === "hall");
    expect(hall.length).toBeGreaterThan(3);
    for (const f of hall) {
      const { a, b, floor } = walls(f, 0);
      expect(Math.abs(a - 0.5)).toBeLessThanOrEqual(PANE_STEP.side / 2 + 1e-6);
      expect(Math.abs(b - 12.5)).toBeLessThanOrEqual(PANE_STEP.side / 2 + 1e-6);
      expect(Math.abs(floor - 0.7)).toBeLessThanOrEqual(PANE_STEP.under / 2 + 1e-6);
      expect(told(f)).toMatchObject({ lit: true, room: PANE_ROOM.works });
    }
    // The dark windows of its sides look along the same hall: from its back to its front.
    const sides = panesOf(solid).filter((f) => f.part === "dark pane" && Math.abs(f.pts[0]![0] - f.pts[1]![0]) < 1e-6);
    expect(sides.length).toBeGreaterThan(1);
    for (const f of sides) {
      const { a, b } = walls(f, 2);
      expect(Math.abs(a + 9)).toBeLessThanOrEqual(PANE_STEP.side / 2 + 1e-6);
      expect(Math.abs(b + 1.4)).toBeLessThanOrEqual(PANE_STEP.side / 2 + 1e-6);
    }
  });

  it("are told on a phone too: every lit house's panes are holes with rooms there, no flat light", () => {
    for (const h of houses()) {
      const [near, phone] = (["full", "medium"] as const).map((level) => {
        const { solid } = built(h, level);
        return Array.from({ length: solid.vertexCount }, (_, v) => solid.uvs2[v * 2 + 1]!).filter((y) => y >= PANE_MARK).length;
      }) as [number, number];
      expect(near, h.d.id).toBeGreaterThan(0);
      if (built(h, "medium").ledger.panes.length) expect(phone, h.d.id).toBeGreaterThan(0);
    }
  });

  it("go three quarters of a metre past a pane whose type says nothing of its room, the floor half a metre under it", () => {
    const { solid } = faces("akwedukt", 21.3, (fr, c) => akwedukt.draw(fr, c, { rise: 18, bay: 2.9, depth: 8, span: [0.6, 20.7] }));
    const slits = panesOf(solid).filter((f) => told(f).room === PANE_ROOM.shaft);
    expect(slits.length).toBeGreaterThan(6);
    for (const f of slits) {
      const t = told(f);
      const half = Math.max(Math.abs(f.pts[1]![0] - f.pts[0]![0]), Math.abs(f.pts[1]![2] - f.pts[0]![2])) / 2;
      expect(Math.abs(t.left - half - 0.75)).toBeLessThanOrEqual(PANE_STEP.side / 2 + 1e-6);
      expect(t.right).toBe(t.left);
      expect(Math.abs(t.under - 0.5)).toBeLessThanOrEqual(PANE_STEP.under / 2 + 1e-6);
    }
  });

  it("are two portholes in each of the waterworks' tanks, on two staves by the gauge and between the hoops, flat on the tank", () => {
    const { solid } = faces("wodociag", 17.9, (fr, m) => wodociag.draw(fr, m, { rise: 13.5, bay: 2.9, depth: 8 }));
    const holes = panesOf(solid);
    const hoops = solid.filter((f) => f.part === "hoop").map((f) => [Math.min(...f.pts.map((p) => p[1])), Math.max(...f.pts.map((p) => p[1]))] as const);
    const levels = [...new Set(hoops.map(([a]) => a.toFixed(3)))].map(Number).sort((a, b) => a - b);
    const tanks = hoops.length / 14 / levels.length;
    expect(tanks).toBeGreaterThan(1);
    expect(holes).toHaveLength(tanks * 2);
    // A hoop every metre and three quarters, give or take a quarter.
    levels.slice(1).forEach((v, i) => expect(Math.abs(v - levels[i]! - 1.75), `${v}`).toBeLessThan(0.3));
    for (const f of holes) {
      expect([told(f).lit, told(f).room, f.part]).toEqual([true, PANE_ROOM.works, "porthole"]);
      const vs = f.pts.map((p) => p[1]);
      for (const [a, b] of hoops) expect(b < Math.min(...vs) || a > Math.max(...vs)).toBe(true);
      // Seen from the street, clear of the gauge and three centimetres off its stave.
      const staves = solid.filter((g) => g.part === "great tank" && g.pts.length === 4 && Math.abs(g.pts[0]![1] - g.pts[1]![1]) < 1e-6 && Math.abs(g.pts[0]![0] - g.pts[3]![0]) < 1e-6);
      const off = staves.map((g) => {
        const [a, b] = [g.pts[0]!, g.pts[1]!];
        const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
        const n = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
        const ds = f.pts.map((p) => (p[0] - a[0]) * n[0]! + (p[2] - a[2]) * n[1]!);
        const along = f.pts.map((p) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[2]) * (b[2] - a[2])) / l / l);
        return n[1]! > 0 && Math.min(...along) >= 0 && Math.max(...along) <= 1 ? Math.max(...ds.map((d) => Math.abs(d - 0.03))) : Infinity;
      });
      expect(Math.min(...off)).toBeLessThan(1e-6);
    }
  });

  it("mark every painted face for the light of its own, and lay plates on the walls and the tanks alone", () => {
    for (const h of houses()) for (const level of ["full", "medium", "far"] as const) {
      const { solid } = built(h, level);
      const alphas = new Set(Array.from({ length: solid.vertexCount }, (_, v) => v).filter((v) => solid.uvs2[v * 2 + 1]! < PANE_MARK).map((v) => solid.colors[v * 4 + 3]!));
      expect([...alphas].sort(), `${h.d.id} ${level}`).toEqual(alphas.size > 1 ? [DRESS_FLAG.lit, SUPER_MARK] : [SUPER_MARK]);
    }
    const plates = (type: SuperType) => {
      const { solid } = built(houses().find(({ d }) => d.type === type)!, "full");
      return Array.from({ length: solid.vertexCount }, (_, v) => v).filter((v) => solid.uvs2[v * 2]! > 0.25 && solid.uvs2[v * 2]! < 0.75 && solid.uvs2[v * 2 + 1]! < PANE_MARK).length;
    };
    // Two tanks of fourteen staves, four corners each, their lids as many and a hatch of eight sides and its cover: no other part of the waterworks is a wall.
    expect(plates("wodociag")).toBe(2 * (2 * 14 * 4 + 8 * 4 + 8));
    expect(plates("jarzmo")).toBeGreaterThan(20);
  });

  it("are one greenhouse behind all of the conservatory's glass, as wide as it and as deep", () => {
    const { solid } = faces("arkada", 9.3, (fr, m) => arkada.draw(fr, m, { rise: 9, bay: 2.9, depth: 7.7 }));
    const glass = panesOf(solid).filter((f) => told(f).room === PANE_ROOM.green);
    const front = glass.filter((f) => Math.abs(f.pts[0]![0] - f.pts[1]![0]) > 0.5);
    expect(front).toHaveLength(6 * 6);
    // The balustrade's pickets stand before the lowest row of the front alone.
    const fenced = (f: Face) => ((Math.round((f.opt.meta![1] - PANE_MARK) / 64) >> 15) & 1) === 1;
    expect(glass.filter(fenced)).toEqual(front.slice(0, 6));
    for (const f of front) {
      const { a, b } = walls(f, 0);
      // One width through all of them and each to five centimetres in its place, or whoever stands behind a rib is seen twice, once in the pane on either side of it.
      expect(b - a).toBeCloseTo(5.6, 9);
      expect(Math.abs(a - 1.85)).toBeLessThanOrEqual(GREEN_STEP.side / 2 + 1e-6);
    }
  });

  it("stand between ribs of 2.8 cm, every third one of 5.5, and glow gold at both ends of the conservatory", () => {
    const { solid } = faces("arkada", 9.3, (fr, m) => arkada.draw(fr, m, { rise: 9, bay: 2.9, depth: 7.7 }));
    const glass = panesOf(solid).filter((f) => told(f).room === PANE_ROOM.green);
    const front = glass.filter((f) => Math.abs(f.pts[0]![0] - f.pts[1]![0]) > 0.5);
    for (let i = 0; i < 6; i++) {
      const row = front.slice(i * 6, i * 6 + 6).map((f) => [Math.min(...f.pts.map((p) => p[0])), Math.max(...f.pts.map((p) => p[0]))] as const);
      const ribs = row.slice(1).map(([a], j) => a - row[j]![1]);
      [0.028, 0.028, 0.055, 0.028, 0.028].forEach((wide, j) => expect(ribs[j]!, `${i} ${j}`).toBeCloseTo(wide, 9));
      // From row to row four centimetres, whatever the row's height.
      const [foot, top] = [front[i * 6]!.pts[1]!, front[i * 6]!.pts[2]!];
      if (i < 5) {
        const next = front[(i + 1) * 6]!.pts[1]!;
        expect(Math.hypot(next[1] - top[1], next[2] - top[2]), `${i}`).toBeGreaterThan(0.03);
        expect(Math.hypot(next[1] - top[1], next[2] - top[2]), `${i}`).toBeLessThan(0.06);
      }
      expect(Math.hypot(top[1] - foot[1], top[2] - foot[2])).toBeGreaterThan(0.8);
    }
    // Nobody left a pane unwashed in the lowest row, where the hall is read; of its six one is pink.
    for (const f of front.slice(0, 6)) expect(sum(f.colors[0]!)).toBeGreaterThan(1.4);
    expect(front.slice(0, 6).filter((f) => f.colors[0]![2] > f.colors[0]![1] * 1.5)).toHaveLength(1);
    for (const s of [-1, 1]) {
      const end = glass.filter((f) => !front.includes(f) && s * (f.pts[0]![0] - 4.65) > 0);
      expect(end.map((f) => told(f).lit)).toEqual([true, true, true, true]);
      near(end[2]!.colors[0]!, HONEY, 0.5);
      near(end[0]!.colors[0]!, AMBER, 0.8);
      near(end[1]!.colors[0]!, CREAM, 0.8);
      near(end[3]!.colors[0]!, AMBER, 0.8);
    }
  });

  it("fill the conservatory's gables with a fan of bars in a round arch, in a frame a hand and a half wide at most", () => {
    const { solid } = faces("arkada", 9.3, (fr, m) => arkada.draw(fr, m, { rise: 9, bay: 3.1, depth: 7.7 }));
    const fans = panesOf(solid).filter((f) => told(f).room === PANE_ROOM.green && f.pts.length > 4);
    expect(fans).toHaveLength(2);
    const shell = solid.filter((f) => f.part === "shell" && f.pts.length > 4);
    for (const [i, f] of fans.entries()) {
      // Ten cuts of its arc, as many as the vault's own.
      expect(f.pts).toHaveLength(2 + 11);
      const [foot, top] = [Math.min(...f.pts.map((p) => p[1])), Math.max(...f.pts.map((p) => p[1]))];
      const half = (Math.max(...f.pts.map((p) => p[2])) - Math.min(...f.pts.map((p) => p[2]))) / 2;
      // Every corner of the arc is so near to the gable's own outline, and inside it.
      const outline = shell[i]!.pts;
      for (const p of f.pts) {
        const off = Math.min(...outline.map((a, k) => {
          const b = outline[(k + 1) % outline.length]!;
          const [dy, dz] = [b[1] - a[1], b[2] - a[2]];
          const t = Math.max(0, Math.min(1, ((p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / (dy * dy + dz * dz)));
          return Math.hypot(p[1] - a[1] - dy * t, p[2] - a[2] - dz * t);
        }));
        expect(off, `${p.join()}`).toBeGreaterThan(0.05);
        expect(off, `${p.join()}`).toBeLessThan(0.23);
      }
      // What the shader makes of it: straight in at 0.45 of the arch's radius the spokes stand every thirty degrees, the glass between them.
      const seen = (deg: number, at = 0.45): number => {
        const [x, y] = [Math.cos((deg * Math.PI) / 180) * half * at, top - foot - half + Math.sin((deg * Math.PI) / 180) * half * at];
        const c = glsl.call("superPane", [[x, y], [...f.opt.meta!], [...f.colors[0]!, f.opt.alpha!], [0.075, 0.075, 0.1], [0, 0, 1], [0, 0, 1], [1, 0, 0], 8, 1], { fogColor: [0.08, 0.11, 0.15] }).value as unknown as Rgb;
        return sum(c);
      };
      for (const deg of [30, 60, 90, 120, 150]) expect(seen(deg), `${deg}`).toBeLessThan(0.3);
      for (const deg of [45, 75, 105, 135]) expect(seen(deg), `${deg}`).toBeGreaterThan(0.8);
      // Two arcs across them.
      for (const at of [0.3, 0.66]) expect(seen(75, at), `${at}`).toBeLessThan(0.3);
    }
  });

  it("have a lit strip under their deck, no stronger than a sixth of its lamps", () => {
    const { bloom } = faces("arkada", 9.3, (fr, m) => arkada.draw(fr, m, { rise: 9, bay: 2.9, depth: 7.7 }));
    const strip = bloom.filter((f) => f.pts.length === 4 && f.pts.every((p) => Math.abs(p[2] + 0.48) < 1e-6));
    expect(strip).toHaveLength(1);
    const most = strip[0]!.pts.map((p, i) => ({ y: p[1], c: strip[0]!.colors[i]! })).sort((a, b) => b.y - a.y);
    for (const { c } of most.slice(0, 2)) near(c, HONEY, 0.18);
    for (const { c } of most.slice(2)) expect(sum(c)).toBe(0);
  });

  it("hang one row of lamps behind all the panes of a hall: as many through each, each in one place of the wall, on all nine houses", () => {
    let halls = 0;
    for (const h of houses()) {
      const own = faces(h.d.type, superSite(h.f)!.length, (fr, m) => h.d.draw(fr, m, h.f.b.rise!, superFront(h.f)!.bay));
      const byHall = new Map<string, { n: number; at: readonly number[] }[]>();
      // Two halls of one kind begin at walls metres apart.
      const ends: number[] = [];
      for (const f of panesOf(own.solid)) {
        const t = told(f);
        if (t.room < PANE_ROOM.bar || t.room > PANE_ROOM.goods || Math.abs(f.pts[0]![0] - f.pts[1]![0]) < 1e-6) continue;
        const { a } = walls(f, 0);
        const wide = t.left + t.right;
        const each = glsl.call("lampStep", [wide, PANE_LOOK.hung]).value as number;
        const n = Math.round(wide / each);
        if (!ends.some((e) => Math.abs(e - a) < 0.5)) ends.push(a);
        const key = `${t.room} ${t.seed} ${ends.findIndex((e) => Math.abs(e - a) < 0.5)}`;
        byHall.set(key, [...(byHall.get(key) ?? []), { n, at: Array.from({ length: n }, (_, i) => a + (i + 0.5) * each) }]);
      }
      for (const [key, panes] of byHall) {
        if (panes.length < 2) continue;
        halls++;
        expect(new Set(panes.map((p) => p.n)).size, `${h.d.id} ${key}`).toBe(1);
        for (let i = 0; i < panes[0]!.n; i++) {
          const at = panes.map((p) => p.at[i]!);
          expect(Math.max(...at) - Math.min(...at), `${h.d.id} ${key} ${i}`).toBeLessThanOrEqual(0.2 + 1e-6);
        }
      }
    }
    expect(halls).toBeGreaterThan(2);
    // The gallery's six arches have a lamp each, straight behind their middles: at another step some would hang behind the pilasters.
    const h = houses().find(({ d }) => d.id === "r1156579")!;
    const arches = panesOf(faces("arkada", superSite(h.f)!.length, (fr, m) => h.d.draw(fr, m, h.f.b.rise!, superFront(h.f)!.bay)).solid).filter((f) => told(f).room === PANE_ROOM.bar);
    expect(arches).toHaveLength(6);
    for (const f of arches) {
      const t = told(f);
      const each = glsl.call("lampStep", [t.left + t.right, PANE_LOOK.hung]).value as number;
      const off = (t.left / each) % 1;
      expect(Math.abs(off - 0.5) * each).toBeLessThan(0.15);
    }
  });

  it("are one bar behind an arcade's arches", () => {
    const { solid } = faces("arkada", 9.3, (fr, m) => arkada.draw(fr, m, { rise: 6, bay: 2.9, depth: 8 }));
    const bar = panesOf(solid).filter((f) => told(f).room === PANE_ROOM.bar);
    expect(bar.length).toBeGreaterThan(1);
    const ends = bar.map((f) => walls(f, 0));
    for (const e of ends) {
      expect(Math.abs(e.a - ends[0]!.a)).toBeLessThanOrEqual(PANE_STEP.side + 1e-6);
      expect(Math.abs(e.b - ends[0]!.b)).toBeLessThanOrEqual(PANE_STEP.side + 1e-6);
      expect(e.b - e.a).toBeGreaterThan(5);
    }
  });
});
