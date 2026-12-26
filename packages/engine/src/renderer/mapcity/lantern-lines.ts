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
  { x: 246, cables: [[245.13, 8.8, -58.15, 243.11, 6.64, -76.63, 0], [245.38, 8.4, -58.19, 246.22, 7.23, -77.59, 3], [245.38, 9, -58.19, 252.82, 6.66, -79.59, 2]] },
  { x: 256, cables: [[256.06, 8.78, -59.99, 249.32, 7.28, -78.55, 4], [256.31, 6.98, -60.03, 256.18, 8.62, -80.59, 2], [256.06, 8.18, -59.99, 263.32, 7.53, -82.66, 1]] },
  { x: 266, cables: [[266.66, 9.16, -61.84, 259.24, 8.54, -81.48, 3], [267.4, 9.16, -61.97, 265.86, 7.33, -83.26, 1], [265.68, 8.55, -61.66, 272.53, 6.5, -85.38, 0]] },
  { x: 276, cables: [[274.78, 6.9, -63.47, 268.48, 8.73, -84.09, 2], [274.54, 7.9, -63.4, 276.34, 7.86, -86.59, 0], [275.74, 7.32, -63.72, 293.99, 6.1, -91.35, 4]] },
  { x: 286, cables: [[285.42, 7.19, -66.24, 278.49, 8.96, -87.27, 1]] },
  { x: 296, cables: [[296.77, 7.08, -69.35, 293.74, 6.9, -91.3, 0], [297.01, 7.68, -69.42, 299.37, 5.71, -92.5, 3], [297.49, 7.08, -69.55, 304.01, 6.64, -93.5, 2]] },
  { x: 304, cables: [[304.88, 6.24, -71.35, 299.37, 6.31, -92.5, 4], [304.88, 8.84, -71.35, 304.01, 6.04, -93.5, 2], [304.88, 8.04, -71.35, 310.3, 5.42, -94, 1], [304.88, 7.04, -71.35, 316.05, 8.02, -94, null]] },
  { x: 313, cables: [[314.34, 5.92, -72.22, 307.05, 8.02, -94, 1], [315.09, 8.32, -72.26, 310.3, 6.62, -94, 4], [314.59, 7.32, -72.24, 320.55, 7.82, -94, 3], [314.59, 6.72, -72.24, 326.86, 6.41, -94.58, null]] },
  { x: 323, cables: [[321.45, 5.5, -72.5, 316.55, 5.22, -94, 3], [321.2, 6.7, -72.5, 323.3, 8.22, -94, 1], [321.45, 8.5, -72.5, 329.33, 5.6, -95.01, 0], [321.2, 7.7, -72.5, 333.76, 5.62, -95.77, null]] },
  { x: 333, cables: [[333.49, 7.4, -71.84, 325.3, 8.42, -94, 0], [332.74, 6.84, -71.88, 332.78, 6.47, -95.6, 3], [334.99, 6.74, -71.75, 346.22, 5.26, -99.24, 2], [332.49, 7.04, -71.89, 345.49, 6.26, -99.06, null]] },
  { x: 346, cables: [[338.06, 5.63, -71.26, 332.04, 5.51, -95.48, 2], [338.43, 7.23, -70.91, 349.13, 6.28, -99.96, 0], [338.06, 6.03, -71.26, 352.53, 7.08, -100.79, 4]] },
  { x: 357, cables: [[356.5, 6.86, -80.15, 348.16, 5.46, -99.72, 1], [357.74, 6.9, -80.34, 355.44, 7.5, -101.51, 4], [355.02, 6.2, -79.92, 367.27, 8.45, -105.83, 3]] },
  { x: 369, cables: [[366.1, 6.58, -84.92, 359.81, 7.14, -102.58, 0], [367.59, 6.98, -85.09, 371.26, 7.5, -106.06, 3], [366.1, 6.58, -84.92, 379.58, 6, -106.54, 2]] },
  { x: 384, cables: [[383.4, 8.56, -89.21, 378.25, 8.98, -106.46, 4], [383.65, 5.36, -89.24, 383.57, 6.88, -106.8, 2], [384.15, 6.16, -89.3, 390.06, 7.52, -107.22, 1]] },
  { x: 402, cables: [[395.03, 6.88, -89.22, 395.31, 8.1, -107.57, 3], [394.53, 7.88, -89.18, 402.5, 8.4, -108.01, 1], [395.03, 8.08, -89.22, 407, 8.04, -108.08, 0]] },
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
