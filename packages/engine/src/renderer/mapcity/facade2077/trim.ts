import type { Rgba } from "../../mesh-sink";
import { INSERT_MARK, INSERT_UV, TEETH, WORN_MARK } from "../../../npr/worn-mark";
import { type FacadeFrame, type Wall, hiddenWall, trimMeta } from "../facade-frame";
import type { Uv } from "../sink-ops";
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
const BREAKS: ReadonlySet<string> = new Set(["neon", "blade", "bracket", "footbridge", "doorway", "door", "crest"]);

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

/** The least stretch of a cornice broken off by a neon that is built (m): a shorter one read as a stump. */
export const LEAST_RUN = 1.3;

/** The stretches of the wall a cornice from `y0` to `y1` runs along: the whole wall, or what the breaks leave of it. */
const runs = (fr: Front, y0: number, y1: number, out: number): [number, number][] => {
  const cuts = fr.taken
    .hits(0, fr.w.length, y0, y1, out)
    .filter((h) => BREAKS.has(h.what))
    .sort((a, b) => a.u0 - b.u0);
  if (cuts.length === 0) return [[0, fr.w.length]];
  const found: [number, number][] = [];
  let u = 0;
  for (const h of cuts) {
    if (h.u0 - u >= LEAST_RUN) found.push([u, h.u0]);
    u = Math.max(u, h.u1);
  }
  if (fr.w.length - u >= LEAST_RUN) found.push([u, fr.w.length]);
  return found;
};

/** One slab of a cornice along the wall, broken round the neons, its ends mitred round the corners. */
const slab = (fr: Front, part: string, stretches: readonly (readonly [number, number])[], y0: number, y1: number, out: number, color: Rgba, faces: string): void => {
  const reach = Math.max(1e-3, out);
  for (const [a, b] of stretches) {
    const ends: [number, number] = [a === 0 ? mitre(fr.f, fr.w, "a") * reach : 0, b === fr.w.length ? mitre(fr.f, fr.w, "b") * reach : 0];
    fr.box(part, a, b, y0, y1, out, color, { faces: `${faces}${ends[0] === 0 ? "l" : ""}${ends[1] === 0 ? "r" : ""}`, ends });
  }
};

/** The cornice over the ground floor: how far it stands out (m), and its top over the ground floor's. */
export const LEDGE = { out: 0.32, top: COURSE.height + COVER } as const;

/** Where the ledge runs: broken off by the neons and the blades that stand through it. */
export const ledgeRuns = (fr: Front): [number, number][] => runs(fr, fr.f.ground - COVER, fr.f.ground + LEDGE.top, LEDGE.out);

/** Over the ground floor: a moulding round the old string course, the slab on it people see from under, and a console where a neon breaks it off. */
export const ledge = (fr: Front, colors: FrontColors, lite: boolean, consoles = true): void => {
  const y = fr.f.ground;
  const stretches = ledgeRuns(fr);
  // Two steps deep enough to be drawn as two: shallower ones broke into dashes.
  if (!lite) slab(fr, "ledge", stretches, y - COVER, y + 0.1, COURSE.out + 0.03, colors.stucco, "b");
  slab(fr, "ledge", stretches, lite ? y - COVER : y + 0.1, y + LEDGE.top, LEDGE.out, colors.stone, "tb");
  if (lite || !consoles) return;
  for (const [a, b] of stretches) {
    for (const u of [...(a > 0 ? [a + 0.06] : []), ...(b < fr.w.length ? [b - 0.24] : [])]) {
      if (!fr.open(u, u + 0.18, y - 0.34, y - COVER, 0.3)) continue;
      fr.box("bracket", u, u + 0.18, y - 0.34, y + 0.1, 0.3, colors.stucco, { faces: "lrb" });
      fr.taken.hold({ what: "bracket-end", u0: u, u1: u + 0.18, y0: y - 0.34, y1: y + 0.1, from: 0, to: 0.3 });
    }
  }
};

/** A comb's post on the ledge with its spike: half its width, its height and the spike's (m), where it stands on the slab. */
const POST = { half: 0.1, high: 0.32, spike: 0.34, from: 0.1, to: 0.3 } as const;

/** Posts with spikes on the ledge, as on the comb's attic: over each pier between the windows, and where a run of the ledge ends; none before `after` along the wall. */
export const posts = (fr: Front, bay: number, colors: FrontColors, after = 0): void => {
  const y = fr.f.ground + LEDGE.top;
  const { half, high, spike, from, to } = POST;
  const done: number[] = [];
  const post = (u: number): boolean => {
    if (u < after || done.some((x) => Math.abs(x - u) < 0.8) || !fr.offGlass(u - half - 0.15, u + half + 0.15, y, y + high + spike) || !fr.taken.free(u - half, u + half, y, y + high + spike, to)) return false;
    fr.box("post", u - half, u + half, y, y + high, to, colors.stucco, { from, faces: "lrt" });
    const [top, mid] = [y + high + spike, (from + to) / 2];
    fr.face([[u - half, y + high, to], [u + half, y + high, to], [u, top, mid], [u, top, mid]], [0, 0.3, 1], colors.metal);
    for (const s of [-1, 1]) fr.face([[u + s * half, y + high, from], [u + s * half, y + high, to], [u, top, mid], [u, top, mid]], [s, 0.3, 0], colors.metal);
    fr.keep("post", u - half, u + half, y + high, top, from, to);
    done.push(u);
    return true;
  };
  for (const [a, b] of ledgeRuns(fr)) {
    for (let c = 1; c * bay < b - 0.4; c++) if (c * bay > a + 0.4) post(c * bay);
    // At its ends, or past the drainpipe that runs down there.
    for (const s of [1, -1]) [0.16, 0.5].some((d) => post(s > 0 ? a + d : b - d));
  }
};

export interface CorniceLook {
  /** How far the slab stands out (m). */
  readonly out: number;
  /** What hangs under it, every `step` metres: teeth, consoles, fins or nothing. */
  readonly under: "teeth" | "consoles" | "fins" | null;
  readonly step: number;
}

/** A wall shorter than so is a jog of the outline (m): a phone leaves the teeth out there, eleven metres up. */
const JOG = 1;

/** A row of teeth on the frieze under the slab, painted by the shader on a strip a centimetre before it. */
const teeth = (fr: Front, stretches: readonly (readonly [number, number])[], soffit: number, color: Rgba): void => {
  const [, seed] = trimMeta(fr.f.style.seed);
  const [y0, y1, out] = [soffit - 0.03 - TEETH.high, soffit - 0.03, 0.25];
  const uv = (u: number, y: number): Uv => [u, INSERT_UV.high + y - (y0 + y1) / 2];
  for (const [a, b] of stretches) for (const [p, q] of fr.taken.stretches(a + 0.06, b - 0.06, y0, y1, out, 0.4)) {
    fr.face([[p, y0, out], [q, y0, out], [q, y1, out], [p, y1, out]], [0, 0, 1], color, { meta: [0, seed + WORN_MARK * INSERT_MARK.teeth], uv: [uv(p, y0), uv(q, y0), uv(q, y1), uv(p, y1)] });
    fr.keep("teeth", p, q, y0, y1, 0.24, out);
  }
};

/** Under the eave: a frieze and a slab round the old cornice, and what carries it. */
export const cornice = (fr: Front, look: CorniceLook, colors: FrontColors, lite: boolean): void => {
  const eave = fr.f.eave - fr.f.b.base;
  const [foot, soffit, top] = [eave - TUBE_CLEAR, eave - CORNICE.slab - 0.02, eave + COVER];
  slab(fr, "cornice", runs(fr, foot, soffit, 0.24), foot, soffit, 0.24, colors.stucco, "b");
  slab(fr, "cornice", runs(fr, soffit, top, look.out), soffit, top, look.out, colors.stone, "tb");
  if (look.under !== "teeth" && !(lite && fr.w.length < JOG)) teeth(fr, runs(fr, foot, soffit, 0.24), soffit, colors.stucco);
  if (lite || look.under === null) return;
  const { half, y0, out, color } = {
    teeth: { half: 0.075, y0: soffit - 0.16, out: look.out - 0.16, color: colors.stucco },
    consoles: { half: 0.1, y0: foot, out: look.out - 0.1, color: colors.stucco },
    fins: { half: 0.05, y0: foot, out: look.out - 0.08, color: colors.metal },
  }[look.under];
  const n = Math.max(1, Math.round((fr.w.length - 0.3) / look.step));
  for (let k = 0; k < n; k++) {
    const u = 0.15 + ((k + 0.5) * (fr.w.length - 0.3)) / n;
    if (fr.taken.free(u - half, u + half, y0, soffit, out)) fr.box("bracket", u - half, u + half, y0, soffit, out, color, { from: 0.24, faces: look.under === "fins" ? "lr" : "lrb" });
  }
};
