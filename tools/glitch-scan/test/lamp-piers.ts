import { BARRIER_THICKNESS, type BarrierKind, type StreetPropItem, barrierLayout } from "../../../packages/core/src";
import { drawnCrown } from "./lamp-walls";

/**
 * The base of a street lamp on a low wall's crown (G-1122, the curator's review of #1408), read off
 * the lamp's drawn model. On a balustrade a lantern stands on the balustrade's pier: the wall
 * widened by a few centimetres from the ground up, under a thin cap, the lamp's post straight out
 * of it. Two faults, one finding a lamp:
 * - `lamp-plinth-overhang`: the model round the crown (from `BAND_UNDER` under it to `BAND_OVER` over
 *   it) reaches more than `OVERHANG` past the wall's face, a box laid on the wall and hanging out
 *   over both its faces with nothing under it;
 * - a pedestal on a plinth: what is wider than the lamp's shaft by `WIDER` runs up unbroken from the
 *   crown higher than `BASE_HIGH`, the lamp's own pedestal stood on a plinth of its own.
 * Read from the drawn lamps, the drawn pieces and the renderer's model of each lamp (`model`), not
 * from what a fix marks on a lamp.
 */

type Finding = { readonly at: string; readonly what: string };

/** The masonry a lamp stands on (a city wall too: `lamp-on-monument-wall` holds the lamps off it). */
const HOSTS: ReadonlySet<BarrierKind> = new Set(["wall", "retaining-wall", "city-wall"]);
const STANDING: ReadonlySet<StreetPropItem["prop"]> = new Set(["lamp-pastoral", "lamp-candelabra", "lamp-modern-pole", "lamp-road", "lamp-park"]);
/** A lamp's foot within this of the crown drawn at its point stands on the wall (m). */
const ON_CROWN = 0.02;
/** How far past a wall's face a pier's cap may reach (m): a few centimetres, a cap's drip. */
const OVERHANG = 0.055;
const BAND_UNDER = 0.3;
const BAND_OVER = 0.6;
/** A slice of the model this much wider than its shaft (m, in radius) is its base; a base this high over the crown is two (m). */
const WIDER = 0.05;
const BASE_HIGH = 0.45;
/** The shaft: the narrowest slice from `SHAFT_FROM` to `SHAFT_TO` over the crown (m); the base is looked for up to `SHAFT_TO`. */
const SHAFT_FROM = 0.6;
const SHAFT_TO = 1.5;
/** Slices a metre. */
const SLICES = 50;

/** A model in its own frame (front +z, foot at the origin): its vertices' x, y, z and its triangles. */
export interface ScanModel {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
}

/** The low wall's piece drawn at the lamp's foot, where the foot stands on its crown. */
const hostUnder = (pieces: readonly StreetPropItem[], l: StreetPropItem): StreetPropItem | null =>
  pieces.find((p) => {
    const crown = drawnCrown([p], l);
    return crown !== null && Math.abs(crown - l.y) <= ON_CROWN;
  }) ?? null;

/** How far the model reaches past the wall's faces round the crown (m): its vertices across the piece, less the wall's half. */
export const overhang = (m: ScanModel, l: StreetPropItem, piece: StreetPropItem): number => {
  const half = BARRIER_THICKNESS[barrierLayout(piece.variant).kind] / 2;
  const [c, s] = [Math.cos(l.yaw), Math.sin(l.yaw)];
  const [pc, ps] = [Math.cos(piece.yaw), Math.sin(piece.yaw)];
  let out = -Infinity;
  for (let i = 0; i < m.positions.length; i += 3) {
    const [x, y, z] = [m.positions[i]!, m.positions[i + 1]!, m.positions[i + 2]!];
    if (y < -BAND_UNDER || y > BAND_OVER) continue;
    // The lamp's frame turned by its yaw (the renderer's: +z towards +x), then across the piece.
    const [dx, dz] = [l.x - piece.x + x * c + z * s, l.z - piece.z - x * s + z * c];
    out = Math.max(out, Math.abs(dx * pc - dz * ps) - half);
  }
  return out;
};

/** The radius of the model's slice at height h: the farthest point off its axis where a triangle crosses h. */
const sliceRadius = (m: ScanModel, h: number): number => {
  const p = m.positions;
  let r = 0;
  for (let t = 0; t + 2 < m.indices.length; t += 3) {
    const v = [m.indices[t]!, m.indices[t + 1]!, m.indices[t + 2]!];
    for (let e = 0; e < 3; e++) {
      const [a, b] = [v[e]! * 3, v[(e + 1) % 3]! * 3];
      const [ya, yb] = [p[a + 1]!, p[b + 1]!];
      if ((ya - h) * (yb - h) > 0 || ya === yb) continue;
      const k = (h - ya) / (yb - ya);
      r = Math.max(r, Math.hypot(p[a]! + (p[b]! - p[a]!) * k, p[a + 2]! + (p[b + 2]! - p[a + 2]!) * k));
    }
  }
  return r;
};

/** How high over the crown the model's base runs up unbroken (m): its slices wider than its shaft by `WIDER`. */
export const baseHeight = (m: ScanModel): number => {
  // Slices by whole steps (k / SLICES), so a slice falls on a face's height exactly.
  let shaft = Infinity;
  for (let k = Math.round(SHAFT_FROM * SLICES); k <= SHAFT_TO * SLICES; k++) shaft = Math.min(shaft, sliceRadius(m, k / SLICES));
  let k = 0;
  while (k < SHAFT_TO * SLICES && sliceRadius(m, (k + 1) / SLICES) > shaft + WIDER) k++;
  return k / SLICES;
};

/** Every standing lamp of `lamps` on a low wall's crown of `pieces` whose drawn base hangs over the wall or stands on a plinth of its own. */
export const lampBaseFaults = (lamps: readonly StreetPropItem[], pieces: readonly StreetPropItem[], model: (l: StreetPropItem) => ScanModel): Finding[] => {
  const low = pieces.filter((p) => p.prop === "barrier" && HOSTS.has(barrierLayout(p.variant).kind));
  const out: Finding[] = [];
  for (const l of lamps) {
    if (!STANDING.has(l.prop)) continue;
    const piece = hostUnder(
      low.filter((p) => Math.abs(p.x - l.x) < 8 && Math.abs(p.z - l.z) < 8),
      l,
    );
    if (!piece) continue;
    const m = model(l);
    const [over, base] = [overhang(m, l, piece), baseHeight(m)];
    const faults = [
      ...(over > OVERHANG ? [`its base ${over.toFixed(2)} m past the wall's face`] : []),
      ...(base > BASE_HIGH ? [`its base ${base.toFixed(2)} m tall over the crown, a pedestal on a plinth`] : []),
    ];
    if (faults.length > 0) out.push({ at: `${l.x.toFixed(1)},${l.z.toFixed(1)}`, what: `${l.prop}: ${faults.join(", ")}` });
  }
  return out;
};
