import type { Rgba } from "../../mesh-sink";
import { type FacadeFrame, type Wall, hiddenWall } from "../facade-frame";
import type { FrontColors } from "./family";
import type { Front } from "./front";

/** The cornices of a front of 2077 (ADR-0143, P3a): the one over the ground floor and the one under the eave, each round the band the facade already has there. */

/** How much a new cornice covers the old band past its top and foot (m): less, and their faces flicker through each other. */
export const COVER = 0.03;
/** The old bands they cover (`trimBands`): the string course over the ground floor, the main cornice under the eave. */
const COURSE = { out: 0.12, height: 0.22 } as const;
const CORNICE = { frieze: 0.55, slab: 0.3 } as const;
/** The neon tube under the cornice hangs at the eave − 0.66: nothing under the cornice reaches lower than this (m). */
export const TUBE_CLEAR = CORNICE.frieze + COVER;

/** What a cornice breaks round: the game's neons and what stands out through it; a shop's board ends under it. */
const BREAKS: ReadonlySet<string> = new Set(["neon", "blade", "bracket", "footbridge", "doorway", "door"]);

/**
 * How far a block's front reaches past an end of the wall, a metre out from it, to meet the next wall's round their
 * corner; 0 by a wall a neighbour stands against, where it ends flush with the property.
 */
export const mitre = (f: FacadeFrame, w: Wall, end: "a" | "b"): number => {
  const at = end === "a" ? w.a : w.b;
  const next = f.walls.find((x) => x !== w && Math.hypot((end === "a" ? x.b.x : x.a.x) - at.x, (end === "a" ? x.b.z : x.a.z) - at.z) < 0.06);
  if (!next || next.blind || hiddenWall(f, next)) return 0;
  const cos = w.nx * next.nx + w.nz * next.nz;
  // tan(φ / 2) from the turn φ between the walls, outward positive.
  const turn = end === "a" ? next.nx * w.nz - next.nz * w.nx : w.nx * next.nz - w.nz * next.nx;
  return cos < -0.5 ? 0 : turn / (1 + cos);
};

/** The stretches of the wall a cornice from `y0` to `y1` runs along. */
const runs = (fr: Front, y0: number, y1: number, out: number): [number, number][] => {
  const cuts = fr.taken
    .hits(0, fr.w.length, y0, y1, out)
    .filter((h) => BREAKS.has(h.what))
    .sort((a, b) => a.u0 - b.u0);
  const found: [number, number][] = [];
  let u = 0;
  for (const h of cuts) {
    if (h.u0 > u) found.push([u, h.u0]);
    u = Math.max(u, h.u1);
  }
  if (u < fr.w.length) found.push([u, fr.w.length]);
  return found;
};

/** One slab of a cornice along the wall, broken round the neons, its ends mitred round the corners. */
const slab = (fr: Front, part: string, y0: number, y1: number, out: number, color: Rgba, faces: string, metal = false): void => {
  const reach = Math.max(1e-3, out);
  for (const [a, b] of runs(fr, y0, y1, out)) {
    const ends: [number, number] = [a === 0 ? mitre(fr.f, fr.w, "a") * reach : 0, b === fr.w.length ? mitre(fr.f, fr.w, "b") * reach : 0];
    fr.box(part, a, b, y0, y1, out, color, { faces: `${faces}${ends[0] === 0 ? "l" : ""}${ends[1] === 0 ? "r" : ""}`, ends, metal });
  }
};

/** The cornice over the ground floor: how far it stands out (m), and its top over the ground floor's. */
export const LEDGE = { out: 0.32, top: COURSE.height + COVER } as const;

/** Over the ground floor: a moulding round the old string course, and the slab on it people see from under. */
export const ledge = (fr: Front, colors: FrontColors, metal: boolean, lite: boolean): void => {
  const y = fr.f.ground;
  const color = metal ? colors.metal : colors.stucco;
  if (!lite) slab(fr, "ledge", y - COVER, y + 0.1, COURSE.out + 0.08, color, "b", metal);
  slab(fr, "ledge", lite ? y - COVER : y + 0.1, y + LEDGE.top, LEDGE.out, color, "tb", metal);
};

/** Pointed fins on the ledge, a comb's. */
export const spikes = (fr: Front, step: number, color: Rgba): void => {
  const y = fr.f.ground + LEDGE.top;
  const n = Math.floor((fr.w.length - 0.4) / step);
  const first = (fr.w.length - (n - 1) * step) / 2;
  for (let k = 0; k < n; k++) {
    const u = first + k * step;
    const h = k % 2 ? 0.24 : 0.36;
    if (!fr.taken.free(u - 0.06, u + 0.06, y, y + h, 0.3)) continue;
    fr.face([[u - 0.055, y, 0.27], [u + 0.055, y, 0.27], [u, y + h, 0.2], [u, y + h, 0.2]], [0, 0.15, 1], color, true);
    for (const s of [-1, 1]) fr.face([[u + s * 0.055, y, 0.13], [u + s * 0.055, y, 0.27], [u, y + h, 0.2], [u, y + h, 0.2]], [s, 0.15, 0], color, true);
    fr.keep("spike", u - 0.055, u + 0.055, y, y + h, 0.13, 0.27);
  }
};

export interface CorniceLook {
  /** How far the slab stands out (m). */
  readonly out: number;
  /** What hangs under it, every `step` metres: teeth, consoles, fins or nothing. */
  readonly under: "teeth" | "consoles" | "fins" | null;
  readonly step: number;
}

/** Under the eave: a frieze and a slab round the old cornice, and what carries it. */
export const cornice = (fr: Front, look: CorniceLook, colors: FrontColors, lite: boolean): void => {
  const eave = fr.f.eave - fr.f.b.base;
  const [foot, soffit, top] = [eave - TUBE_CLEAR, eave - CORNICE.slab - 0.02, eave + COVER];
  slab(fr, "cornice", foot, soffit, 0.24, colors.stucco, "b");
  slab(fr, "cornice", soffit, top, look.out, colors.stucco, "tb");
  if (lite || look.under === null) return;
  const { half, y0, out, color } = {
    teeth: { half: 0.075, y0: soffit - 0.16, out: look.out - 0.16, color: colors.stucco },
    consoles: { half: 0.1, y0: foot, out: look.out - 0.1, color: colors.stucco },
    fins: { half: 0.035, y0: foot, out: look.out - 0.08, color: colors.metal },
  }[look.under];
  const n = Math.max(1, Math.round((fr.w.length - 0.3) / look.step));
  for (let k = 0; k < n; k++) {
    const u = 0.15 + ((k + 0.5) * (fr.w.length - 0.3)) / n;
    if (fr.taken.free(u - half, u + half, y0, soffit, out)) fr.box("bracket", u - half, u + half, y0, soffit, out, color, { from: 0.24, faces: look.under === "fins" ? "lr" : "lrb", metal: look.under === "fins" });
  }
};
