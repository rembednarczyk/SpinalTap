import type { Rgba } from "../../mesh-sink";
import { CREST, cartouche } from "./cartouche";
import { type FrontColors, STONE, scaled } from "./family";
import { type Corner, type Front, shaded } from "./front";
import { frieze } from "./inserts";
import type { Opening } from "./openings";
import { FRAME_GAP } from "./parts";
import { cushion } from "./relief";

/**
 * The clinic's portal (ADR-0143 P3a-3), as the vision's kit has it (`kit/fasady.js`, `portal`): a half column on a pedestal at
 * each side of the door, a beam with the net's frieze over them, and on its cornice the two runs of a broken gable that carry
 * the cartouche with the goat between their balls, on the door's own axis.
 */
export const PORTAL = {
  /** The columns: how far their middle is out of the opening, half their width, how far out they stand where people walk, half a pedestal and its height (m). */
  column: { off: 0.18, half: 0.125, out: 0.115, pedestal: 0.165, foot: 0.62 },
  /** The beam: over the door's top, its height, how far its ends go past the columns' middles, how far out; and the cornice on it. */
  beam: { over: 0.17, high: 0.32, past: 0.17, out: 0.26, slab: 0.09, reach: 0.08, lip: 0.36 },
  /** The gable's runs: how near the axis they end, how high they rise, how thick and how far out they are; the ball at the head of each. */
  run: { gap: 0.5, rise: 0.5, thick: 0.16, out: 0.34, ball: 0.115 },
  /** The vision's height of the cartouche between them (m), and half the stretch the ledge leaves for it. */
  crest: 0.92,
} as const;

/** A column's outline up it: how wide it is to its half, by the metres over its foot or, negative, under its head. */
const SHAFT = [[0, 1.16], [0.06, 1.16], [0.1, 0.96], [0.16, 1], [-0.34, 0.86], [-0.31, 1.12], [-0.27, 0.84], [-0.07, 1.32]] as const;

const column = (fr: Front, u: number, foot: number, head: number, colors: FrontColors): void => {
  const { half, out, pedestal } = PORTAL.column;
  const y = PORTAL.column.foot;
  // The strip of the wall behind it, over the edge of the pane the doorway cut.
  fr.box("portal", u - pedestal, u + pedestal, foot, head, 0.035, scaled(colors.stucco, 0.42), { faces: "lr" });
  fr.box("portal", u - pedestal, u + pedestal, foot, y, 0.12, colors.stucco, { faces: "lrt" });
  fr.shell(SHAFT.map(([at, k]): Corner[] => Array.from({ length: 5 }, (_, i) => {
    const t = Math.PI * (1 - i / 4);
    return [u + Math.cos(t) * half * k, at < 0 || Object.is(at, -0) ? head + at : y + at, 0.035 + Math.sin(t) * Math.min(out - 0.035, out * 0.7 * k)];
  })), colors.stucco);
  fr.box("portal", u - pedestal, u + pedestal, head - 0.09, head, 0.24, colors.stucco, { faces: "lrb" });
};

/** One run of the gable: from the cornice's end up to its ball, a field set back under it. */
const run = (fr: Front, mid: number, long: number, y: number, s: -1 | 1, color: Rgba, lite: boolean): void => {
  const { gap, rise, thick, out, ball } = PORTAL.run;
  const n = lite ? 2 : 5;
  const at = (k: number): readonly [number, number] => [mid + s * (long - ((long - gap) * k) / n), y + rise * Math.sin((Math.PI * k) / (2 * n))];
  for (let k = 0; k < n; k++) {
    const pair = [at(k), at(k + 1)] as const;
    const [[a, ya], [b, yb]] = s < 0 ? pair : [pair[1], pair[0]];
    const lean = (yb - ya) / (b - a);
    fr.face([[a, ya, out], [b, yb, out], [b, yb + thick, out], [a, ya + thick, out]], [0, 0, 1], color);
    if (lite) continue;
    fr.face([[a, y, 0.16], [b, y, 0.16], [b, yb, 0.16], [a, ya, 0.16]], [0, 0, 1], scaled(color, STONE));
    fr.face([[a, ya, 0.16], [b, yb, 0.16], [b, yb, out], [a, ya, out]], [lean, -1, 0], shaded(color));
    fr.face([[a, ya + thick, 0], [b, yb + thick, 0], [b, yb + thick, out], [a, ya + thick, out]], [-lean, 1, 0], color);
  }
  const [u, top] = at(n);
  const y1 = top + thick * 0.55;
  if (!lite) for (const [e, n0] of [[u, -s], [mid + s * long, s]] as const) {
    const foot = e === u ? top : y;
    fr.face([[e, foot, 0], [e, foot, out], [e, foot + thick, out], [e, foot + thick, 0]], [n0, 0, 0], color);
  }
  cushion(fr, u, y1, ball, ball, out, 0.09, color, lite ? 6 : 10, lite ? 2 : 3);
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
    if (lite) fr.box("portal", mid + s * half - 0.13, mid + s * half + 0.13, foot, y0, 0.12, colors.stucco, { faces: "" });
    else column(fr, mid + s * half, foot, y0, colors);
    fr.taken.hold({ what: "column", u0: mid + s * half - c.pedestal, u1: mid + s * half + c.pedestal, y0: foot, y1: y0, from: 0, to: 0.24 });
  }
  fr.box("beam", mid - long, mid + long, y0, y1, beam.out, colors.stucco, { faces: lite ? "" : "lrb" });
  fr.box("beam", mid - long - beam.reach, mid + long + beam.reach, y1, top, beam.lip, colors.stucco, { faces: lite ? "" : "lrtb" });
  frieze(fr, mid - half + 0.04, mid + half - 0.04, y0 + 0.04, y1 - 0.035, beam.out + 0.006);
  // Behind the cartouche the wall is whole again, where the ledge and the old string course end.
  fr.box("beam", mid - r.gap - 0.04, mid + r.gap + 0.04, top, top + r.rise + 0.1, CREST.stand, colors.stone, { faces: lite ? "" : "t" });
  for (const s of [-1, 1] as const) run(fr, mid, long + beam.reach - 0.02, top, s, colors.stucco, lite);
  cartouche(fr, mid, top + 0.02 + CREST.down * PORTAL.crest, PORTAL.crest, colors, true, lite);
  fr.keep("gable", mid - long - beam.reach, mid + long + beam.reach, top, top + r.rise + r.thick + 0.1, 0, r.out + 0.09);
  fr.taken.hold({ what: "beam", u0: mid - long - beam.reach, u1: mid + long + beam.reach, y0, y1: top, from: 0, to: beam.lip });
  fr.taken.hold({ what: "gable", u0: mid - long - beam.reach, u1: mid + long + beam.reach, y0: top, y1: top + CREST.up * PORTAL.crest + CREST.down * PORTAL.crest, from: 0, to: 0.45 });
  fr.taken.hold({ what: "crest", u0: mid - r.gap, u1: mid + r.gap, y0: top, y1: top + 0.8, from: 0, to: 0.32 });
};

/** The foot of the beam over a door's opening, for whoever asks (m over its top). */
export const beamOver = PORTAL.beam.over + FRAME_GAP;
