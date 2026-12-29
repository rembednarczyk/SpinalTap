import type { Rgba } from "../../mesh-sink";
import { CREST, cartouche } from "./cartouche";
import { type FrontColors, STONE, scaled } from "./family";
import type { Corner, Front } from "./front";
import { frieze } from "./inserts";
import type { Opening } from "./openings";
import { FRAME_GAP } from "./parts";

/**
 * The clinic's portal (ADR-0143 P3a-3), as the vision's kit has it (`kit/fasady.js`, `portal`): a half column on a pedestal at
 * each side of the door, a beam with the net's frieze over them, and on its cornice the two runs of a broken gable that carry
 * the cartouche with the goat between their drums, on the door's own axis.
 */
export const PORTAL = {
  /** The columns: how far their middle is out of the opening, half their width, how far out they stand where people walk, half a pedestal and its height (m). */
  column: { off: 0.205, half: 0.135, out: 0.118, pedestal: 0.2, foot: 0.9 },
  /** The beam: over the door's top, its height, how far its ends go past the columns' middles, how far out; and the cornice on it. */
  beam: { over: 0.17, high: 0.32, past: 0.145, out: 0.26, slab: 0.09, reach: 0.08, lip: 0.36 },
  /** The gable's runs: how near the axis they end, how high they rise, how thick and how far out they are; the drum at the head of each, its radius. */
  run: { gap: 0.68, rise: 0.46, thick: 0.2, out: 0.34, ball: 0.135 },
  /** The vision's height of the cartouche between them (m), how far its foot hangs before the cornice, and how much farther out than on a wall it stands for that. */
  crest: 1.13,
  hang: 0.13,
  before: 0.24,
} as const;

/** A column's outline up it: how wide it is to its half, by the metres over its foot or, negative, under its head; a ring at its middle. */
const SHAFT = [[0, 1.2], [0.07, 1.2], [0.12, 0.98], [0.62, 0.97], [0.63, 1.16], [0.69, 1.16], [0.7, 0.95], [-0.36, 0.88], [-0.34, 1.12], [-0.29, 0.88], [-0.15, 1.1], [-0.09, 1.42]] as const;

const column = (fr: Front, u: number, foot: number, head: number, colors: FrontColors): void => {
  const { half, out, pedestal, foot: y } = PORTAL.column;
  // The strip of the wall behind it, over the edge of the pane the doorway cut.
  fr.box("portal", u - pedestal, u + pedestal, y, head, 0.03, scaled(colors.stucco, 0.42), { faces: "" });
  fr.box("portal", u - pedestal, u + pedestal, foot, y, 0.105, colors.stucco, { faces: "lr" });
  fr.box("portal", u - pedestal, u + pedestal, y - 0.1, y, 0.119, colors.stucco, { faces: "lrtb" });
  fr.shell(SHAFT.map(([at, k]): Corner[] => Array.from({ length: 5 }, (_, i) => {
    const t = Math.PI * (1 - i / 4);
    return [u + Math.cos(t) * half * k, at < 0 ? head + at : y + at, 0.03 + Math.sin(t) * (out - 0.03) * Math.min(1, 0.82 * k)];
  })), colors.stucco, false, fr.clean);
  fr.box("portal", u - pedestal, u + pedestal, head - 0.09, head, 0.24, colors.stucco, { faces: "lrb" });
};

/** The same on a phone: a pedestal, a shaft between two dark lines, a head. */
const plainColumn = (fr: Front, u: number, foot: number, head: number, colors: FrontColors): void => {
  const { half, out, pedestal, foot: y } = PORTAL.column;
  for (const [h, a, b, o, c] of [[pedestal, foot, y, out, colors.stucco], [pedestal, y, head, 0.03, scaled(colors.stucco, 0.4)], [half * 0.92, y, head, out, colors.stucco], [pedestal, head - 0.14, head, out, colors.stucco]] as const) {
    fr.face([[u - h, a, o], [u + h, a, o], [u + h, b, o], [u - h, b, o]], [0, 0, 1], c, { meta: fr.clean });
    fr.keep("portal", u - h, u + h, a, b, 0, o);
  }
};

/** How much of the stucco's light the runs' underside and the field behind them have. */
const SOFFIT = { under: 0.5, field: 0.62 } as const;

/** One run of the gable: a stone arm from the cornice's end up to its drum, the field set back under it; the other is its mirror. */
const run = (fr: Front, mid: number, long: number, y: number, s: -1 | 1, color: Rgba, lite: boolean): void => {
  const { gap, rise, thick, out, ball } = PORTAL.run;
  const [n, back] = [lite ? 4 : 6, 0.12];
  const at = (k: number): readonly [number, number] => [mid + s * (long - ((long - gap) * k) / n), y + rise * Math.sin((Math.PI * k) / (2 * n))];
  const paint = { meta: fr.clean };
  for (let k = 0; k < n; k++) {
    const pair = [at(k), at(k + 1)] as const;
    const [[a, ya], [b, yb]] = s < 0 ? pair : [pair[1], pair[0]];
    fr.face([[a, y, back], [b, y, back], [b, yb, back], [a, ya, back]], [0, 0, 1], scaled(color, SOFFIT.field), paint);
    // Its underside lies in the light of the street as its face does: turned down to the ground it was a black wire.
    fr.face([[a, ya, back], [b, yb, back], [b, yb, out], [a, ya, out]], [0, -0.4, 1], scaled(color, SOFFIT.under), paint);
    fr.face([[a, ya, out], [b, yb, out], [b, yb + thick, out], [a, ya + thick, out]], [0, 0, 1], color, paint);
    if (!lite) fr.face([[a, ya + thick, 0], [b, yb + thick, 0], [b, yb + thick, out], [a, ya + thick, out]], [-(yb - ya) / (b - a), 1, 0], color);
  }
  const foot = mid + s * long;
  if (!lite) fr.face([[foot, y, 0], [foot, y, out], [foot, y + thick, out], [foot, y + thick, 0]], [s, 0, 0], color);
  // The drum covers the arm's whole end.
  const [u, top] = at(n);
  const v = top + thick / 2;
  const sides = lite ? 8 : 16;
  const ringAt = (r: number, o: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + s * r * Math.cos((2 * Math.PI * i) / sides), v + r * Math.sin((2 * Math.PI * i) / sides), o]);
  fr.shell(lite ? [ringAt(ball, out + 0.05), ringAt(0.004, out + 0.06)] : [ringAt(ball, back), ringAt(ball, out + 0.03), ringAt(0.72 * ball, out + 0.08), ringAt(0.004, out + 0.1)], color, true, fr.clean);
};

/** Builds the portal round the clinic's door, and holds its place; the ledge breaks round the cartouche alone, behind the runs. */
export const portico = (fr: Front, o: Opening, colors: FrontColors, lite: boolean): void => {
  const { column: c, beam, run: r } = PORTAL;
  const mid = (o.u0 + o.u1) / 2;
  const half = (o.u1 - o.u0) / 2 + c.off;
  const foot = fr.f.b.foot - fr.f.b.base - 0.2;
  const y0 = o.top + beam.over;
  const [y1, long] = [y0 + beam.high, half + beam.past];
  const top = y1 + beam.slab;
  for (const s of [-1, 1] as const) {
    (lite ? plainColumn : column)(fr, mid + s * half, foot, y0, colors);
    fr.taken.hold({ what: "column", u0: mid + s * half - c.pedestal, u1: mid + s * half + c.pedestal, y0: foot, y1: y0, from: 0, to: 0.24 });
  }
  fr.box("beam", mid - long, mid + long, y0, y1, beam.out, colors.stucco, { faces: lite ? "b" : "lrb" });
  fr.box("beam", mid - long - beam.reach, mid + long + beam.reach, y1, top, beam.lip, colors.stucco, { faces: lite ? "b" : "lrtb" });
  // A phone's frame round the door leaves a strip of the panes behind it to be seen under the beam.
  if (lite) fr.box("portal", mid - half, mid + half, o.top, y0, 0.03, scaled(colors.stucco, 0.6), { faces: "" });
  frieze(fr, mid - half + 0.04, mid + half - 0.04, y0 + 0.04, y1 - 0.035, beam.out + 0.006);
  // Behind the cartouche the wall is whole again, where the ledge and the old string course end.
  fr.box("beam", mid - r.gap - 0.04, mid + r.gap + 0.04, top, top + r.rise + 0.1, CREST.stand, colors.stone, { faces: lite ? "" : "t" });
  for (const s of [-1, 1] as const) run(fr, mid, long + beam.reach - 0.02, top, s, colors.stucco, lite);
  cartouche(fr, mid, top - PORTAL.hang + CREST.down * PORTAL.crest, PORTAL.crest, colors, true, lite, PORTAL.before);
  fr.keep("gable", mid - long - beam.reach, mid + long + beam.reach, top, top + r.rise + r.thick + 0.1, 0, r.out + 0.1);
  fr.taken.hold({ what: "beam", u0: mid - long - beam.reach, u1: mid + long + beam.reach, y0, y1: top, from: 0, to: beam.lip });
  fr.taken.hold({ what: "gable", u0: mid - long - beam.reach, u1: mid + long + beam.reach, y0: top, y1: top + r.rise + r.thick + 0.2, from: 0, to: 0.62 });
  fr.taken.hold({ what: "crest", u0: mid - r.gap + 0.1, u1: mid + r.gap - 0.1, y0: top, y1: top + 0.8, from: 0, to: 0.32 });
};

/** The foot of the beam over a door's opening, for whoever asks (m over its top). */
export const beamOver = PORTAL.beam.over + FRAME_GAP;
