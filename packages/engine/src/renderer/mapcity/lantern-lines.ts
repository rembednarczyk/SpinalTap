import type { Vec } from "../mesh-sink";
import type { Span, SpanCable } from "./canyon-plan";
import { cablePoint } from "./canyon-plan";
import { onStretch } from "./neon-curtain";
import type { Box2 } from "./polygon";

/**
 * The fans of lantern cables down the deptak of the full look (ADR-0143 P3b-3, `?look=elewacje`), after the sketch of the
 * look: from a stretch of the northern fronts three cables spread to the southern ones, four by the clinic's crossing,
 * strung with lanterns of one colour each at even steps. They hang there instead of what chance hung (`quietSpans`).
 *
 * A table and no draw: each place was searched once among the drawn fronts, clear of the windows, the signs, the balconies,
 * the curtains' rods, the crowns of the trees and the screens, so that the superstructures over the street stay in sight;
 * `test/lantern-lines.test.ts` holds it to all of that against the city as it is drawn.
 */

/** The lanterns' colours: amber, magenta, turquoise, vermilion and violet. */
export const LANTERN_COLORS = ["#ffa410", "#ff2470", "#00d8f4", "#ff3a26", "#a04cff"] as const;

/** A lantern: its width and height, how far its middle hangs under the cable; along the cable from the wall to the first, from one to the next, and the least left before the other wall (m). */
export const LANTERN = { wide: 0.23, high: 0.31, hang: 0.27, first: 0.8, every: 1.55, last: 0.6 } as const;
/** How far a cable sags: this much, and this share of its length. */
export const LINE_SAG = { least: 0.35, share: 0.035 } as const;

/** A cable: its northern end and its southern one (world x, y, z), and the colour of its lanterns (null: a bare one). */
type Line = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, color: number | null];

/** Every fan by the place along the street it stands for in the sketch (world x). */
export const LANTERN_FANS: readonly { readonly x: number; readonly cables: readonly Line[] }[] = [
  { x: 246, cables: [[245.38, 7.8, -58.19, 243.11, 7.64, -76.63, 0], [245.38, 9, -58.19, 246.22, 7.63, -77.59, 3], [247.1, 7.8, -58.47, 252.58, 6.66, -79.52, 2]] },
  { x: 256, cables: [[257.3, 8.36, -60.2, 250.19, 7.48, -78.81, 4], [258.04, 8.16, -60.33, 254.74, 8.66, -80.16, 2], [257.3, 9.16, -60.2, 262.84, 6.13, -82.52, 1]] },
  { x: 266, cables: [[265.92, 8.95, -61.71, 257.8, 7.18, -81.06, 3], [266.41, 7.36, -61.8, 265.62, 8.93, -83.18, 1], [264.69, 6.74, -61.49, 273.48, 7.08, -85.68, 0]] },
  { x: 276, cables: [[274.05, 7.9, -63.28, 269.43, 7.92, -84.39, 2], [275.02, 8.3, -63.53, 276.34, 7.86, -86.59, 0], [275.74, 7.32, -63.72, 293.99, 6.1, -91.35, 4]] },
  { x: 286, cables: [[285.42, 7.19, -66.24, 278.49, 8.76, -87.27, 1]] },
  { x: 296, cables: [[297.01, 7.08, -69.42, 295.94, 5.3, -91.77, 0], [297.25, 7.68, -69.49, 299.37, 5.71, -92.5, 3], [299.17, 8.48, -70.04, 304.01, 6.24, -93.5, 2]] },
  { x: 304, cables: [[304.39, 5.64, -71.29, 296.43, 7.5, -91.87, 4], [304.88, 5.84, -71.35, 304.01, 7.04, -93.5, 2], [304.88, 6.44, -71.35, 310.05, 6.82, -94, 1], [304.88, 8.64, -71.35, 315.55, 7.02, -94, null]] },
  { x: 313, cables: [[313.1, 7.77, -72.16, 307.3, 7.42, -94, 1], [311.6, 5.8, -72.08, 312.05, 8.22, -94, 4], [312.85, 6.97, -72.14, 317.8, 8.22, -94, 3], [312.85, 7.37, -72.14, 325.3, 8.02, -94, null]] },
  { x: 323, cables: [[323.95, 8.7, -72.5, 320.55, 7.62, -94, 3], [324.45, 7.7, -72.5, 325.05, 8.82, -94, 1], [326.45, 6.3, -72.5, 328.09, 5.4, -94.8, 0], [324.45, 7.1, -72.5, 333.76, 6.42, -95.77, null]] },
  { x: 333, cables: [[332.24, 6.84, -71.91, 329.08, 5.59, -94.97, 0], [331.99, 7.44, -71.92, 332.28, 6.91, -95.52, 3], [332.24, 5.64, -71.91, 348.16, 5.86, -99.72, 2], [332.49, 6.64, -71.89, 346.22, 5.46, -99.24, null]] },
  { x: 346, cables: [[352.79, 6.36, -79.58, 344.28, 7.64, -98.76, 2], [353.04, 6.96, -79.61, 348.16, 6.06, -99.72, 0], [355.02, 6.2, -79.92, 352.05, 5.68, -100.67, 4]] },
  { x: 357, cables: [[356.5, 6.66, -80.15, 350.1, 7.08, -100.19, 1], [356.99, 6.86, -80.23, 357.14, 6.9, -101.92, 4], [356.5, 6.06, -80.15, 367.27, 8.25, -105.83, 3]] },
  { x: 369, cables: [[369, 8.59, -85.35, 367.27, 8.65, -105.83, 0], [370.74, 6.62, -85.51, 370.51, 7.7, -106.02, 3], [369.5, 8.2, -85.39, 374.51, 7.3, -106.24, 2]] },
  { x: 384, cables: [[383.9, 5.56, -89.27, 376.5, 5.34, -106.36, 4], [384.15, 5.76, -89.3, 383.82, 5.68, -106.82, 2], [383.65, 7.56, -89.24, 389.56, 8.52, -107.19, 1]] },
  { x: 402, cables: [[394.78, 8.28, -89.2, 394.81, 6.3, -107.53, 3], [394.78, 8.88, -89.2, 402.25, 6.8, -108.01, 1], [394.78, 6.88, -89.2, 407.5, 7.84, -108.08, 0]] },
];

/** A cable of a fan, as every other over the streets (`SpanCable`). */
export const lineCable = ([ax, ay, az, bx, by, bz, color]: Line): SpanCable => ({
  a: { x: ax, y: ay, z: az }, b: { x: bx, y: by, z: bz },
  sag: LINE_SAG.least + LINE_SAG.share * Math.hypot(bx - ax, by - ay, bz - az),
  lanterns: color === null ? null : LANTERN_COLORS[color]!,
});

/** All of them, once. */
export const STREET_CABLES: readonly SpanCable[] = LANTERN_FANS.flatMap((f) => f.cables.map(lineCable));

/** Steps a cable's length is measured in. */
const MEASURED = 60;
/** The middles of the lanterns on a fixed cable, at even steps along it. */
export const lanternSpots = (c: SpanCable): Vec[] => {
  if (c.lanterns === null) return [];
  const at = Array.from({ length: MEASURED + 1 }, (_, i) => cablePoint(c, i / MEASURED));
  const run = [0];
  for (let i = 1; i <= MEASURED; i++) run.push(run[i - 1]! + Math.hypot(at[i]!.x - at[i - 1]!.x, at[i]!.y - at[i - 1]!.y, at[i]!.z - at[i - 1]!.z));
  const out: Vec[] = [];
  for (let s: number = LANTERN.first, i = 1; s <= run[MEASURED]! - LANTERN.last; s += LANTERN.every) {
    while (run[i]! < s) i++;
    const p = cablePoint(c, (i - 1 + (s - run[i - 1]!) / (run[i]! - run[i - 1]!)) / MEASURED);
    out.push({ x: p.x, y: p.y - LANTERN.hang, z: p.z });
  }
  return out;
};

/** Every lantern of the fans, its middle and its colour: what the street's light is laid from (ADR-0143 P1d-2). */
export const streetLanterns = (): readonly { readonly at: Vec; readonly color: string }[] =>
  STREET_CABLES.flatMap((c) => lanternSpots(c).map((at) => ({ at, color: c.lanterns! })));

/** The fixed cables whose middle lies in a cell of the map city: that cell draws them. */
export const cablesIn = (b: Box2): SpanCable[] => STREET_CABLES.filter((c) => {
  const [x, z] = [(c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2];
  return x >= b.minX && x < b.maxX && z >= b.minZ && z < b.maxZ;
});

/** The spans of the full look: over the fans' stretch of the deptak chance hangs no cable. */
export const quietSpans = (spans: readonly Span[]): Span[] => spans.map((s) => (onStretch(s) ? { ...s, cableless: true } : s));
