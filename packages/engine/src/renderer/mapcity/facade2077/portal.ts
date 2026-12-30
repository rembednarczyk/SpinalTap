import type { Rgba } from "../../mesh-sink";
import { dimmed } from "./cartouche";
import { clinicCrest } from "./clinic-crest";
import { type FrontColors, scaled } from "./family";
import type { FacadeFrame, Wall } from "../facade-frame";
import type { WallPlate } from "../wall-plates";
import type { Block, Corner, Front } from "./front";
import { frieze } from "./inserts";
import type { Opening } from "./openings";
import { FRAME_GAP } from "./parts";
import { turnedPiece } from "./relief";

/**
 * The clinic's portal (ADR-0143 P3a-3), piece by piece from the vision's kit (`kit/fasady.js`, `portal`): a turned column on a
 * pedestal at each side of the door, a beam with the net's frieze over them, and on its cornice the two arched arms of a broken
 * gable, open under them, each with a drum at its head and a finial on its back; between the drums a panel with the cartouche.
 */
export const PORTAL = {
  /** The columns: how far their middle is out of the opening and from the wall, a shaft's radius, half a pedestal, how far out it stands and its height (m). */
  column: { off: 0.255, axis: 0.105, r: 0.145, pedestal: 0.25, out: 0.28, foot: 0.86 },
  /** The beam: over the door's top, its height, how far its ends go past the columns' middles, how far out; and the cornice on it. */
  beam: { over: 0.17, high: 0.36, past: 0.13, out: 0.36, slab: 0.09, reach: 0.08, lip: 0.5 },
  /** The gable's arms: how near the axis they end and how high they rise; the drum at the head of each: its radius, from where to where out; the finial: how far in from an arm's foot, how far out, its height. */
  arm: { gap: 0.6, rise: 0.52, drum: { r: 0.15, from: 0.02, to: 0.61 }, finial: { in: 0.27, out: 0.33, high: 0.42 } },
  /** The panel behind the cartouche: how far out, and the vision's height of it to ours; half the cartouche's height (m). */
  panel: { out: 0.11, scale: 0.84 },
  crest: 0.47,
} as const;

/** The most any of it stands out where people walk (m): a turned column needs more than a flat one, and none walks so near the door's side. */
export const PORTAL_REACH = 0.3;

/** A column up its height: its radius to the shaft's, by the metres over its foot or, negative, under its head. The vision's profile, one ring for its two. */
const SHAFT = [[1.3, 0], [1.3, 0.1], [1, 0.13], [1, 0.6], [1.2, 0.605], [1.2, 0.645], [0.98, 0.65], [0.98, 0.7], [1.2, 0.705], [1.2, 0.745], [0.97, 0.75], [0.88, -0.36], [1.06, -0.33], [0.9, -0.29], [1.42, -0.07]] as const;

const column = (fr: Front, u: number, foot: number, head: number, colors: FrontColors, lite: boolean): void => {
  const { axis, r, pedestal: p, out, foot: y } = PORTAL.column;
  const stone = colors.stucco;
  // The strip of the wall behind it, over the edge of the pane the doorway cut.
  fr.box("portal", u - p, u + p, y, head, 0.03, scaled(stone, 0.5), { faces: "" });
  // The pedestal: smooth pale blocks, or its foot was lost in the coursed stone of the wall.
  const block = { meta: fr.clean };
  const pale = dimmed(stone, 1.45);
  fr.box("portal", u - p + 0.03, u + p - 0.03, foot, y, out - 0.03, pale, { ...block, faces: lite ? "" : "lr" });
  fr.box("portal", u - p, u + p, y - 0.09, y, out, pale, { ...block, faces: lite ? "b" : "lrtb" });
  if (!lite) fr.box("portal", u - p, u + p, foot, 0.12, out, pale, { ...block, faces: "lrt" });
  const rows = SHAFT.map(([k, at]) => [k * r, at < 0 ? head - y + at : at] as const);
  // A phone's is of four sides, its base, its shaft and its head.
  turnedPiece(fr, u, y, axis, lite ? [rows[0]!, rows[2]!, rows[11]!, rows[14]!] : rows, lite ? 4 : 7, lite ? 0 : 0.7, stone);
  // The light down its side to the lamps, under the rings and over them: a fifth of its width.
  if (!lite) for (const [a, b] of [[2, 3], [10, 11]] as const) {
    const at = (k: number, t: number): Corner => [u - Math.sin(t) * (rows[k]![0] + 0.004), y + rows[k]![1], axis + Math.cos(t) * (rows[k]![0] + 0.004)];
    fr.face([at(a, 0.85), at(a, 0.5), at(b, 0.5), at(b, 0.85)], [-0.6, 0, 0.8], dimmed(stone, 1.9), { meta: fr.clean });
  }
  fr.keep("portal", u - 1.24 * r, u + 1.24 * r, y, head - 0.36, 0, axis + 1.24 * r);
  fr.box("portal", u - p, u + p, head - 0.07, head, 0.34, stone, { faces: lite ? "b" : "lrb" });
};

/** An arm's section from its underside up: over its line and out from the wall (the kit's `listwa`). */
const SECTION = [[0, 0.1], [0, 0.34], [0.05, 0.37], [0.1, 0.44], [0.17, 0.47], [0.19, 0.05]] as const;
/** What each strip of it has of the stone's light, and where it faces. */
const STRIPS = [[0.49, [0, -0.3, 1]], [0.92, [0, 0, 1]], [0.7, [0, -0.3, 1]], [1.2, [0, 0, 1]], [1.2, [0, 1, 0.15]]] as const;

/** A finial's outline: its radius at each share of its height (the kit's urn under a spike). */
const FINIAL = [[0.08, 0], [0.035, 0.14], [0.085, 0.4], [0.06, 0.62], [0.022, 0.72], [0.002, 1]] as const;

/** One arm of the gable from the cornice's end up to its drum, the wall seen under it; the other is its mirror. */
/** A phone's arm: one body without a gap, its dark underside and its face. */
const LITE = { section: [[0, 0.08], [0, 0.42], [0.19, 0.42]], strips: [[0.66, [0, -0.3, 1]], [1.05, [0, 0, 1]]] } as const;

const arm = (fr: Front, mid: number, long: number, y: number, s: -1 | 1, stone: Rgba, lite: boolean): void => {
  const { gap, rise, drum, finial } = PORTAL.arm;
  const n = lite ? 5 : 7;
  const [section, strips] = lite ? [LITE.section, LITE.strips] : [SECTION, STRIPS];
  const over = (t: number): number => y + rise * Math.sin((Math.PI * t) / 2);
  const at = (k: number): readonly [number, number] => [mid + s * (long - ((long - gap) * k) / n), over(k / n)];
  for (let k = 0; k < n; k++) {
    const pair = [at(k), at(k + 1)] as const;
    const [[a, ya], [b, yb]] = s < 0 ? pair : [pair[1], pair[0]];
    const lean = (yb - ya) / (b - a);
    for (const [i, [tone, [, up, out]]] of strips.entries()) {
      const [[p, o], [q, w]] = [section[i]!, section[i + 1]!];
      fr.face([[a, ya + p, o], [b, yb + p, o], [b, yb + q, w], [a, ya + q, w]], [-lean * up, up, out], dimmed(stone, tone), { meta: fr.clean });
    }
  }
  const foot = mid + s * long;
  if (!lite) fr.face([[foot, y, 0.05], [foot, y, 0.36], [foot, y + 0.17, 0.46], [foot, y + 0.17, 0.05]], [s, 0, 0], stone);
  const [u, v] = [at(n)[0], at(n)[1] + 0.05];
  const sides = lite ? 8 : 12;
  const ring = (r: number, o: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + r * Math.cos((2 * Math.PI * i) / sides), v + r * Math.sin((2 * Math.PI * i) / sides), o]);
  const { r, from, to } = drum;
  // Its side lies in the light of the street, as the arm's underside does: turned down to the ground it was black.
  const [back, front] = [ring(r, from), ring(r, to - 0.02)];
  if (!lite) for (const [i, p] of back.entries()) {
    const j = (i + 1) % sides;
    const t = (2 * Math.PI * (i + 0.5)) / sides;
    fr.face([p, back[j]!, front[j]!, front[i]!], [Math.cos(t), Math.max(Math.sin(t), -0.35), 1], dimmed(stone, 0.78 + 0.12 * Math.sin(t)), { meta: fr.clean });
  }
  // Its face is a paler round in a dark one, as the ink goes round it in the kit.
  fr.ribbon(ring(r, to - 0.02).map((p, i) => [ring(r * 0.84, to)[i]!, p] as const), dimmed(stone, 0.55), true, fr.clean);
  fr.shell([ring(r * 0.84, to), ring(0, to + 0.005)], dimmed(stone, 1.15), true, fr.clean);
  // The finial on its back, its foot in it.
  const t = finial.in / (long - gap);
  turnedPiece(fr, mid + s * (long - finial.in), over(t) + 0.16, finial.out, FINIAL.map(([w, h]) => [w, h * finial.high] as const).filter((_, i) => !lite || i % 2 === 0 || i === 5), lite ? 3 : 6, lite ? 0 : 0.5, stone);
};

/** The right half of the panel's outline, from its foot up: beside the axis and over the cornice (the kit's `relief`, narrower, so the scrolls are its edge). */
const PANEL = [[0.3, -0.02], [0.33, 0.3], [0.29, 0.8], [0.16, 0.98], [0, 1.08]] as const;

const panel = (fr: Front, mid: number, y: number, stone: Rgba, lite: boolean): void => {
  const { out, scale } = PORTAL.panel;
  for (let k = 0; k + 1 < PANEL.length; k++) {
    const [[a, p], [b, q]] = [PANEL[k]!, PANEL[k + 1]!];
    const [lo, hi] = [y + p * scale, y + q * scale];
    fr.face(b === 0 ? [[mid - a, lo, out], [mid + a, lo, out], [mid, hi, out], [mid, hi, out]] : [[mid - a, lo, out], [mid + a, lo, out], [mid + b, hi, out], [mid - b, hi, out]], [0, 0, 1], stone, { meta: fr.clean });
    if (!lite) for (const s of [-1, 1]) fr.face([[mid + s * a, lo, 0], [mid + s * a, lo, out], [mid + s * b, hi, out], [mid + s * b, hi, 0]], [s * (hi - lo), a - b, 0], stone, { meta: fr.clean });
  }
};

/** Builds the portal round the clinic's door, and holds its place; the ledge ends at its sides, so under both arms one sees the wall. */
export const portico = (fr: Front, o: Opening, colors: FrontColors, lite: boolean): void => {
  const { column: c, beam, arm: r } = PORTAL;
  const mid = (o.u0 + o.u1) / 2;
  const half = (o.u1 - o.u0) / 2 + c.off;
  const foot = fr.f.b.foot - fr.f.b.base - 0.2;
  const y0 = o.top + beam.over;
  const [y1, long] = [y0 + beam.high, half + beam.past];
  const top = y1 + beam.slab;
  const end = long + beam.reach;
  for (const s of [-1, 1] as const) {
    column(fr, mid + s * half, foot, y0, colors, lite);
    fr.taken.hold({ what: "column", u0: mid + s * half - c.pedestal, u1: mid + s * half + c.pedestal, y0: foot, y1: y0, from: 0, to: PORTAL_REACH });
  }
  // The underside of the doorway's lintel (`doorwayFrames` leaves it out): one saw the lit panes behind it as a bright slit.
  const [a, b, under] = [o.u0 + 0.14, o.u1 - 0.14, o.top - 0.142];
  fr.face([[a, under, 0], [b, under, 0], [b, under, 0.13], [a, under, 0.13]], [0, -1, 0], scaled(colors.stucco, 0.3));
  fr.box("beam", mid - long, mid + long, y0, y1, beam.out, colors.stucco, { faces: lite ? "b" : "lrb" });
  fr.box("beam", mid - end, mid + end, y1, top, beam.lip, colors.stucco, { faces: lite ? "b" : "lrtb" });
  // A phone's frame round the door leaves a strip of the panes behind it to be seen under the beam.
  if (lite) fr.box("portal", mid - half, mid + half, o.top, y0, 0.03, scaled(colors.stucco, 0.6), { faces: "" });
  frieze(fr, mid - half + 0.04, mid + half - 0.04, y0 + 0.035, y1 - 0.03, beam.out + 0.006, dimmed(colors.stucco, 1.3));
  const [paler, crest] = [dimmed(colors.stucco, 1.3), PORTAL.crest];
  panel(fr, mid, top, dimmed(paler, 0.85), lite);
  for (const s of [-1, 1] as const) arm(fr, mid, end - 0.02, top, s, paler, lite);
  clinicCrest(fr, mid, top + 0.93 * crest, crest, PORTAL.panel.out, lite);
  fr.keep("gable", mid - end, mid + end, top, top + r.rise + 0.2, 0, r.drum.to);
  fr.taken.hold({ what: "beam", u0: mid - end, u1: mid + end, y0, y1: top, from: 0, to: beam.lip });
  fr.taken.hold({ what: "gable", u0: mid - end, u1: mid + end, y0: top, y1: top + r.rise + 0.32, from: 0, to: 0.62 });
  fr.taken.hold({ what: "crest", u0: mid - end, u1: mid + end, y0: top, y1: top + 0.8, from: 0, to: 0.32 });
};

/** The building with its old string course left out from end to end of the portal's beams, as round a neon of the game's: it ran on under the right arm alone. */
export const openCourse = (f: FacadeFrame, built: ReadonlyMap<Wall, readonly Block[]>): FacadeFrame => {
  const plates = [...built].flatMap(([w, blocks]): WallPlate[] => {
    const beams = blocks.filter((b) => b.part === "beam");
    if (beams.length === 0) return [];
    // In the middle of the course's depth.
    const at = (u: number) => ({ x: w.a.x + ((w.b.x - w.a.x) * u) / w.length + 0.06 * w.nx, z: w.a.z + ((w.b.z - w.a.z) * u) / w.length + 0.06 * w.nz });
    const y = f.b.base + Math.max(...beams.map((b) => b.y1));
    return [{ a: at(Math.min(...beams.map((b) => b.u0))), b: at(Math.max(...beams.map((b) => b.u1))), bottom: y, top: y + PORTAL.arm.rise }];
  });
  return plates.length > 0 ? { ...f, b: { ...f.b, plates: [...(f.b.plates ?? []), ...plates] } } : f;
};

/** The foot of the beam over a door's opening, for whoever asks (m over its top). */
export const beamOver = PORTAL.beam.over + FRAME_GAP;
