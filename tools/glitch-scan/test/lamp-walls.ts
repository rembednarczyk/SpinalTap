import { BARRIER_THICKNESS, type BarrierKind, type StreetPropItem, type ViewDescriptor, barrierLayout, segmentDistance } from "../../../packages/core/src";
import { distanceToPiece } from "../../../packages/sim/src/content/lublin/furniture";

/**
 * `lamp-in-low-wall` (G-1122, the user's decision of 5.12): a street lamp on the line of a low
 * wall of the map (a flight's balustrade, a retaining wall, a garden wall up to `LOW` high) must
 * stand on the wall's drawn crown with the wall unbroken under it, as the lanterns on the castle
 * steps' balustrade do. Two faults, each a finding at the lamp:
 * - the wall broken at the lamp: no piece of a low wall drawn at the lamp's point of the line, a
 *   piece of one ending within `GAP_REACH` of it, the lamp's footprint within the furniture's room
 *   of the line (a wall that gives way to the furniture leaves such a gap round it);
 * - the lamp in the wall: a piece drawn under the lamp's footprint and the lamp's foot off the
 *   crown there by more than `CROWN_TOLERANCE` (the wall through its post, or the lamp hovering).
 * Read from the map's lines, the drawn pieces and the lamps' feet only, not from what a fix marks
 * on a lamp. Wall lanterns hang on facades and are not counted; fences and hedges are no host.
 */

type Finding = { readonly at: string; readonly what: string };
type Pt = { readonly x: number; readonly z: number };

/** A low wall of the map: its kind, its height, its world polyline. */
export interface ScanWall {
  readonly id?: string;
  readonly kind: BarrierKind;
  readonly height: number;
  readonly line: readonly Pt[];
}

/** The masonry and its height a lamp stands on rather than beside (m). */
const HOSTS: ReadonlySet<BarrierKind> = new Set(["wall", "retaining-wall", "city-wall"]);
const LOW = 1.2;
/** A barrier keeps this far from a solid piece of furniture's footprint (m, `barrier-room.ts`). */
const ROOM = 0.25;
/** A lamp's footprint reaches this far from its foot at the most (m), a candelabrum's pedestal. */
const FOOT = 0.5;
/** A gap in a low wall this near the lamp's point is the lamp's (m): the wall gave way round its foot. */
const GAP_REACH = 1.5;
/** A lamp's foot off the crown by more is in the wall or over it (m). */
const CROWN_TOLERANCE = 0.02;

const STANDING: ReadonlySet<StreetPropItem["prop"]> = new Set(["lamp-pastoral", "lamp-candelabra", "lamp-modern-pole", "lamp-road", "lamp-park"]);

const nearestOn = (a: Pt, b: Pt, p: Pt): Pt => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return { x: a.x + dx * t, z: a.z + dz * t };
};

/** A drawn piece in its frame: (along, across) of a point. */
const local = (p: StreetPropItem, q: Pt): { along: number; across: number } => {
  const [dx, dz] = [q.x - p.x, q.z - p.z];
  return { along: dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), across: dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw) };
};

/** The top of a low wall's piece drawn at q (its cap, along its rise), or null where none stands. */
export const drawnCrown = (pieces: readonly StreetPropItem[], q: Pt): number | null => {
  for (const p of pieces) {
    const b = barrierLayout(p.variant);
    const { along, across } = local(p, q);
    if (Math.abs(along) <= b.length / 2 + 0.02 && Math.abs(across) <= BARRIER_THICKNESS[b.kind] / 2) return p.y + b.height + (b.rise * along) / (b.length || 1);
  }
  return null;
};

/** Does a piece of a low wall end within `GAP_REACH` of q? */
const endNear = (pieces: readonly StreetPropItem[], q: Pt): boolean =>
  pieces.some((p) => {
    const b = barrierLayout(p.variant);
    const { along, across } = local(p, q);
    return Math.abs(across) <= BARRIER_THICKNESS[b.kind] && Math.abs(along) <= b.length / 2 + GAP_REACH;
  });

/** A view of the scenery where it stands. */
type Placed = { readonly view: ViewDescriptor; readonly at: { readonly x: number; readonly y: number; readonly z: number } };

/** The pieces the furniture's and the barriers' views of `scenery` draw (`street-props`), in world space. */
export const drawnStreetPieces = (scenery: readonly Placed[]): StreetPropItem[] =>
  scenery.flatMap(({ view, at }) => (view.kind === "street-props" ? view.items.map((i) => ({ ...i, x: i.x + at.x, y: i.y + at.y, z: i.z + at.z })) : []));

/** A map's barrier as the chunks hold it: its line in flat x, z pairs. */
interface ChunkWall {
  readonly id: string;
  readonly kind: BarrierKind;
  readonly height: number;
  readonly line: readonly number[];
}

/** The map's barrier lines (the chunks' `barriers`). */
export const mapWalls = (chunks: readonly { readonly barriers?: readonly ChunkWall[] }[]): ScanWall[] => chunks.flatMap((c) => (c.barriers ?? []).map(wallOf));

const wallOf = (b: ChunkWall): ScanWall => ({
  id: b.id,
  kind: b.kind,
  height: b.height,
  line: Array.from({ length: b.line.length >> 1 }, (_, k) => ({ x: b.line[2 * k]!, z: b.line[2 * k + 1]! })),
});

/** Every standing lamp of `lamps` on a low wall's line of `walls` that breaks it or stands in it; `pieces` are the barriers as drawn. */
export const lampsInLowWalls = (lamps: readonly StreetPropItem[], walls: readonly ScanWall[], pieces: readonly StreetPropItem[]): Finding[] => {
  const segs = walls
    .filter((w) => HOSTS.has(w.kind) && w.height <= LOW)
    .flatMap((w) => w.line.slice(1).map((b, k) => ({ a: w.line[k]!, b, half: BARRIER_THICKNESS[w.kind] / 2 })));
  const low = pieces.filter((p) => p.prop === "barrier" && HOSTS.has(barrierLayout(p.variant).kind));
  const reach = ROOM + FOOT + 0.5;
  const out: Finding[] = [];
  for (const l of lamps) {
    if (!STANDING.has(l.prop)) continue;
    const near = segs.filter((s) => segmentDistance(l.x, l.z, s.a.x, s.a.z, s.b.x, s.b.z) < reach);
    const hits = near.map((s) => ({ s, q: nearestOn(s.a, s.b, l) })).filter(({ s, q }) => distanceToPiece(l, q.x, q.z) < ROOM + s.half);
    if (hits.length === 0) continue;
    const { s, q } = hits.reduce((m, h) => (Math.hypot(h.q.x - l.x, h.q.z - l.z) < Math.hypot(m.q.x - l.x, m.q.z - l.z) ? h : m));
    const around = low.filter((p) => Math.abs(p.x - q.x) < 8 && Math.abs(p.z - q.z) < 8);
    const crown = drawnCrown(around, q);
    const at = `${l.x.toFixed(1)},${l.z.toFixed(1)}`;
    if (crown === null) {
      if (endNear(around, q)) out.push({ at, what: `${l.prop}: the low wall broken at it` });
      continue;
    }
    if (distanceToPiece(l, q.x, q.z) < s.half && Math.abs(l.y - crown) > CROWN_TOLERANCE) {
      out.push({ at, what: `${l.prop}: its foot ${(l.y - crown).toFixed(2)} m off the low wall's crown` });
    }
  }
  return out;
};

/** A lamp's foot nearer a low wall's axis than this, out of the rule's reach, stands by it (m). */
const BESIDE = 1.0;

/**
 * `lamp-near-low-wall` (G-1122, the curator's review of #1408, his note 2): a standing lamp just out
 * of the reach of the rule that stands a lamp on a low wall's crown (its footprint farther than
 * `ROOM` from the wall's face), its foot within `BESIDE` of the wall's axis: by the wall, not on it,
 * a row along one wall split between the crown and the pavement by a few centimetres (the dyke of
 * Zamkowa). Whether such a row stands on the walls or by them waits for a photo; till then the base
 * holds its places. Read from the map's lines and the drawn lamps.
 */
export const lampsBesideLowWalls = (lamps: readonly StreetPropItem[], walls: readonly ScanWall[]): Finding[] => {
  const segs = walls
    .filter((w) => HOSTS.has(w.kind) && w.height <= LOW)
    .flatMap((w) => w.line.slice(1).map((b, k) => ({ a: w.line[k]!, b, half: BARRIER_THICKNESS[w.kind] / 2 })));
  const out: Finding[] = [];
  for (const l of lamps) {
    if (!STANDING.has(l.prop)) continue;
    const near = segs.filter((s) => segmentDistance(l.x, l.z, s.a.x, s.a.z, s.b.x, s.b.z) < BESIDE);
    const inReach = (s: (typeof near)[number]): boolean => {
      const q = nearestOn(s.a, s.b, l);
      return distanceToPiece(l, q.x, q.z) < ROOM + s.half;
    };
    if (near.length === 0 || near.some(inReach)) continue;
    const d = Math.min(...near.map((s) => segmentDistance(l.x, l.z, s.a.x, s.a.z, s.b.x, s.b.z)));
    out.push({ at: `${l.x.toFixed(1)},${l.z.toFixed(1)}`, what: `${l.prop}: ${d.toFixed(2)} m off a low wall's axis, by it, not on it` });
  }
  return out;
};

/** A lamp's foot within this of a monument's crown stands on it (m). */
const ON_MONUMENT = 0.05;

/**
 * `lamp-on-monument-wall` (G-1122, the curator's review of #1408): a standing lamp on the crown of a
 * monument's wall, the city walls or a ruin's foundations (`ruins`, the ids of their lines), however
 * low. In Lublin the lamps stand beside the relics of the walls and of the parish church, never on
 * them. Read from the map's lines and the drawn pieces and lamps.
 */
export const lampsOnMonuments = (lamps: readonly StreetPropItem[], walls: readonly ScanWall[], pieces: readonly StreetPropItem[], ruins: ReadonlySet<string>): Finding[] => {
  const lines = walls.filter((w) => w.kind === "city-wall" || (w.id !== undefined && ruins.has(w.id))).flatMap((w) => w.line.slice(1).map((b, k) => ({ a: w.line[k]!, b })));
  const onLine = (p: StreetPropItem) => lines.some(({ a, b }) => segmentDistance(p.x, p.z, a.x, a.z, b.x, b.z) < 0.05);
  const monument = pieces.filter((p) => p.prop === "barrier" && (barrierLayout(p.variant).kind === "city-wall" || onLine(p)));
  const out: Finding[] = [];
  for (const l of lamps) {
    if (!STANDING.has(l.prop)) continue;
    const crown = drawnCrown(
      monument.filter((p) => Math.abs(p.x - l.x) < 8 && Math.abs(p.z - l.z) < 8),
      l,
    );
    if (crown !== null && Math.abs(l.y - crown) <= ON_MONUMENT) out.push({ at: `${l.x.toFixed(1)},${l.z.toFixed(1)}`, what: `${l.prop}: on a monument's wall` });
  }
  return out;
};
