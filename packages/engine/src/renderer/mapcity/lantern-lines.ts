import type { Vec } from "../mesh-sink";
import type { Span, SpanCable } from "./canyon-plan";
import { cablePoint } from "./canyon-plan";
import { onStretch } from "./neon-curtain";
import type { Box2 } from "./polygon";

/**
 * The fans of lantern cables down the deptak of the full look (ADR-0143 P3b-3, `?look=elewacje`), after the sketch of the
 * look: from a stretch of the northern fronts three cables spread to the southern ones, four by the clinic's crossing,
 * strung with lanterns of one colour each at even steps. They hang there instead of what chance hung (`quietSpans`). None is
 * tied to the church of the Holy Spirit: the last fan hangs from a mast of 2077 that stands before it (`LANTERN_MAST`).
 *
 * A table and no draw: each place was searched once among the drawn fronts, clear of the windows, the signs, the balconies,
 * the curtains' rods, the crowns of the trees and the screens, so that the superstructures over the street stay in sight;
 * `test/lantern-lines.test.ts` holds it to all of that against the city as it is drawn.
 */

/** The lanterns' colours: amber, magenta, turquoise, vermilion and violet. */
export const LANTERN_COLORS = ["#ffa410", "#ff2470", "#00d8f4", "#ff4a22", "#a04cff"] as const;

/** A lantern: its width and height, how far its middle hangs under the cable; along the cable from the wall to the first, from one to the next, and the least left before the other wall (m). */
export const LANTERN = { wide: 0.23, high: 0.31, hang: 0.27, first: 0.8, every: 1.55, last: 0.6 } as const;
/** How far a cable sags: this much, and this share of its length. */
export const LINE_SAG = { least: 0.35, share: 0.035 } as const;

/** A cable: its northern hook and its southern one on their walls (world x, y, z), the colour of its lanterns (null: a bare one), and which way either wall looks (degrees from +x to +z); where its first lantern hangs, if not at `LANTERN.first`. */
type Line = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, color: number | null, aFaces: number, bFaces: number, first?: number];

/** The mast before the church the last fan is tied to: its place, its foot and its top (world y), its thickness (m). */
export const LANTERN_MAST = { x: 394.82, z: -89.86, foot: -0.1, top: 9.45, wide: 0.18 } as const;
/** A hook: its plate on the wall, square, and its ear, whose end the cable is tied to, over the wall (m). */
export const HOOK = { plate: 0.12, thick: 0.03, reach: 0.1, ear: 0.045 } as const;

/** Every fan by the place along the street it stands for in the sketch (world x). */
export const LANTERN_FANS: readonly { readonly x: number; readonly cables: readonly Line[] }[] = [
  { x: 246, cables: [
    [245.13, 7.8, -58.15, 243.11, 7.64, -76.63, 0, -99.2, 72.8],
    [245.38, 9, -58.19, 246.22, 7.63, -77.59, 3, -99.2, 72.8],
    [247.1, 7.8, -58.47, 252.58, 6.66, -79.52, 2, -99.2, 73.5],
  ] },
  { x: 256, cables: [
    [257.3, 8.56, -60.2, 250.19, 7.48, -78.81, 4, -99.9, 73.5],
    [258.28, 8.16, -60.37, 254.74, 8.86, -80.16, 2, -99.9, 73.5],
    [258.04, 8.96, -60.33, 262.84, 6.13, -82.52, 1, -99.9, 73.8],
  ] },
  { x: 266, cables: [
    [265.92, 8.75, -61.71, 257.56, 7.18, -80.99, 3, -100.1, 73.8],
    [266.41, 8.56, -61.8, 265.62, 8.93, -83.18, 1, -100.1, 72.3],
    [264.69, 6.74, -61.49, 273.72, 7.08, -85.76, 0, -100.1, 72.3],
  ] },
  { x: 276, cables: [
    [274.05, 7.9, -63.28, 269.43, 7.92, -84.39, 2, -104.6, 72.3],
    [274.78, 8.7, -63.47, 274.91, 8.9, -86.14, 0, -104.6, 72.3],
    [275.5, 6.9, -63.66, 294.23, 7.3, -91.4, 4, -104.6, 77.9],
  ] },
  { x: 286, cables: [
    [285.9, 7.18, -66.37, 278.01, 8.99, -87.12, 1, -104.6, 72.3],
    [288.32, 8.76, -67, 296.43, 8.7, -91.87, 2, -104.6, 77.9],
  ] },
  { x: 296, cables: [
    [296.77, 7.08, -69.35, 295.94, 5.5, -91.77, 0, -105.9, 77.9, 1.575],
    [297.01, 7.48, -69.42, 299.37, 5.91, -92.5, 3, -105.9, 77.9],
    [299.65, 7.86, -70.17, 304.01, 6.84, -93.5, 2, -105.9, 77.9],
  ] },
  { x: 304, cables: [
    [307.42, 7.04, -71.66, 299.71, 7.18, -92.58, 4, -97.1, 77.9],
    [305.63, 8.04, -71.44, 307.55, 8.22, -94, 2, -97.1, 90],
    [306.82, 8.44, -71.59, 311.95, 8.22, -94, 1, -97.1, 90],
    [304.39, 5.64, -71.29, 296.43, 7.5, -91.87, null, -97.1, 77.9],
  ] },
  { x: 313, cables: [
    [312.85, 8.37, -72.14, 312.55, 8.42, -94, 1, -93, 90],
    [313.35, 8.15, -72.17, 318.55, 8.62, -94, 4, -93, 90],
    [314.84, 8.72, -72.25, 324.3, 8.42, -94, 3, -93, 90],
    [312.85, 7.57, -72.14, 306.8, 7.62, -94, null, -93, 90],
  ] },
  // This fan and the next hang below and beside the patron saint on the clinic's wall (`facade2077/mural.ts`): none before her face, her lens or her arm from ten metres, from the pavement or from forty.
  { x: 323, cables: [
    [322.79, 6.3, -72.5, 320.8, 7.62, -94, 3, -90, 90],
    [323, 5.85, -72.5, 324.55, 8.62, -94, 1, -90, 90],
    [325.13, 5.9, -72.5, 328.78, 5.99, -94.92, 0, -90, 80.2],
    [323.18, 5.8, -72.5, 331.15, 6.77, -95.32, null, -90, 80.2],
  ] },
  { x: 333, cables: [
    [331.99, 6.44, -71.92, 329.08, 6.2, -94.97, 0, -86.8, 80.2, 1.2],
    [332.2, 6, -71.91, 332.77, 6.01, -95.61, 3, -86.8, 80.2],
    [332.24, 5.64, -71.91, 343.31, 6.23, -98.52, 2, -86.8, 76.2],
    [332.65, 5.3, -71.89, 346.12, 5.46, -99.22, null, -86.8, 76.2],
  ] },
  { x: 346, cables: [
    [353.78, 7.01, -79.73, 349.23, 6.68, -99.98, 2, -98.8, 76.2],
    [354.52, 7.1, -79.84, 354.18, 5.7, -101.2, 0, -98.8, 76.2],
    [356.3, 6.64, -80.12, 357.58, 6.92, -102.03, 4, -98.8, 76.2],
  ] },
  { x: 357, cables: [
    [355.71, 7.03, -80.02, 353.5, 7.38, -101.03, 1, -98.8, 76.2],
    [357.48, 6.86, -80.31, 357.77, 7.52, -102.08, 4, -98.8, 76.2],
    [356.5, 6.06, -80.15, 367.27, 8.25, -105.83, 3, -98.8, 86.7],
  ] },
  { x: 369, cables: [
    [361.68, 6.92, -84.41, 367.07, 8.85, -105.82, 0, -96.5, 86.7],
    [362.52, 6.92, -84.51, 371.96, 7.4, -106.09, 3, -96.5, 86.7],
    [362.38, 6.14, -84.49, 376, 8.54, -106.33, 2, -96.5, 86.7],
  ] },
  { x: 384, cables: [
    [362.77, 6.54, -84.54, 381.08, 6.5, -106.64, 4, -96.5, 86.3],
    [363.37, 6.96, -84.61, 384.52, 6.5, -106.86, 2, -96.5, 86.3],
    [363.77, 6.86, -84.65, 389.36, 5.62, -107.18, 1, -96.5, 86.3],
  ] },
  { x: 402, cables: [
    [394.82, 8.36, -89.95, 394.81, 6.7, -107.53, 3, -90, 86.2],
    [394.82, 8.96, -89.95, 402.25, 6.4, -108.01, 1, -90, 89.2],
    [394.82, 7.06, -89.95, 407.5, 7.64, -108.08, 0, -90, 89.2],
  ] },
];

/** A cable's hook: where its plate lies on the wall, and which way that looks. */
export interface LineHook {
  readonly at: Vec;
  readonly n: Vec;
}
const hookAt = (x: number, y: number, z: number, faces: number): LineHook => ({ at: { x, y, z }, n: { x: Math.cos((faces * Math.PI) / 180), y: 0, z: Math.sin((faces * Math.PI) / 180) } });
const tip = ({ at, n }: LineHook): Vec => ({ x: at.x + n.x * HOOK.reach, y: at.y, z: at.z + n.z * HOOK.reach });

/** A cable of a fan, as every other over the streets (`SpanCable`), from its one hook's ear to the other's. */
export interface LineCable extends SpanCable {
  readonly hooks: readonly [LineHook, LineHook];
  /** From its northern hook to its first lantern (m): a lantern hung before the mural's face from the east, another before a house's board (G-2223). */
  readonly first: number;
}
export const lineCable = ([ax, ay, az, bx, by, bz, color, aFaces, bFaces, first = LANTERN.first]: Line): LineCable => {
  const hooks = [hookAt(ax, ay, az, aFaces), hookAt(bx, by, bz, bFaces)] as const;
  const [a, b] = [tip(hooks[0]), tip(hooks[1])];
  return { a, b, sag: LINE_SAG.least + LINE_SAG.share * Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), lanterns: color === null ? null : LANTERN_COLORS[color]!, hooks, first };
};

/** All of them, once. */
export const STREET_CABLES: readonly LineCable[] = LANTERN_FANS.flatMap((f) => f.cables.map(lineCable));

/** Steps a cable's length is measured in. */
const MEASURED = 60;
/** The middles of the lanterns on a fixed cable, at even steps along it. */
export const lanternSpots = (c: SpanCable & { readonly first?: number }): Vec[] => {
  if (c.lanterns === null) return [];
  const at = Array.from({ length: MEASURED + 1 }, (_, i) => cablePoint(c, i / MEASURED));
  const run = [0];
  for (let i = 1; i <= MEASURED; i++) run.push(run[i - 1]! + Math.hypot(at[i]!.x - at[i - 1]!.x, at[i]!.y - at[i - 1]!.y, at[i]!.z - at[i - 1]!.z));
  const out: Vec[] = [];
  for (let s: number = c.first ?? LANTERN.first, i = 1; s <= run[MEASURED]! - LANTERN.last; s += LANTERN.every) {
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
export const cablesIn = (b: Box2): LineCable[] => STREET_CABLES.filter((c) => {
  const [x, z] = [(c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2];
  return x >= b.minX && x < b.maxX && z >= b.minZ && z < b.maxZ;
});

/** The spans of the full look: over the fans' stretch of the deptak chance hangs no cable. */
export const quietSpans = (spans: readonly Span[]): Span[] => spans.map((s) => (onStretch(s) ? { ...s, cableless: true } : s));
