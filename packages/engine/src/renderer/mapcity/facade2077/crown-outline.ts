import { lattice } from "./ornament";
import type { Rgba } from "../../mesh-sink";
import type { FacadeFrame } from "../facade-frame";
import { BALL, BALLS, BALUSTRADE, COMB, CROSS, EMBER, FAN, NET, RAMP, SOFT, VASE, combLayout, copingOf, crossAt, crownOf, edgeOf, gableSpan, raisedOn } from "./crown";
import { arcades, patina } from "./crown-iron";
import { BACK, BOLD_LINE, type Edge, FACE, LIFT, LINE, dim, edgeLine, ring, tube, washed } from "./crown-parts";
import { TANK, TURBINE, plantLayout, tints } from "./crown-plant";
import type { FacadeDesign, FrontColors } from "./family";
import type { Front } from "./front";
import type { Crown } from "./story";

/**
 * The crowns of the fronts of 2077 as an outline (ADR-0143, P3a-2): the phone's, near, and everyone's from afar. The same
 * places and heights as `crown.ts`, cut from two sheets, one for the street and one for the roofs behind. The thin lines
 * of light are the phone's alone (`far`): from afar they are less than a pixel.
 */

type Point = readonly [number, number];

/** A shape cut from its foot up to a line of points going along the wall, front and back (the back by a line of its own, inside the front's, where one is given). */
const cut = (fr: Front, part: string, line: readonly Point[], foot: number, from: number, to: number, color: Rgba, behind: readonly Point[] = line): void => {
  for (const [points, o, n] of [[line, to, 1], [behind, from, -1]] as const) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [[a, ya], [b, yb]] = [points[i]!, points[i + 1]!];
      if (b - a < 1e-6) continue;
      // A column that comes to nothing on one side is a triangle.
      if (ya - foot < 1e-6) fr.face([[a, foot, o], [b, foot, o], [b, yb, o], [b, yb, o]], [0, 0, n], color);
      else if (yb - foot < 1e-6) fr.face([[a, ya, o], [a, foot, o], [b, foot, o], [b, foot, o]], [0, 0, n], color);
      else fr.face([[a, foot, o], [b, foot, o], [b, yb, o], [a, ya, o]], [0, 0, n], color);
      if (n > 0) fr.keep(part, a, b, foot, Math.max(ya, yb), from, to);
    }
  }
};
const block = (fr: Front, part: string, u0: number, u1: number, y0: number, y1: number, from: number, to: number, color: Rgba): void => cut(fr, part, [[u0, y1], [u1, y1]], y0, from, to, color);

const comb = (e: Edge, c: Crown & { kind: "comb" }, far: boolean): void => {
  const { fr, colors, foot } = e;
  const { posts, rails, curb, cap, tip } = combLayout(e, c);
  for (const u of posts) {
    block(fr, "crown-post", u - COMB.post, u + COMB.post, foot, cap, BACK, COMB.out, colors.stone);
    fr.face([[u - COMB.post, cap, FACE], [u + COMB.post, cap, FACE], [u, tip, FACE], [u, tip, FACE]], [0, 0, 1], colors.stucco);
    fr.keep("crown-post", u - COMB.post, u + COMB.post, cap, tip, FACE, FACE);
  }
  for (const [k, rail] of rails.entries()) {
    if (c.net !== undefined && k <= c.net && !far) {
      block(fr, "crown-rib", posts[k]!, posts[k + 1]!, foot, curb, 0, EMBER.out, colors.metal);
      fr.box("crown-rail", posts[k]! + COMB.post, posts[k + 1]! - COMB.post, rail, rail + 0.1, EMBER.out, colors.light, { faces: "" });
      continue;
    }
    block(fr, "crown-rib", posts[k]!, posts[k + 1]!, foot, rail + 0.1, 0, EMBER.out, colors.metal);
    if (!far) edgeLine(fr, posts[k]! + COMB.post, posts[k + 1]! - COMB.post, rail + 0.1, EMBER.out, colors.glow);
  }
  const [u0, u1] = [posts[0]!, posts[posts.length - 1]!];
  if (c.net !== undefined && !far) lattice(fr, "crown-net", u0 - COMB.post, posts[Math.min(c.net + 1, rails.length)]! + COMB.post, foot + NET.foot, cap + NET.over, NET.out, 0.03, NET.rail, colors.glow, colors.light, true);
  const embers = (a: number, b: number): void => fr.box("ember", a, b, curb + EMBER.low, curb + (c.soft && !far ? SOFT : EMBER).core, EMBER.out + LIFT, colors.glow, { from: EMBER.out, faces: "" });
  if (c.cross === undefined || far) embers(u0, u1);
  if (c.cross === undefined) return;
  const [u, y, { half, arm, board }] = [crossAt(posts, c.cross), tip - CROSS.board, CROSS];
  // None behind the sign, where no one sees them.
  const front = c.net === undefined || far ? COMB.out : NET.out - 0.005;
  if (!far && (c.net === undefined || posts[c.net + 1]! < u - board)) for (const [a, b] of [[c.net === undefined ? u0 : posts[c.net + 1]!, u - board], [u + board, u1]] as const) embers(a, b);
  block(fr, "cross", u - board, u + board, curb + 0.24, tip, front, front + 0.06, dim(colors.dark, 0.5));
  for (const [w, h] of [[arm, half], [half, arm]] as const) fr.box("cross", u - w, u + w, y - h, y + h, front + 0.06 + LIFT, colors.glow, { from: front + 0.06, faces: "" });
};

const attic = (e: Edge, c: Crown & { kind: "attic" }, far: boolean): void => {
  const { fr, colors, top } = e;
  const long = fr.w.length;
  const { low, slab } = copingOf(top);
  fr.box("coping", 0, long, low, slab, 0.42, colors.stucco, { from: BACK, faces: "bk" });
  const tip = top + c.high;
  if (c.raised === "balls") {
    const r = (tip - slab) / 2 - BALL.tube;
    const y = slab + r + BALL.tube;
    for (const u of BALLS.map((x) => x * long)) {
      const line = [-1, -0.7, 0, 0.7, 1].map((x): Point => [u + x * r, y + Math.sqrt(1 - x * x) * r]);
      cut(fr, "ball", line, slab, BACK, FACE - 0.05, BALL.steel, [line[0]!, line[2]!, line[4]!]);
      ring(fr, "ball", u, y, r, r + BALL.tube, FACE - 0.05 + LIFT, colors.glow, 8);
    }
    return;
  }
  if (!far) edgeLine(fr, 0, long, slab, 0.42, colors.glow);
  const raised = raisedOn(c.raised, long);
  // The balustrade between the raised ends in one piece, in its shade: its gaps are less than a pixel here.
  if (c.raised === "ends") block(fr, "crown-rail", raised[0]![1], raised[1]![0], slab, slab + BALUSTRADE.high + BALUSTRADE.rail, 0.03, 0.18, dim(colors.stucco, 0.75));
  for (const [a, b] of raised) {
    const top1 = c.raised === "ends" ? tip - VASE.high : tip;
    const line: readonly Point[] = c.raised === "ends" ? [[a, top1], [b, top1]] : [[a - RAMP, slab], [a, tip - 0.4], [a, tip], [b, tip], [b, tip - 0.4], [b + RAMP, slab]];
    cut(fr, "crown-block", line, slab, BACK, FACE, colors.stucco);
    if (!far) edgeLine(fr, a, b, top1, FACE, colors.glow);
    if (c.raised !== "ends") continue;
    // A vase on each end: a lozenge.
    const [u, r] = [(a + b) / 2, VASE.radius];
    for (const n of [1, -1]) fr.face([[u, top1, 0], [u + r, top1 + 0.47 * VASE.high, 0], [u, tip, 0], [u - r, top1 + 0.47 * VASE.high, 0]], [0, 0, n], VASE.ivory);
    fr.keep("vase", u - r, u + r, top1, tip, 0, 0);
  }
};

const iron = (e: Edge, c: Crown & { kind: "iron" }, bay: number, far: boolean): void => {
  const { fr, foot } = e;
  const long = fr.w.length;
  const metal = patina(e.colors);
  const [back, out] = [0.12, FACE];
  let done = 0;
  for (const { u0, u1, bays } of arcades(c, long, bay)) {
    if (u0 - done > 0.4) block(fr, "cresting", done, u0, foot, foot + 0.4, out - 0.06, out, metal);
    done = u1;
    const beam = foot + c.high - 0.34;
    const step = (u1 - u0) / bays;
    for (let k = 0; k <= bays; k++) block(fr, "arcade", u0 + k * step - (k ? 0.1 : 0), u0 + k * step + (k < bays ? 0.1 : 0), foot, beam, back, out, metal);
    block(fr, "arcade", u0, u1, beam, beam + 0.14, back, out, metal);
    // The arch between two posts: what it leaves of the corners under the beam, and the light along its edge.
    const reach = 0.34 * step;
    for (let k = 0; k < bays; k++) for (const [post, s] of [[u0 + k * step, 1], [u0 + (k + 1) * step, -1]] as const) {
      const [low, high]: readonly [Point, Point] = [[post, beam - 0.7], [post + s * reach, beam]];
      fr.face([[post, beam, out], [...low, out], [...high, out], [...high, out]], [0, 0, 1], metal);
      if (!far) fr.face([[...low, out + LIFT], [low[0], low[1] + 0.09, out + LIFT], [high[0] - s * 0.045, high[1], out + LIFT], [...high, out + LIFT]], [0, 0, 1], e.colors.glow);
    }
  }
  if (long - done > 0.4) block(fr, "cresting", done, long, foot, foot + 0.4, out - 0.06, out, metal);
};

const plant = (e: Edge, c: Crown & { kind: "plant" }, far: boolean): void => {
  const { fr, colors, foot, top } = e;
  const { sheets, turbines, tank } = plantLayout(e, c);
  const own = tints(colors);
  // A sheet to a colour, as near: in one, the line along their tops stepped up and down for no reason.
  for (const [k, { a, b, y }] of sheets.entries()) cut(fr, "roof-sheet", [[a, y], [b, y]], foot, 0.02, 0.24, own[k % own.length]!, k ? [] : [[sheets[0]!.a, top], [sheets[sheets.length - 1]!.b, top]]);
  if (!far) for (const { a, b, y } of sheets) edgeLine(fr, a, b, y, 0.24, colors.glow);
  for (const u of turbines) cut(fr, "turbine", [[u - TURBINE.radius, top + 0.6 * c.turbine], [u, top + c.turbine], [u + TURBINE.radius, top + 0.6 * c.turbine]], top + 0.1, -0.05, 0.05, colors.light);
  if (tank === null) return;
  const { radius: r, out: o, y0, y1 } = TANK;
  for (const s of [-1, 1]) block(fr, "tank", tank + s * 0.62 - 0.07, tank + s * 0.62 + 0.07, top - 0.3, top + y0, o - 0.07, o + 0.07, colors.dark);
  tube(fr, "tank", tank, o, r, top + y0, top + y1, colors.metal, 6);
  tube(fr, "tank", tank, o, r + 0.05, top + y1, top + y1 + 0.42, colors.light, 6, 0);
};

/** A gable's line at the far end of the eye: its shoulders, its waist and its tip. */
const WAVE: readonly Point[] = [[-0.5, 0.21], [-0.36, 0.36], [-0.32, 0.53], [-0.19, 0.68], [-0.12, 0.95], [0.12, 0.95], [0.19, 0.68], [0.32, 0.53], [0.36, 0.36], [0.5, 0.21]];

/** The same from behind, in fewer points inside it. */
const BEHIND: readonly Point[] = [[-0.5, 0.2], [-0.32, 0.5], [-0.12, 0.94], [0.12, 0.94], [0.32, 0.5], [0.5, 0.2]];

/** The neon along a gable's line, a hand wide, in from it towards its middle at `mid`. */
const contour = (fr: Front, line: readonly Point[], mid: number, color: Rgba): void => {
  const inside = ([u, y]: Point): Point => [u - Math.sign(u - mid) * 0.12, y - 0.12];
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i]!, line[i + 1]!];
    fr.face([[...inside(p), FACE + LIFT], [...inside(q), FACE + LIFT], [...q, FACE + LIFT], [...p, FACE + LIFT]], [0, 0, 1], color);
  }
};

const wave = (e: Edge, c: Crown & { kind: "gable" }, far: boolean): void => {
  const { fr, colors, foot, top } = e;
  const long = fr.w.length;
  const low = Math.max(top + 0.02, foot + 0.3);
  // Close to the parapet: a sheet farther out threw a frayed line of shade on it.
  fr.box("coping", 0, long, top > foot + 0.1 ? low : foot, low + 0.16, 0.06, colors.stucco, { from: BACK, faces: "k" });
  if (!far) edgeLine(fr, 0, long, low + 0.16, 0.06, colors.glow, c.bold ? BOLD_LINE : LINE);
  for (const g of c.gables) {
    const [u0, u1] = gableSpan(g, long);
    const u = (u0 + u1) / 2;
    const at = ([s, h]: Point): Point => [u + s * g.wide, foot + h * g.high];
    cut(fr, "gable", WAVE.map(at), foot, BACK, FACE, c.bold ? washed(e.wall, colors.glow) : e.wall, BEHIND.map(at));
    if (c.bold && !far) contour(fr, WAVE.map(at), u, colors.glow);
    ring(fr, "fan", u, foot + 0.5 * g.high, FAN - 0.1, FAN + 0.02, FACE + 0.02, colors.glow, far || c.bold ? 8 : 12);
  }
};

/** The crown of a front on its roof's edge as an outline; `far` for the far plan's. */
export const crownOutline = (fr: Front, f: FacadeFrame, d: FacadeDesign, colors: FrontColors, bay: number, far = false): void => {
  const e = edgeOf(fr, f, colors);
  const c = crownOf(d);
  if (c.kind === "comb") comb(e, c, far);
  else if (c.kind === "attic") attic(e, c, far);
  else if (c.kind === "iron") iron(e, c, bay, far);
  else if (c.kind === "plant") plant(e, c, far);
  else wave(e, c, far);
};
