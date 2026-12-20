import { centroid } from "../../../packages/engine/src/renderer/mapcity/polygon";

/**
 * A surface car park that is a kerb bay tagged as a lot (`lot-hugs-carriageway`, curator's review
 * of G-1667): `amenity=parking` with `parking=surface` (or none, the map's `surface`) whose outline
 * runs at least a quarter of its length within 1.5 m of a carriageway (or on it). The import lays
 * it as a lot (`CAR_LOTS`, no kerb seed), the game draws it as a yard's square; by the street it is
 * a parking strip along the kerb (`street_side`, `lane`). The carriageway is the map's: a street's
 * axis and its reach left and right at each point (`half`, as the traffic and the kerbs' cars read
 * it; the nearer point's reach, as `reachAt`). A lot reached from the street by its entrance only
 * touches the carriageway on a few metres of its outline and is not one.
 */

type Flat = readonly number[];
type Finding = { readonly at: string; readonly what: string };

/** A car park of the map (`carParks`). */
export interface LotPark {
  readonly id: string;
  readonly kind: string;
  readonly outline: Flat;
}

/** A street of the map (`streets`): its axis and its carriageway's reach `[l0, r0, l1, r1…]`. */
export interface LotStreet {
  readonly name: string;
  readonly line: Flat;
  readonly half?: Flat;
}

/** How near the carriageway a stretch of outline lies to hug it (m). */
export const HUG_GAP = 1.5;
/** The share of the outline's length that hugs a carriageway for a lot to be a bay. */
export const HUG_SHARE = 0.25;
/** The outline's samples, every this much at most (m). */
const STEP = 0.5;

interface Seg {
  readonly ax: number;
  readonly az: number;
  readonly bx: number;
  readonly bz: number;
  /** Reach left and right at a (`l0`, `r0`) and at b. */
  readonly reach: readonly [number, number, number, number];
  readonly name: string;
  readonly box: readonly [number, number, number, number];
}

const segmentsOf = (streets: readonly LotStreet[]): Seg[] =>
  streets.flatMap((s) => {
    const h = s.half;
    if (!h) return [];
    const out: Seg[] = [];
    for (let i = 0; i + 3 < s.line.length; i += 2) {
      const [ax, az, bx, bz] = [s.line[i]!, s.line[i + 1]!, s.line[i + 2]!, s.line[i + 3]!];
      const reach = [h[i]!, h[i + 1]!, h[i + 2]!, h[i + 3]!] as const;
      const r = Math.max(...reach) + HUG_GAP;
      if (r <= HUG_GAP || (ax === bx && az === bz)) continue;
      out.push({ ax, az, bx, bz, reach, name: s.name, box: [Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r] });
    }
    return out;
  });

/**
 * How far (x, z) lies from a segment's stretch of carriageway (m; 0 on it): across, past its reach on
 * that side (the nearer end's, right is `side` > 0 as `projectOn`); along, past the segment's ends.
 */
const gapTo = (g: Seg, x: number, z: number): number => {
  const dx = g.bx - g.ax;
  const dz = g.bz - g.az;
  const len = Math.hypot(dx, dz);
  const t = ((x - g.ax) * dx + (z - g.az) * dz) / (len * len);
  const side = ((x - g.ax) * dz - (z - g.az) * dx) / len;
  const at = t < 0.5 ? 0 : 2;
  const reach = side > 0 ? g.reach[at + 1]! : g.reach[at]!;
  if (reach <= 0) return Infinity;
  const over = Math.max(0, -t, t - 1) * len;
  return Math.hypot(over, Math.max(0, Math.abs(side) - reach));
};

/** The outline's length within `HUG_GAP` of the carriageway, its whole length and the streets it hugs. */
const hugOf = (ring: readonly { x: number; z: number }[], segs: readonly Seg[]) => {
  const xs = ring.map((p) => p.x);
  const zs = ring.map((p) => p.z);
  const [x0, z0, x1, z1] = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  const near = segs.filter((g) => g.box[0] <= x1 && g.box[2] >= x0 && g.box[1] <= z1 && g.box[3] >= z0);
  let total = 0;
  let hug = 0;
  const names = new Set<string>();
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.ceil(len / STEP));
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * (k + 0.5)) / n;
      const z = a.z + ((b.z - a.z) * (k + 0.5)) / n;
      total += len / n;
      const by = near.find((g) => x >= g.box[0] && x <= g.box[2] && z >= g.box[1] && z <= g.box[3] && gapTo(g, x, z) <= HUG_GAP);
      if (!by) continue;
      hug += len / n;
      names.add(by.name);
    }
  });
  return { total, hug, names: [...names].sort() };
};

/** The surface car parks (each once) whose outline hugs a carriageway on `HUG_SHARE` of its length or more, at the outline's centroid. */
export const lotsHuggingCarriageway = (parks: readonly LotPark[], streets: readonly LotStreet[]): Finding[] => {
  const segs = segmentsOf(streets);
  const seen = new Set<string>();
  return parks.flatMap((p) => {
    if (p.kind !== "surface" || seen.has(p.id) || p.outline.length < 6) return [];
    seen.add(p.id);
    const ring = Array.from({ length: p.outline.length / 2 }, (_, i) => ({ x: p.outline[2 * i]!, z: p.outline[2 * i + 1]! }));
    const { total, hug, names } = hugOf(ring, segs);
    if (total <= 0 || hug / total < HUG_SHARE) return [];
    const c = centroid(ring);
    return [{ at: `${c.x.toFixed(1)},${c.z.toFixed(1)}`, what: `${p.id}: ${Math.round((100 * hug) / total)}% of ${total.toFixed(0)} m by ${names.join(", ")}` }];
  });
};
