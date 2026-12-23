import type { Rgba } from "../../mesh-sink";
import type { FacadeFrame } from "../facade-frame";
import { BALLS, COMB, CROSS, EMBER, FAN, RAMP, TANK, TURBINE, arcades, combLayout, copingOf, crossAt, crownOf, edgeOf, gableSpan, patina, plantLayout, raisedOn } from "./crown";
import { BACK, type Edge, FACE, dim, ring, tube } from "./crown-parts";
import type { FacadeDesign, FrontColors } from "./family";
import type { Front } from "./front";
import type { Crown } from "./story";

/**
 * The crowns of the fronts of 2077 as an outline (ADR-0143, P3a-2): the phone's, near, and everyone's from afar. The same
 * places and heights as `crown.ts`, cut from two sheets, one for the street and one for the roofs behind.
 */

type Point = readonly [number, number];

/** A shape cut from its foot up to a line of points going along the wall, front and back. */
const cut = (fr: Front, part: string, line: readonly Point[], foot: number, from: number, to: number, color: Rgba): void => {
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, ya], [b, yb]] = [line[i]!, line[i + 1]!];
    if (b - a < 1e-6) continue;
    for (const [o, n] of [[to, 1], [from, -1]] as const) {
      // A column that comes to nothing on one side is a triangle.
      if (ya - foot < 1e-6) fr.face([[a, foot, o], [b, foot, o], [b, yb, o], [b, yb, o]], [0, 0, n], color);
      else if (yb - foot < 1e-6) fr.face([[a, ya, o], [a, foot, o], [b, foot, o], [b, foot, o]], [0, 0, n], color);
      else fr.face([[a, foot, o], [b, foot, o], [b, yb, o], [a, ya, o]], [0, 0, n], color);
    }
    fr.keep(part, a, b, foot, Math.max(ya, yb), from, to);
  }
};
const block = (fr: Front, part: string, u0: number, u1: number, y0: number, y1: number, from: number, to: number, color: Rgba): void => cut(fr, part, [[u0, y1], [u1, y1]], y0, from, to, color);

const comb = (e: Edge, c: Crown & { kind: "comb" }): void => {
  const { fr, colors, foot } = e;
  const { posts, rails, curb, cap, tip } = combLayout(e, c);
  for (const u of posts) cut(fr, "crown-post", [[u - COMB.post, cap], [u, tip], [u + COMB.post, cap]], foot, BACK, FACE, colors.stucco);
  for (const [k, rail] of rails.entries()) block(fr, "crown-rib", posts[k]!, posts[k + 1]!, foot, rail + 0.1, 0, EMBER.out, colors.metal);
  const [u0, u1] = [posts[0]!, posts[posts.length - 1]!];
  fr.box("ember", u0, u1, curb, curb + EMBER.core, EMBER.out + 0.02, dim(colors.glow, 0.8), { from: EMBER.out, faces: "" });
  if (c.cross === undefined) return;
  const [u, y] = [crossAt(posts, c.cross), tip - CROSS.half];
  block(fr, "cross", u - CROSS.arm, u + CROSS.arm, curb, tip, FACE, FACE + 0.06, colors.dark);
  for (const [w, h] of [[0.11, 0.4], [0.4, 0.11]] as const) fr.box("cross", u - w, u + w, y - h, y + h, FACE + 0.08, colors.glow, { from: FACE + 0.06, faces: "" });
};

const attic = (e: Edge, c: Crown & { kind: "attic" }): void => {
  const { fr, colors, top } = e;
  const long = fr.w.length;
  const { low, slab } = copingOf(top);
  fr.box("coping", 0, long, low, slab, 0.42, colors.stucco, { from: BACK, faces: "bk" });
  const tip = top + c.high;
  if (c.raised === "balls") {
    const r = (tip - slab) / 2;
    for (const s of BALLS) {
      const u = s * long;
      cut(fr, "ball", [[u - r, slab + r], [u - 0.4 * r, tip], [u + 0.4 * r, tip], [u + r, slab + r]], slab, BACK, FACE - 0.05, colors.light);
      fr.box("ball", u - 0.12, u + 0.12, slab + r - 0.12, slab + r + 0.12, FACE - 0.03, colors.glow, { from: FACE - 0.05, faces: "" });
    }
    return;
  }
  for (const [a, b] of raisedOn(c.raised, long)) {
    const line: readonly Point[] = c.raised === "ends" ? [[a, tip], [b, tip]] : [[a - RAMP, slab], [a, tip - 0.4], [a, tip], [b, tip], [b, tip - 0.4], [b + RAMP, slab]];
    cut(fr, "crown-block", line, slab, BACK, FACE, colors.stucco);
  }
};

const iron = (e: Edge, c: Crown & { kind: "iron" }, bay: number): void => {
  const { fr, foot } = e;
  const long = fr.w.length;
  const metal = patina(e.colors);
  const [back, out] = [0.12, FACE];
  let done = 0;
  for (const { u0, u1, bays } of arcades(c, long, bay)) {
    if (u0 - done > 0.4) block(fr, "cresting", done, u0, foot, foot + 0.4, out - 0.06, out, metal);
    done = u1;
    const beam = foot + c.high - 0.3;
    const step = (u1 - u0) / bays;
    for (let k = 0; k <= bays; k++) block(fr, "arcade", u0 + k * step - (k ? 0.08 : 0), u0 + k * step + (k < bays ? 0.08 : 0), foot, beam, back, out, metal);
    block(fr, "arcade", u0, u1, beam, beam + 0.14, back, out, metal);
    fr.box("glow", u0, u1, beam + 0.04, beam + 0.1, out + 0.01, e.colors.glow, { from: out, faces: "" });
    // The arch between two posts: what it leaves of the corners under the beam.
    const reach = 0.32 * step;
    for (let k = 0; k < bays; k++) for (const [post, s] of [[u0 + k * step, 1], [u0 + (k + 1) * step, -1]] as const) fr.face([[post, beam, out], [post, beam - 0.5, out], [post + s * reach, beam, out], [post + s * reach, beam, out]], [0, 0, 1], metal);
  }
  if (long - done > 0.4) block(fr, "cresting", done, long, foot, foot + 0.4, out - 0.06, out, metal);
};

const plant = (e: Edge, c: Crown & { kind: "plant" }): void => {
  const { fr, colors, foot, top } = e;
  const { sheets, turbines, tank } = plantLayout(e, c);
  // One cut along sheets of one height.
  let from = 0;
  for (const [k, s] of sheets.entries()) {
    if (sheets[k + 1]?.y === s.y) continue;
    block(fr, "roof-sheet", from, s.b, foot, s.y, 0.02, 0.24, colors.metal);
    from = s.b;
  }
  for (const u of turbines) cut(fr, "turbine", [[u - TURBINE.radius, top + 0.55], [u, top + TURBINE.high], [u + TURBINE.radius, top + 0.55]], top + 0.3, -0.05, 0.05, colors.light);
  if (tank === null) return;
  const { radius: r, out: o, y0, y1 } = TANK;
  for (const s of [-1, 1]) block(fr, "tank", tank + s * 0.62 - 0.07, tank + s * 0.62 + 0.07, top - 0.3, top + y0, o - 0.07, o + 0.07, colors.dark);
  tube(fr, "tank", tank, o, r, top + y0, top + y1, colors.metal, 6);
  tube(fr, "tank", tank, o, r + 0.05, top + y1, top + y1 + 0.42, colors.light, 6, 0);
};

/** A gable's line at the far end of the eye: its shoulders, its waist and its tip. */
const WAVE: readonly Point[] = [[-0.5, 0.21], [-0.36, 0.36], [-0.32, 0.53], [-0.19, 0.68], [-0.12, 0.95], [0.12, 0.95], [0.19, 0.68], [0.32, 0.53], [0.36, 0.36], [0.5, 0.21]];

const wave = (e: Edge, c: Crown & { kind: "gable" }): void => {
  const { fr, colors, foot, top } = e;
  const long = fr.w.length;
  const low = Math.max(top + 0.02, foot + 0.3);
  // Close to the parapet: a sheet farther out threw a frayed line of shade on it.
  fr.box("coping", 0, long, top > foot + 0.1 ? low : foot, low + 0.16, 0.06, colors.stucco, { from: BACK, faces: "k" });
  for (const g of c.gables) {
    const [u0, u1] = gableSpan(g, long);
    const u = (u0 + u1) / 2;
    cut(fr, "gable", WAVE.map(([s, h]) => [u + s * g.wide, foot + h * g.high] as const), foot, BACK, FACE, e.wall);
    ring(fr, "fan", u, foot + 0.5 * g.high, FAN - 0.1, FAN + 0.02, FACE + 0.02, colors.glow, 6);
  }
};

/** The crown of a front on its roof's edge as an outline. */
export const crownOutline = (fr: Front, f: FacadeFrame, d: FacadeDesign, colors: FrontColors, bay: number): void => {
  const e = edgeOf(fr, f, colors);
  const c = crownOf(d);
  if (c.kind === "comb") comb(e, c);
  else if (c.kind === "attic") attic(e, c);
  else if (c.kind === "iron") iron(e, c, bay);
  else if (c.kind === "plant") plant(e, c);
  else wave(e, c);
};
