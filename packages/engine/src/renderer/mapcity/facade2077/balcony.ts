import { prng } from "../../city-kit-data";
import { type Rgba, hexColor } from "../../mesh-sink";
import { type FrontColors, scaled } from "./family";
import type { Front } from "./front";
import { scrolled } from "./ornament";
import { OVERHEAD } from "./parts";

/** The balconies of a front of 2077 (ADR-0143, P3a): a slab on brackets, iron bars, a rail, and what grows on it. */

/** How a balcony is made. */
export interface BalconyLook {
  /** How far out (m), and from one bar to the next. */
  readonly out: number;
  readonly bars: number;
  /** The leaves hung over it, their colours; none without. */
  readonly leaves?: readonly string[];
  /** A second rail a hand over the floor, rings between it and the bars' feet: wrought, not welded. */
  readonly band?: true;
  /** A strip of light on the wall over its floor, behind the leaves. */
  readonly lamp?: boolean;
}

const SLAB = 0.14;
const RAIL = 0.95;
const BRACKET = 0.3;

/** What a balcony holds of the wall, its brackets with it, over the slab's top at `y`. */
export const balconyBounds = (y: number) => ({ y0: y - SLAB - BRACKET, y1: y + RAIL + 0.1 });

/** May a balcony hang there: high enough over the street, and nothing in its way? */
export const balconyFits = (fr: Front, u0: number, u1: number, y: number, out: number): boolean => {
  const b = balconyBounds(y);
  return u0 >= 0.1 && u1 <= fr.w.length - 0.1 && b.y0 >= OVERHEAD && fr.taken.free(u0, u1, b.y0, b.y1, out);
};

/** Leaves over the rail and down from the slab: little lozenges in clusters, none lower than `OVERHEAD`. */
export const leaves = (fr: Front, u0: number, u1: number, y: number, out: number, colors: readonly string[], seed: number): void => {
  const rand = prng(seed >>> 0);
  const tints: readonly Rgba[] = colors.map((c) => hexColor(c));
  const leaf = (u: number, v: number, o: number, size: number) => {
    const t = rand() * Math.PI;
    const [a, b] = [Math.cos(t) * size, Math.sin(t) * size];
    const lean = (rand() - 0.5) * 0.9;
    fr.face([[u - a, v - b, o], [u + b * 0.55, v - a * 0.55, o + 0.03], [u + a, v + b, o], [u - b * 0.55, v + a * 0.55, o + 0.03]], [lean, 0.35, 1], tints[Math.floor(rand() * tints.length)]!);
  };
  for (let u = u0 + 0.12; u < u1 - 0.1; u += 0.34 + rand() * 0.5) {
    // Two strands in three hang long; the others are a tuft on the rail.
    const long = rand() < 0.62 ? 3 + Math.floor(rand() * 4) : 1;
    const from = rand() < 0.5 ? y + RAIL : y + 0.1;
    for (let k = 0; k < long; k++) {
      const v = from - k * 0.2 - rand() * 0.05;
      if (v < OVERHEAD + 0.15) break;
      leaf(u + (rand() - 0.5) * 0.2, v, out + 0.03 + rand() * 0.03, 0.15 - k * 0.012 + rand() * 0.05);
    }
  }
};

/** A balcony from `u0` to `u1` with its floor at `y` (over the ground floor); `lite` a slab and a plain front. */
export const balcony = (fr: Front, u0: number, u1: number, y: number, look: BalconyLook, colors: FrontColors, seed: number, lite: boolean): void => {
  const { out } = look;
  const b = balconyBounds(y);
  fr.box("balcony", u0, u1, y - SLAB, y, out, colors.stucco);
  fr.keep("balcony", u0, u1, b.y0, b.y1, 0, out);
  if (lite) {
    // A low dark panel and the rail over it: a full one hid the window and read as an empty board. The rail has no top: a line 3 cm wide, for whoever looks down on it.
    fr.box("balcony", u0, u1, y + 0.06, y + 0.6, out - 0.02, colors.dark, { from: out - 0.05, faces: "" });
    fr.box("balcony", u0, u1, y + RAIL - 0.06, y + RAIL + 0.04, out - 0.02, colors.light, { from: out - 0.05, faces: "" });
    return;
  }
  const wide = u1 - u0;
  const n = Math.max(2, Math.round(wide / 1.3) + 1);
  for (let k = 0; k < n; k++) {
    const u = u0 + 0.12 + ((wide - 0.24) * k) / (n - 1);
    if (!look.leaves) {
      scrolled(fr, Math.min(Math.max(u, u0 + 0.1), u1 - 0.1), 0.17, y - SLAB, BRACKET, out * 0.8, colors.stucco);
      continue;
    }
    // A bracket: deep under the slab, thin at the wall's foot of it.
    fr.face([[u - 0.06, y - SLAB - BRACKET, 0.02], [u + 0.06, y - SLAB - BRACKET, 0.02], [u + 0.06, y - SLAB, out * 0.8], [u - 0.06, y - SLAB, out * 0.8]], [0, -out, BRACKET], colors.metal);
    for (const s of [-1, 1]) fr.face([[u + s * 0.06, y - SLAB - BRACKET, 0], [u + s * 0.06, y - SLAB, out * 0.8], [u + s * 0.06, y - SLAB, 0], [u + s * 0.06, y - SLAB, 0]], [s, 0, 0], colors.metal);
  }
  // The rails, round the three sides.
  for (const [v0, v1] of [[y + 0.06, y + 0.11], [y + RAIL, y + RAIL + 0.06]] as const) {
    fr.box("balcony", u0, u1, v0, v1, out, colors.metal, { from: out - 0.05, faces: "tb" });
    for (const [u, s] of [[u0, 1], [u1, -1]] as const) fr.box("balcony", Math.min(u, u + s * 0.04), Math.max(u, u + s * 0.04), v0, v1, out - 0.05, colors.metal, { faces: "lrt" });
  }
  const bars = Math.round(wide / look.bars);
  for (let k = 0; k <= bars; k++) {
    const u = Math.min(Math.max(u0 + (wide * k) / bars, u0 + 0.035), u1 - 0.035);
    const o = out - 0.015;
    // Every fourth bar is a post, wider than the others.
    const half = k % 4 === 0 ? 0.045 : 0.03;
    fr.face([[u - half, y, o], [u + half, y, o], [u + half, y + RAIL, o], [u - half, y + RAIL, o]], [0, 0, 1], colors.metal);
  }
  const deep = Math.max(2, Math.round(out / look.bars));
  for (const [u, s] of [[u0 + 0.01, -1], [u1 - 0.01, 1]] as const) {
    for (let k = 0; k < deep; k++) {
      const o = 0.05 + ((out - 0.1) * k) / deep;
      fr.face([[u, y, o], [u, y, o + 0.06], [u, y + RAIL, o + 0.06], [u, y + RAIL, o]], [s, 0, 0], colors.metal);
    }
  }
  if (look.band) {
    fr.box("balcony", u0, u1, y + 0.3, y + 0.34, out, colors.metal, { from: out - 0.05, faces: "" });
    const m = Math.round(wide / 0.36);
    // Lozenges over it, one to every third bar.
    for (let k = 0; k < m; k++) {
      const u = u0 + ((k + 0.5) * wide) / m;
      fr.face([[u - 0.13, y + 0.62, out], [u, y + 0.42, out], [u + 0.13, y + 0.62, out], [u, y + 0.82, out]], [0, 0, 1], colors.metal);
    }
  }
  if (look.lamp) fr.box("glow", u0 + 0.2, u1 - 0.2, y + 0.02, y + 0.07, 0.05, colors.glow, { faces: "t" });
  if (look.leaves) leaves(fr, u0, u1, y, out, look.leaves, seed);
};

/** A guard over a window's lower part, where a cable leaves no room for a balcony: flat enough to hang under the cable's end (`UNDER_CABLES`). */
export const GUARD = { from: 0.18, out: 0.28, high: 0.62, side: 0.16 } as const;

/** The bounds of a guard before a pane, its floor under the window's sill. */
export const guardBounds = (g: { readonly u0: number; readonly u1: number; readonly y0: number }) => ({ u0: g.u0 - GUARD.side, u1: g.u1 + GUARD.side, y0: g.y0 - 0.2, y1: g.y0 + GUARD.high });

/** How far a curl of a wrought guard goes from its middle along and up, and half its band there (m). */
const CURL = [[-0.17, -0.15, 0.022], [-0.13, 0.08, 0.024], [0.01, 0.16, 0.024], [0.12, 0.05, 0.024], [0.04, -0.05, 0.02]] as const;

/** Iron curls in a row from `u0` to `u1` round the height `y`, one up and the next down. */
const curls = (fr: Front, u0: number, u1: number, y: number, out: number, iron: Rgba): void => {
  const n = Math.round((u1 - u0) / 0.4);
  for (let k = 0; k < n; k++) {
    const [u, up] = [u0 + ((k + 0.5) * (u1 - u0)) / n, k % 2 ? 1 : -1];
    fr.ribbon(CURL.map(([x, v, r], i) => {
      // Across its way: along the wall on the way up and down, up it over the bend.
      const [a, b] = i === 2 ? [0, r] : i === 4 ? [0, -r] : i === 3 ? [r, 0] : [-r, 0];
      return [[u + x + a, y + up * (v + b), out], [u + x - a, y + up * (v - b), out]] as const;
    }), iron, false, fr.gilded);
  }
};

/** A window's guard: a shelf under the sill, a rail and bars before the pane, and what grows in it. */
export const guard = (fr: Front, g: { readonly u0: number; readonly u1: number; readonly y0: number }, look: BalconyLook, colors: FrontColors, seed: number, lite: boolean): void => {
  const { u0, u1, y0, y1 } = guardBounds(g);
  const { from, out } = GUARD;
  fr.keep("guard", u0, u1, y0, y1, from, out);
  // A wrought one is near black, and keeps its own colour: the neons painted it as pink as a toy's.
  const iron = look.band ? scaled(colors.metal, 0.5) : colors.metal;
  fr.box("guard", u0, u1, y0, y0 + 0.07, out, look.band ? colors.stucco : iron);
  fr.box("guard", u0, u1, y1 - 0.06, y1, out, iron, { from: out - 0.05, faces: "tb" });
  if (lite) return;
  for (const u of [u0, u1 - 0.05]) fr.box("guard", u, u + 0.05, y0 + 0.07, y1, out, iron, { from, faces: "lr" });
  const bars = Math.round((u1 - u0) / look.bars);
  for (let k = 1; k < bars; k++) {
    const u = u0 + ((u1 - u0) * k) / bars;
    if (!look.band) {
      fr.box("guard", u - 0.03, u + 0.03, y0 + 0.07, y1 - 0.06, out - 0.01, iron, { from: out - 0.05, faces: "" });
      continue;
    }
    const half = k % 4 === 0 ? 0.03 : 0.018;
    fr.keep("guard", u - half, u + half, y0 + 0.07, y1 - 0.06, out - 0.05, out - 0.01);
    fr.face([[u - half, y0 + 0.07, out - 0.01], [u + half, y0 + 0.07, out - 0.01], [u + half, y1 - 0.06, out - 0.01], [u - half, y1 - 0.06, out - 0.01]], [0, 0, 1], iron, { meta: fr.gilded });
  }
  if (look.band) {
    fr.face([[u0, y0 + 0.2, out], [u1, y0 + 0.2, out], [u1, y0 + 0.235, out], [u0, y0 + 0.235, out]], [0, 0, 1], iron, { meta: fr.gilded });
    curls(fr, u0 + 0.06, u1 - 0.06, y0 + 0.5, out + 0.004, iron);
    // Broad consoles of stone, off the middle, where the pier's tracks have their panel.
    const n = Math.max(2, Math.round((u1 - u0) / 1.4) + 1);
    for (let k = 0; k < n; k++) scrolled(fr, u0 + 0.16 + ((u1 - u0 - 0.32) * k) / (n - 1), 0.28, y0, 0.3, out * 0.95, colors.stucco);
  }
  if (look.leaves) leaves(fr, u0, u1, y1 - RAIL, out, look.leaves, seed);
};
