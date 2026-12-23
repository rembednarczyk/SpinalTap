import { type Rgba, hexColor } from "../../mesh-sink";
import type { FacadeFrame } from "../facade-frame";
import { leaves } from "./balcony";
import { BACK, type Edge, FACE, dim, fan, gable, ring, spike, tube } from "./crown-parts";
import type { FacadeDesign, Family, FrontColors } from "./family";
import type { Front } from "./front";
import { type Crown, STORY } from "./story";
import { COVER } from "./trim";

/**
 * The crowns of the fronts of 2077 (ADR-0143, P3a-2): what stands on the roof's edge over the cornice, the family's own
 * outline against the sky. A comb of fins with embers in their foot, a grand order's heavy attic, a lace of iron arches, a
 * capsule's plant, a wave's gable. No one climbs these roofs, so nothing here is a solid of the simulation's.
 */

/** The crown of a family where the building has none of its own (`STORY`). */
const FAMILY_CROWN: Readonly<Record<Family, (d: FacadeDesign) => Crown>> = {
  comb: () => ({ kind: "comb", high: 2.5 }),
  order: () => ({ kind: "attic", raised: "middle", high: 1.3 }),
  lace: () => ({ kind: "iron", arcade: 0.72, high: 2.1 }),
  capsule: (d) => ({ kind: "plant", side: d.layout % 2 ? 1 : -1, tank: true }),
  wave: () => ({ kind: "gable", gables: [{ at: 0.5, wide: 6, high: 3.3 }] }),
};
export const crownOf = (d: FacadeDesign): Crown => STORY[d.id]?.crown ?? FAMILY_CROWN[d.family](d);

/** A comb's parts (m): its teeth over the rail, half a post, the way from post to post and from fin to fin, half a fin, the curb it stands on: high enough to show the embers' foot over the cornice from across the street. */
export const COMB = { tooth: 0.26, post: 0.17, field: 3.1, step: 0.46, fin: 0.05, curb: 0.34, out: 0.3 } as const;
/** The embers in a comb's foot: how high they show, how much of that burns bright, and the plate they glow on (m). */
export const EMBER = { high: 0.25, core: 0.11, out: 0.15 } as const;

/** A fin of a comb with its pointed tooth, one outline front and back. */
const fin = (e: Edge, u: number, y0: number, y1: number, tip: number, from: number): void => {
  const { fr, colors } = e;
  const [a, b, out] = [u - COMB.fin, u + COMB.fin, COMB.out];
  for (const [o, n] of [[out, 1], [from, -1]] as const) {
    fr.face([[a, y0, o], [b, y0, o], [b, y1, o], [a, y1, o]], [0, 0, n], colors.metal);
    fr.face([[a, y1, o], [b, y1, o], [u, tip, o], [u, tip, o]], [0, 0, n], colors.metal);
  }
  for (const [v, n] of [[a, -1], [b, 1]] as const) fr.face([[v, y0, from], [v, y0, out], [v, y1, out], [v, y1, from]], [n, 0, 0], colors.metal);
  fr.keep("crown-rib", a, b, y0, tip, from, out);
};

/** Where a comb's posts stand along a front and how high its fields go, high and low by turns, the two at the ends high: the same near and far. */
export const combLayout = (e: Edge, c: Crown & { kind: "comb" }) => {
  const long = e.fr.w.length;
  const fields = Math.max(1, Math.round(long / COMB.field));
  const tip = e.foot + c.high;
  const cap = tip - 0.6;
  return {
    posts: Array.from({ length: fields + 1 }, (_, k) => COMB.post + 0.06 + ((long - 2 * COMB.post - 0.12) * k) / fields),
    rails: Array.from({ length: fields }, (_, k) => cap - (Math.min(k, fields - 1 - k) % 2 ? 0.42 : 0.1) - COMB.tooth),
    curb: e.foot + COMB.curb,
    cap,
    tip,
  };
};

/** The middle of a comb's field, from its posts. */
export const crossAt = (posts: readonly number[], field: number): number => (posts[field]! + posts[field + 1]!) / 2;

const comb = (e: Edge, c: Crown & { kind: "comb" }): void => {
  const { fr, colors, foot } = e;
  const { posts, rails, curb, cap, tip } = combLayout(e, c);
  for (const u of posts) {
    fr.box("crown-post", u - COMB.post, u + COMB.post, foot, cap, 0.34, colors.stucco, { from: BACK, faces: "lrk" });
    fr.box("crown-post", u - COMB.post - 0.06, u + COMB.post + 0.06, cap, cap + 0.12, 0.4, colors.stucco, { from: BACK - 0.06, faces: "lrt" });
    spike(fr, "crown-post", u, COMB.post, cap + 0.12, tip, BACK + 0.12, 0.24, colors.metal);
  }
  for (const [k, rail] of rails.entries()) {
    const [u0, u1] = [posts[k]! + COMB.post, posts[k + 1]! - COMB.post];
    fr.box("crown-curb", u0, u1, foot, curb, COMB.out + 0.02, colors.stucco, { from: 0, faces: "tk" });
    // The embers glow on a plate behind the fins; over it, on a low roof, the sky shows between them.
    fr.box("crown-plate", u0, u1, curb, curb + EMBER.high + 0.1, EMBER.out, colors.dark, { from: 0, faces: "tk" });
    fr.box("ember", u0, u1, curb, curb + EMBER.core, EMBER.out + 0.01, colors.glow, { from: EMBER.out, faces: "" });
    fr.box("ember", u0, u1, curb + EMBER.core, curb + EMBER.high, EMBER.out + 0.01, dim(colors.glow, 0.42), { from: EMBER.out, faces: "" });
    const n = Math.max(2, Math.round((u1 - u0) / COMB.step));
    for (let i = 1; i < n; i++) fin(e, u0 + ((u1 - u0) * i) / n, curb, rail + 0.1, rail + 0.1 + COMB.tooth, EMBER.out + 0.01);
    fr.box("crown-rail", u0, u1, rail, rail + 0.1, COMB.out + 0.03, colors.light, { from: EMBER.out - 0.02, faces: "tbk" });
  }
  if (c.cross !== undefined) cross(e, crossAt(posts, c.cross), tip - 2 * CROSS.half, curb);
};

/** Half the clinic's cross and half its arm (m). */
export const CROSS = { half: 0.47, arm: 0.18 } as const;
/** The clinic's sign: a lit cross on a dark one, as tall as the comb's posts let it. */
const cross = (e: Edge, u: number, y: number, foot: number): void => {
  const { fr, colors } = e;
  const { half, arm } = CROSS;
  const bars = (grow: number, out: number, color: Rgba, faces: string) => {
    const [h, a] = [half - grow, arm - grow];
    fr.box("cross", u - a, u + a, y + grow, y + 2 * half - grow, out, color, { from: 0.34, faces });
    for (const s of [-1, 1]) fr.box("cross", Math.min(u + s * a, u + s * h), Math.max(u + s * a, u + s * h), y + half - a, y + half + a, out, color, { from: 0.34, faces });
  };
  // On a post of its own before the fins.
  fr.box("cross", u - 0.06, u + 0.06, foot, y + 0.02, 0.4, colors.dark, { from: 0.34, faces: "lr" });
  bars(0, 0.43, colors.dark, "lrtbk");
  bars(0.07, 0.44, colors.glow, "");
};

/** The foot and the top of the coping on a roof's edge (m). */
export const copingOf = (top: number) => ({ low: top + 0.02, slab: top + 0.26 });
/** The raised blocks of an attic along a front of `long` metres, and how far a ramp runs down from the middle one (m). */
export const RAMP = 1.3;
export const raisedOn = (raised: "middle" | "ends", long: number): readonly (readonly [number, number])[] => {
  const half = Math.max(1.2, 0.16 * long);
  return raised === "middle" ? [[long / 2 - half, long / 2 + half]] : [[0.16, 0.16 + 0.2 * long], [long - 0.16 - 0.2 * long, long - 0.16]];
};

/** The grand order's attic: pedestals over its pilasters, a heavy coping, and what is raised on it. */
const attic = (e: Edge, c: Crown & { kind: "attic" }, bay: number): void => {
  const { fr, colors, foot, top } = e;
  const long = fr.w.length;
  const { low, slab } = copingOf(top);
  const n = Math.round(long / bay);
  for (let k = 0; k <= n; k++) {
    const u = Math.min(Math.max(k * bay, 0.34), long - 0.34);
    fr.box("pedestal-top", u - 0.28, u + 0.28, foot, low, 0.2, colors.stucco, { faces: "lr" });
  }
  for (let k = 0; k < n; k++) {
    const [a, b] = [Math.max(k * bay, 0.34) + 0.42, Math.min((k + 1) * bay, long - 0.34) - 0.42];
    if (b - a > 0.6) fr.box("crown-panel", a, b, foot + 0.22, low - 0.2, 0.06, colors.stucco);
  }
  fr.box("coping", 0, long, low, slab, 0.42, colors.stucco, { from: BACK - 0.06, faces: "lrtbk" });
  const block = (u0: number, u1: number, y1: number) => {
    fr.box("crown-block", u0, u1, slab, y1 - 0.16, FACE, colors.stucco, { from: BACK, faces: "lrk" });
    fr.box("crown-block", u0 - 0.12, u1 + 0.12, y1 - 0.16, y1, FACE + 0.1, colors.stucco, { from: BACK - 0.06, faces: "lrtbk" });
    if (y1 - slab > 0.7) fr.box("crown-panel", u0 + 0.3, u1 - 0.3, slab + 0.18, y1 - 0.34, FACE + 0.05, colors.metal, { from: FACE });
  };
  const tip = top + c.high;
  if (c.raised === "middle") {
    const [[u0, u1]] = raisedOn("middle", long) as [readonly [number, number]];
    block(u0, u1, tip);
    // A ramp down from it on either side.
    for (const s of [-1, 1]) {
      const a = s < 0 ? u0 : u1;
      const b = a + s * RAMP;
      const y = tip - 0.4;
      for (const [out, n] of [[FACE - 0.06, 1], [BACK + 0.06, -1]] as const) fr.face([[a, slab, out], [b, slab, out], [a, y, out], [a, y, out]], [0, 0, n], colors.stucco);
      fr.face([[a, y, BACK + 0.06], [a, y, FACE - 0.06], [b, slab, FACE - 0.06], [b, slab, BACK + 0.06]], [s * (y - slab), RAMP, 0], colors.stucco);
      fr.keep("crown-block", Math.min(a, b), Math.max(a, b), slab, y, BACK + 0.06, FACE - 0.06);
    }
  } else if (c.raised === "ends") {
    const [west, east] = raisedOn("ends", long) as [readonly [number, number], readonly [number, number]];
    for (const [a, b] of [west, east]) block(a, b, tip);
    const [u0, u1] = [west[1] + 0.12, east[0] - 0.12];
    const rail = slab + 0.62 * (tip - slab);
    fr.box("crown-rail", u0, u1, rail, rail + 0.09, 0.16, colors.metal, { from: 0, faces: "tbk" });
    const bars = Math.round((u1 - u0) / 0.5);
    for (let k = 1; k < bars; k++) fr.box("crown-rib", u0 + ((u1 - u0) * k) / bars - 0.05, u0 + ((u1 - u0) * k) / bars + 0.05, slab, rail, 0.13, colors.metal, { from: 0.03, faces: "lrk" });
  } else balls(e, slab, tip);
};

/** Where the pachinko's balls stand along its front. */
export const BALLS: readonly number[] = [0.2, 0.5, 0.8];
/** The pachinko's three balls on its attic, a pin of light in each. */
const balls = (e: Edge, y: number, tip: number): void => {
  const { fr, colors } = e;
  const r = (tip - y) / 2;
  const n = 12;
  for (const s of BALLS) {
    const u = s * fr.w.length;
    for (const [out, side] of [[FACE - 0.05, 1], [BACK + 0.15, -1]] as const) {
      for (let k = 1; k + 1 < n; k++) {
        const at = (i: number) => [u + r * Math.cos((2 * Math.PI * i) / n), y + r + r * Math.sin((2 * Math.PI * i) / n), out] as const;
        fr.face([at(0), at(k), at(k + 1), at(k + 1)], [0, 0, side], colors.light);
      }
    }
    for (let k = 0; k < n; k++) {
      const at = (i: number, out: number) => [u + r * Math.cos((2 * Math.PI * i) / n), y + r + r * Math.sin((2 * Math.PI * i) / n), out] as const;
      const m = (2 * Math.PI * (k + 0.5)) / n;
      fr.face([at(k, BACK + 0.15), at(k, FACE - 0.05), at(k + 1, FACE - 0.05), at(k + 1, BACK + 0.15)], [Math.cos(m), Math.sin(m), 0], colors.metal);
    }
    fr.keep("ball", u - r, u + r, y, tip, BACK + 0.15, FACE - 0.05);
    ring(fr, "ball", u, y + r, 0.5 * r, 0.72 * r, FACE - 0.03, colors.glow, 12);
  }
};

/** The dried bundles of the pharmacy: their colours. */
const HERBS: readonly string[] = ["#8d7a35", "#a8673a", "#66773a", "#7a4b34", "#8a5a7a"];
const VINES: readonly string[] = ["#2f6b3a", "#3f8a45", "#245433", "#5a9a4a"];

/** The iron of a roof garden: lighter than the balconies', half the stucco's, or the night sky would swallow its lines. */
export const patina = ({ metal: m, stucco: s }: FrontColors): Rgba => [(m[0] + s[0]) / 2, (m[1] + s[1]) / 2, (m[2] + s[2]) / 2, m[3]];

/** The stretches of a front its arches stand on: whole bays, over the windows' own axes; none on the short end of a corner house. */
export const arcades = (c: Crown & { kind: "iron" }, long: number, bay: number): readonly { readonly u0: number; readonly u1: number; readonly bays: number }[] => {
  if (long < 6) return [];
  const bays = Math.round(long / bay);
  const wide = Math.max(1, Math.round(bays * c.arcade));
  const from = Math.floor((bays - wide) / 2);
  return (c.ends ? [0, bays - wide] : [from]).map((a) => ({ u0: Math.max(a * bay, 0.12), u1: Math.min((a + wide) * bay, long - 0.12), bays: wide }));
};

/** A lace's roof garden: an arcade of iron along part of the edge, a low cresting along the rest. */
const iron = (e: Edge, c: Crown & { kind: "iron" }, bay: number, seed: number): void => {
  const { fr, foot } = e;
  const metal = patina(e.colors);
  const long = fr.w.length;
  const [back, out] = [0.12, FACE];
  const cresting = (u0: number, u1: number) => {
    if (u1 - u0 < 0.4) return;
    for (const y of [foot + 0.08, foot + 0.62]) fr.box("cresting", u0, u1, y, y + 0.07, out, metal, { from: out - 0.08, faces: "tbk" });
    const n = Math.max(1, Math.round((u1 - u0) / 0.42));
    for (let k = 0; k <= n; k++) {
      const u = Math.min(Math.max(u0 + ((u1 - u0) * k) / n, u0 + 0.04), u1 - 0.04);
      const tall = k % 3 === 0;
      fr.box("cresting", u - 0.04, u + 0.04, foot, foot + (tall ? 0.8 : 0.62), out - 0.01, metal, { from: out - 0.06, faces: "k" });
      if (tall) spike(fr, "cresting", u, 0.08, foot + 0.8, foot + 1.08, out - 0.11, out + 0.02, metal);
    }
  };
  let done = 0.06;
  for (const [i, { u0, u1, bays }] of arcades(c, long, bay).entries()) {
    cresting(done, u0 - 0.08);
    done = u1 + 0.08;
    arcade(e, u0, u1, bays, c.high, back, out, seed + i * 101, c.herbs === true);
  }
  cresting(done, long - 0.06);
};

/** Iron arches from `u0` to `u1`, one to a bay, a beam over them with a line of light along it, and what grows or dries on it. */
const arcade = (e: Edge, u0: number, u1: number, bays: number, high: number, back: number, out: number, seed: number, herbs: boolean): void => {
  const { fr, colors, foot } = e;
  const metal = patina(colors);
  const beam = foot + high - 0.3;
  const step = (u1 - u0) / bays;
  for (let k = 0; k <= bays; k++) {
    const u = Math.min(Math.max(u0 + k * step, u0 + 0.08), u1 - 0.08);
    fr.box("arcade", u - 0.08, u + 0.08, foot, beam, out, metal, { from: back, faces: "lrk" });
    spike(fr, "arcade", u, 0.09, beam + 0.12, foot + high, back, out, metal);
  }
  fr.box("arcade", u0 - 0.08, u1 + 0.08, beam, beam + 0.12, out + 0.04, metal, { from: back - 0.04, faces: "lrtbk" });
  fr.box("glow", u0, u1, beam + 0.03, beam + 0.08, out + 0.05, colors.glow, { from: out + 0.04, faces: "" });
  for (let k = 0; k < bays; k++) {
    const [a, b] = [u0 + k * step + 0.08, u0 + (k + 1) * step - 0.08];
    const [mid, half] = [(a + b) / 2, (b - a) / 2];
    // From the post's shoulder to the beam: the band under the arch's line, open over the spring.
    const rise = Math.min(half * 0.8, 0.75);
    const n = 8;
    const at = (i: number, r: number): readonly [number, number] => [mid - (half - r) * Math.cos((Math.PI * i) / n), beam - rise + (rise - r) * Math.sin((Math.PI * i) / n)];
    for (let i = 0; i < n; i++) {
      const [p, q, s, t] = [at(i, 0), at(i + 1, 0), at(i + 1, 0.11), at(i, 0.11)];
      for (const [o, side] of [[out - 0.02, 1], [back + 0.02, -1]] as const) fr.face([[...p, o], [...q, o], [...s, o], [...t, o]], [0, 0, side], metal);
      fr.face([[...t, back + 0.02], [...s, back + 0.02], [...s, out - 0.02], [...t, out - 0.02]], [mid - (t[0] + s[0]) / 2, -0.6, 0], colors.dark);
    }
    // A bar across at a rail's height, and what hangs from the beam.
    fr.box("arcade", a, b, foot + 0.55, foot + 0.62, out - 0.04, metal, { from: out - 0.1, faces: "tbk" });
    if (!herbs) continue;
    const m = Math.max(2, Math.round((b - a) / 0.55));
    for (let i = 0; i < m; i++) {
      const u = a + ((b - a) * (i + 0.5)) / m;
      const y = beam - 0.1 - (i % 2) * 0.12;
      bundle(fr, u, y, 0.62, out - 0.06, hexColor(HERBS[(i + k * 2 + seed) % HERBS.length]!));
    }
  }
  if (!herbs) leaves(fr, u0, u1, beam - 0.9, out, VINES, seed);
};

/** A bundle of herbs hung upside down from a beam: a tie, and the stalks spread under it. */
const bundle = (fr: Front, u: number, y: number, long: number, out: number, color: Rgba): void => {
  for (const [side, n] of [[-1, -1], [1, 1]] as const) {
    fr.face([[u, y, out], [u + side * 0.17, y - 0.72 * long, out - 0.05], [u, y - long, out + 0.05], [u, y - long, out + 0.05]], [n * 0.4, 0.2, 1], color);
    fr.face([[u, y, out - 0.1], [u + side * 0.17, y - 0.72 * long, out - 0.05], [u, y - long, out - 0.1], [u, y - long, out - 0.1]], [n * 0.4, 0.2, -1], color);
  }
  fr.keep("herbs", u - 0.17, u + 0.17, y - long, y, out - 0.1, out + 0.05);
};

/** A turbine's top over the roof, its head's radius (m). */
export const TURBINE = { high: 0.92, radius: 0.3 } as const;
/** The tank's radius, how far in its middle stands, its foot and top over the roof (m). */
export const TANK = { radius: 0.95, out: -0.72, y0: 0.85, y1: 2.6 } as const;

/** A capsule's roof along the front: its sheets, low by the side its machines stand on, and the machines' places, measured from that side. */
export const plantLayout = (e: Edge, c: Crown & { kind: "plant" }) => {
  const long = e.fr.w.length;
  const n = Math.max(3, Math.round(long / 1.7));
  const u = (s: number) => (c.side > 0 ? long - s : s);
  const machines = Math.min(3.9, long / 2);
  return {
    u,
    sheets: Array.from({ length: n }, (_, k) => {
      const [a, b] = [(long * k) / n, (long * (k + 1)) / n];
      return { a, b, y: e.top + (Math.abs((a + b) / 2 - u(0)) < machines ? 0.34 : k % 2 ? 0.62 : 0.86) };
    }),
    turbines: (c.tank ? [3.5] : [0.7, 1.9, 3.1]).map(u),
    tank: c.tank ? u(1.75) : null,
  };
};

/** A capsule's roof: a parapet of steel sheets of odd heights with a line of light along each, low where its machines stand: three turbines, or a tank on its legs and a mast where no tower stands behind. */
const plant = (e: Edge, c: Crown & { kind: "plant" }): void => {
  const { fr, colors, foot, top } = e;
  const { u, sheets, turbines, tank } = plantLayout(e, c);
  const n = sheets.length;
  for (const [k, { a, b, y }] of sheets.entries()) {
    const out = k % 2 ? 0.26 : 0.22;
    fr.box("roof-sheet", a, b, foot, y, out, colors.metal, { from: 0.02, faces: "lrtk" });
    fr.box("roof-sheet", a + 0.05, b - 0.05, y - 0.13, y - 0.08, out + 0.02, colors.glow, { from: out, faces: "" });
    if (k + 1 < n) fr.box("roof-sheet", b - 0.05, b + 0.05, foot, Math.min(y, top + 0.34) - 0.02, 0.3, colors.dark, { from: 0.2, faces: "lrt" });
  }
  for (const at of turbines) turbine(e, at, top + 0.1, top + TURBINE.high);
  if (tank === null) return;
  const { radius: r, out: o } = TANK;
  const [y0, y1] = [top + TANK.y0, top + TANK.y1];
  for (const [s, d] of [[-1, 0.6], [1, 0.6], [-1, -0.6], [1, -0.6]] as const) fr.box("tank", tank + s * 0.62 - 0.07, tank + s * 0.62 + 0.07, top - 0.3, y0, o + d + 0.07, colors.dark, { from: o + d - 0.07, faces: "lrk" });
  tube(fr, "tank", tank, o, r, y0, y1, colors.metal, 10);
  tube(fr, "tank", tank, o, r + 0.05, y1, y1 + 0.42, colors.light, 10, 0);
  for (const y of [y0 + 0.1, y1 - 0.2]) tube(fr, "tank", tank, o, r + 0.04, y, y + 0.1, colors.dark, 10);
  tube(fr, "glow", tank, o, r + 0.03, y0 + 0.9, y0 + 0.97, colors.glow, 10);
  const m = u(0.42);
  fr.box("mast", m - 0.05, m + 0.05, top, top + 3.7, 0.05, colors.dark, { from: -0.05, faces: "lrtk" });
  for (const [y, half] of [[2.6, 0.55], [3, 0.42], [3.4, 0.28]] as const) fr.box("mast", m - half, m + half, top + y, top + y + 0.06, 0.03, colors.dark, { from: -0.03, faces: "tbk" });
};

/** A turbine ventilator: a neck, and a head of vanes wider than it. */
const turbine = (e: Edge, u: number, y0: number, y1: number): void => {
  const { fr, colors } = e;
  const o = 0;
  const neck = y0 + 0.4 * (y1 - y0);
  tube(fr, "turbine", u, o, 0.17, y0, neck, colors.dark, 6);
  tube(fr, "turbine", u, o, 0.2, neck, neck + 0.12, colors.light, 8, TURBINE.radius);
  tube(fr, "turbine", u, o, TURBINE.radius, neck + 0.12, y1, colors.light, 8, 0.08);
};

/** The stretch of the front a gable stands on. */
export const gableSpan = (g: { readonly at: number; readonly wide: number }, long: number): readonly [number, number] => [g.at * long - g.wide / 2, g.at * long + g.wide / 2];
/** A gable's fan, its radius (m). */
export const FAN = 0.45;

/** A wave's gables on the edge, and a low parapet between them that leaves the roof behind it open. */
const wave = (e: Edge, c: Crown & { kind: "gable" }): void => {
  const { fr, colors, foot, top } = e;
  const long = fr.w.length;
  const low = Math.max(top + 0.02, foot + 0.3);
  let from = 0;
  const wall = (a: number, b: number) => {
    if (b - a < 0.2) return;
    if (low - foot > 0.29 && top < foot + 0.1) fr.box("coping", a, b, foot, low, 0.1, colors.stucco, { from: BACK + 0.1, faces: "lrk" });
    fr.box("coping", a, b, low, low + 0.16, 0.24, colors.stucco, { from: BACK - 0.04, faces: "lrtbk" });
  };
  for (const g of c.gables) {
    const [u0, u1] = gableSpan(g, long);
    wall(from, u0);
    from = u1;
    gable(e, u0, u1, foot, g.high);
    fan(e, (u0 + u1) / 2, foot + 0.5 * g.high, FAN);
    // A finial on each of its shoulders.
    for (const u of [u0 + 0.2, u1 - 0.2]) spike(fr, "gable", u, 0.13, foot + 0.215 * g.high, foot + 0.215 * g.high + 0.5, -0.14, 0.12, colors.stucco);
  }
  wall(from, long);
};

/** The edge of a building's roof along a front. */
export const edgeOf = (fr: Front, f: FacadeFrame, colors: FrontColors): Edge => {
  const foot = f.eave - f.b.base + COVER;
  return { fr, colors, wall: hexColor(f.style.plaster), foot, top: Math.max(f.top - f.b.base, foot) };
};

/** Builds the crown of a front on its roof's edge, as it stands near the camera; `crownOutline` is the phone's and the far plan's. */
export const crown = (fr: Front, f: FacadeFrame, d: FacadeDesign, colors: FrontColors, bay: number): void => {
  const e = edgeOf(fr, f, colors);
  const c = crownOf(d);
  if (c.kind === "comb") comb(e, c);
  else if (c.kind === "attic") attic(e, c, bay);
  else if (c.kind === "iron") iron(e, c, bay, f.b.look % 997);
  else if (c.kind === "plant") plant(e, c);
  else wave(e, c);
};
