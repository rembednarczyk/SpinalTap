import { DRESS_FLAG, type Rgba, hexColor } from "../../mesh-sink";
import { leaves } from "./balcony";
import { type Edge, FACE, LIFT, RIM_LIGHT, edgeLine, spike } from "./crown-parts";
import type { FrontColors } from "./family";
import type { Front } from "./front";
import type { Crown } from "./story";

/** A lace's crown (ADR-0143, P3a-2): a roof garden's iron arches with a line of light under each, and what grows or dries on them. */

/** The dried bundles of the pharmacy: their colours, light enough to tell on a night roof. */
const HERBS: readonly string[] = ["#c9ae4c", "#d98f52", "#98b356", "#c07d58", "#c58fb4"];
/** The string round a bundle, light and lit: without it the bundles read as wilted leaves. */
const STRING = hexColor("#f4e6c2", DRESS_FLAG.lit);
const VINES: readonly string[] = ["#2f6b3a", "#3f8a45", "#245433", "#5a9a4a"];

/** The iron of a roof garden: a quarter the balconies', the rest the stucco's, or the night sky would swallow its lines. */
export const patina = ({ metal: m, stucco: s }: FrontColors): Rgba => [m[0] + (s[0] - m[0]) * 0.75, m[1] + (s[1] - m[1]) * 0.75, m[2] + (s[2] - m[2]) * 0.75, m[3]];

/** The stretches of a front its arches stand on: whole bays, over the windows' own axes; none on the short end of a corner house. */
export const arcades = (c: Crown & { kind: "iron" }, long: number, bay: number): readonly { readonly u0: number; readonly u1: number; readonly bays: number }[] => {
  if (long < 6) return [];
  const bays = Math.round(long / bay);
  const wide = Math.max(1, Math.round(bays * c.arcade));
  const from = Math.floor((bays - wide) / 2);
  return (c.ends ? [0, bays - wide] : [from]).map((a) => ({ u0: Math.max(a * bay, 0.12), u1: Math.min((a + wide) * bay, long - 0.12), bays: wide }));
};

/** An arcade along part of the edge, a low cresting along the rest. */
export const iron = (e: Edge, c: Crown & { kind: "iron" }, bay: number, seed: number): void => {
  const { fr, foot } = e;
  const metal = patina(e.colors);
  const long = fr.w.length;
  const [back, out] = [0.12, FACE];
  const cresting = (u0: number, u1: number) => {
    if (u1 - u0 < 0.4) return;
    for (const y of [foot + 0.08, foot + 0.6]) fr.box("cresting", u0, u1, y, y + 0.09, out, metal, { from: out - 0.08, faces: "tb" });
    edgeLine(fr, u0, u1, foot + 0.69, out, RIM_LIGHT);
    const n = Math.max(1, Math.round((u1 - u0) / 0.7));
    for (let k = 0; k <= n; k++) {
      const u = Math.min(Math.max(u0 + ((u1 - u0) * k) / n, u0 + 0.05), u1 - 0.05);
      const tall = k % 2 === 0;
      fr.box("cresting", u - 0.05, u + 0.05, foot, foot + (tall ? 0.8 : 0.6), out - 0.01, metal, { from: out - 0.06, faces: "" });
      if (tall) spike(fr, "cresting", u, 0.1, foot + 0.8, foot + 1.12, out - 0.11, out + 0.02, metal);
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

/** An iron arch's band, and the line of light under it (m). */
export const ARCH = { band: 0.13, light: 0.06, steps: 6 } as const;

/** Iron arches from `u0` to `u1`, one to a bay, a beam over them, and what grows or dries on it. */
const arcade = (e: Edge, u0: number, u1: number, bays: number, high: number, back: number, out: number, seed: number, herbs: boolean): void => {
  const { fr, colors, foot } = e;
  const metal = patina(colors);
  const beam = foot + high - 0.34;
  const step = (u1 - u0) / bays;
  for (let k = 0; k <= bays; k++) {
    const u = Math.min(Math.max(u0 + k * step, u0 + 0.1), u1 - 0.1);
    fr.box("arcade", u - 0.1, u + 0.1, foot, beam, out, metal, { from: back, faces: "lrk" });
    fr.box("rim", u - 0.03, u + 0.03, foot, beam, out + LIFT, RIM_LIGHT, { from: out, faces: "" });
    spike(fr, "arcade", u, 0.12, beam + 0.14, foot + high, back, out, metal);
  }
  fr.box("arcade", u0 - 0.08, u1 + 0.08, beam, beam + 0.14, out + 0.04, metal, { from: back - 0.04, faces: "lrtbk" });
  for (let k = 0; k < bays; k++) {
    const [a, b] = [u0 + k * step + 0.1, u0 + (k + 1) * step - 0.1];
    const [mid, half] = [(a + b) / 2, (b - a) / 2];
    // From the post's shoulder to the beam: the band under the arch's line, open over the spring; along its inner edge the light.
    const rise = Math.min(half * 0.8, 0.85);
    const n = ARCH.steps;
    const at = (i: number, r: number): readonly [number, number] => [mid - (half - r) * Math.cos((Math.PI * i) / n), beam - rise + (rise - r) * Math.sin((Math.PI * i) / n)];
    const strip = (r0: number, r1: number, o: number, color: Rgba) => {
      for (let i = 0; i < n; i++) fr.face([[...at(i, r0), o], [...at(i + 1, r0), o], [...at(i + 1, r1), o], [...at(i, r1), o]], [0, 0, 1], color);
    };
    const inner = ARCH.band + ARCH.light;
    strip(0, inner, out - 0.02, metal);
    strip(ARCH.band, inner, out - 0.02 + LIFT, colors.glow);
    fr.keep("arch-light", a, b, beam - rise, beam - ARCH.band, out - 0.02, out - 0.02 + LIFT);
    for (let i = 0; i < n; i++) {
      const [s, t] = [at(i + 1, inner), at(i, inner)];
      fr.face([[...t, back + 0.02], [...s, back + 0.02], [...s, out - 0.02], [...t, out - 0.02]], [mid - (t[0] + s[0]) / 2, -0.6, 0], colors.dark);
    }
    // A bar across at a rail's height, and what hangs from the beam.
    fr.box("arcade", a, b, foot + 0.5, foot + 0.59, out - 0.04, metal, { from: out - 0.1, faces: "tbk" });
    if (!herbs) continue;
    const m = Math.max(2, Math.round((b - a) / 0.85));
    for (let i = 0; i < m; i++) bundle(fr, a + ((b - a) * (i + 0.5)) / m, beam - 0.12, BUNDLE.long - 0.16 * ((i + k + seed) % 3), out + 0.02, hexColor(HERBS[(i + k * 2 + seed) % HERBS.length]!), i % 2 ? -1 : 1);
  }
  if (!herbs) leaves(fr, u0, u1, beam - 0.9, out, VINES, seed);
};

/** A bundle of herbs: how long it hangs, half its width at the flowers (m). */
export const BUNDLE = { long: 1.15, half: 0.34 } as const;
/** Its heads of flowers: how far off its middle each hangs (shares of its half), and how far down (of its length), the whole turned round from bundle to bundle; how bright each is in the light of the arch. */
const HEADS: readonly { readonly lean: number; readonly down: number; readonly wide: number; readonly tone: number }[] = [
  { lean: -0.82, down: 0.78, wide: 0.07, tone: 0.5 },
  { lean: 0.8, down: 0.88, wide: 0.075, tone: 0.62 },
  { lean: -0.3, down: 1, wide: 0.08, tone: 0.95 },
  { lean: 0.32, down: 0.7, wide: 0.08, tone: 0.78 },
];
/** A bundle of herbs hung upside down before a beam: the tie, bare stalks, and heads of flowers of their own lengths, a ragged hem against the sky. */
const bundle = (fr: Front, u: number, y: number, long: number, out: number, color: Rgba, turned: number): void => {
  const { half } = BUNDLE;
  const tone = (by: number, flag: number): Rgba => [Math.min(color[0] * by, 1), Math.min(color[1] * by, 1), Math.min(color[2] * by, 1), flag];
  fr.face([[u - 0.05, y, out], [u - 0.17, y - 0.5 * long, out], [u + 0.17, y - 0.5 * long, out], [u + 0.05, y, out]], [0, 0, 1], tone(0.7, color[3]));
  for (const [i, h] of HEADS.entries()) {
    const lean = h.lean * turned * half;
    // One before the other, by more than a depth buffer mixes up.
    const o = out + LIFT * (i + 1);
    const [from, waist, tip] = [y - 0.3 * long, y - (h.down - 0.22) * long, y - h.down * long];
    fr.face([[u + 0.2 * lean, from, o], [u + 0.8 * lean - h.wide, waist, o], [u + lean, tip, o], [u + 0.8 * lean + h.wide, waist, o]], [0, 0, 1], tone(h.tone, DRESS_FLAG.lit));
  }
  fr.box("herbs", u - 0.11, u + 0.11, y - 0.22, y - 0.16, out + 0.08, STRING, { from: out, faces: "" });
  fr.keep("herbs", u - half, u + half, y - long, y, out - 0.08, out + 0.08);
};
