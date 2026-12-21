/**
 * A chunk's ground as a partition of the plane (ADR-0078 step 3, ADR-0080 PR 6): the pieces of
 * different surfaces, and of one surface, no longer lie over each other in draw order; each is
 * what of it the pieces ranked over it leave, so a point of the ground lies in one piece.
 * `generate` lays it ranked by `carriageway` (the user's decision of 14.11): at a carriageway's
 * edge the asphalt wins, so the lanes and the parked cars' bays keep the asphalt they had under a
 * sidewalk's lap; the crowd's routes are drawn round the squares and alleys as laid before the cut
 * (`walkAreas`); the kerb stones of the widened carriageways lie past the asphalt (`kerbFills`).
 *
 * The rank, either way:
 * - steps first: a flight cuts every piece it lies on, as `offSteps` does today (G-781);
 * - then the higher `SURFACE_LIFT`, what the picture draws on top: a sidewalk (0.16 m) over a zebra
 *   (0.13 m) and the asphalt (0.10 m), the asphalt over a footway mapped across it (0.09 m) or a
 *   square (0.08 m), a lawn (0.04 m) over the water, but under a stream's band (`STREAM_BANDS`, G-1506);
 * - with `carriageway`, the zebras and the asphalt before all but the steps: a sidewalk's lap over
 *   the carriageway is cut instead of the carriageway under it;
 * - of one lift a cobbled way over a plain square, as the renderer ranks them (`cell-ground.ts`);
 * - of one surface the smaller piece, then the one further south-west, as the renderer does too.
 * ADR-0078 ranks by the importer's `ORDER`; it disagrees with the lift on some 7% of the overlap
 * (a footway over asphalt 2 736 m², a footway over a sidewalk 1 913, cobbles over asphalt 874),
 * where it would cut the asphalt the lanes run on under a footway the picture draws below it.
 *
 * A zebra is a piece of the carriageway of its own: it cuts the asphalt under it, so the renderer
 * is to lay the asphalt under its stripes and the readers to take it for road (`onRoad`). Out of the
 * partition, as they are: the pieces on a bridge's deck (a layer of their own, ADR-0053). A piece
 * nothing cuts keeps its outline to the digit; a cut one is the difference in Clipper2's millimetres
 * (`clipper2-ts`), its new corners in millimetres too: rounded to 0.01 m (ADR-0078), a corner on
 * the edge of the piece it was cut along swings off it by up to 7 mm, and the two lap or part
 * along it (32 m² of the city's overlap left on the scan's raster, 9 m² in millimetres, for 2% more
 * of the tables). What laps still, about 1 m² in the city, are slivers along the 0.1 m steps of the
 * uncut pieces' slanting edges (`chunkGround` rounds them, until ADR-0078 step 4). Holes are cut in
 * by a seam (`cutHoles`), as the ground has outlines only.
 */
import { EndType, FillRule, JoinType, type Path64, type Paths64, difference, getBounds, inflatePaths, intersect, isPositive } from "clipper2-ts";
import { SURFACE_LIFT, type GroundSurface } from "../../../packages/core/src/world/city-geo.ts";
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import { type Pt, type Rect, ccw, pointInRing, removeCollinear, ringBounds, selfIntersects, signedArea, touchesItself } from "./geometry.ts";
import { type GroundOut, type WalkAreaOut } from "./model.ts";
import { cutHoles } from "./ring-holes.ts";

/** Clipper's grid, and the cut pieces' new corners: millimetres. */
const SCALE = 1000;
/** Less than this lost (m², 10 mm²), a piece is left whole: an edge on its neighbour's, off by the millimetres. */
const SPECK = 0.00001;
/** A cut piece's bit under this is dropped (m²): a crumb the cut leaves, under the scan's 0.25 m raster. */
const CRUMB = 0.05;
/** Half the widest spike or neck opened out of a cut piece whose outline would cross itself (m). */
const NECK = 0.005;
/** How far a corner of a cut piece may lie off its neighbours' line and be dropped (m): at 5 mm the edges it straightens lap over their neighbours by 1.6 m² in the city. */
const STRAIGHT = 0.0005;

/** Which piece wins at a carriageway's edge: the one drawn on top (`drawn`), or the carriageway (`carriageway`). */
export type Rank = "drawn" | "carriageway";

/** Of one lift, which surface's piece is cut by the other's: a cobbled way keeps its setts across a plain square (`RANK` of `cell-ground.ts`). */
const OF_ONE_LIFT: Readonly<Partial<Record<GroundSurface, number>>> = { cobble: 1 };
/** With `carriageway`: a zebra over its asphalt, both over all but the steps. */
const CARRIAGEWAY: Readonly<Partial<Record<GroundSurface, number>>> = { crossing: 2, road: 1 };

/**
 * The kerb stones of the widened carriageways (`chunkGround` marks them, `kerbFills` lays them,
 * G-803): ranked over the asphalt, which reaches under them to the paving, as the picture drew
 * them before the partition. The kerb is where the stone starts, 0.3 m short of the paving's
 * mapped edge, as the orthophoto shows it (T-294); the asphalt under it closes the corners where
 * a run of stones ends.
 */
export const KERB_STONES = new WeakSet<GroundOut>();

/**
 * A stream's, a canal's or a ditch's band along its line (`chunkGround` marks it, G-1506): ranked
 * over the lawns as if it lay just above them, so a brook through a park, a meadow or a marsh
 * keeps its water instead of being cut out under the grass (the lawn's 0.04 m over the water's
 * 0.03). Under the steps and every paving still: a road over a culvert keeps its asphalt. A river,
 * a pond or a reservoir mapped as an area keeps the water's own rank.
 */
export const STREAM_BANDS = new WeakSet<GroundOut>();
/** The lift a stream's band is ranked by: over the lawn's, under the steps'. */
const STREAM_LIFT = (SURFACE_LIFT.grass + SURFACE_LIFT.steps) / 2;
const liftOf = (g: GroundOut): number => (STREAM_BANDS.has(g) ? STREAM_LIFT : SURFACE_LIFT[g.surface]);

const ringOf = (flat: readonly number[]): Pt[] => Array.from({ length: flat.length >> 1 }, (_, i) => ({ x: flat[2 * i]!, z: flat[2 * i + 1]! }));
const toPath = (r: readonly Pt[]): Path64 => r.map((p) => ({ x: Math.round(p.x * SCALE), y: Math.round(p.z * SCALE) }));
const toPts = (p: Path64): Pt[] => p.map((q) => ({ x: q.x / SCALE, z: q.y / SCALE }));
const areaOf = (paths: Paths64): number => paths.reduce((s, p) => s + signedArea(toPts(p)), 0);
const overlaps = (a: Rect, b: Rect): boolean => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;

interface Ranked {
  readonly i: number;
  readonly g: GroundOut;
  readonly path: Path64;
  readonly box: Rect;
  readonly area: number;
}

/** The order the pieces are laid in, first over all after it (see the head of the file). */
const before =
  (rank: Rank) =>
  (a: Ranked, b: Ranked): number => {
    // The frontages' fills (G-853) under every other piece: where one laps over another by the
    // rounding of the outlines it is cut, and the rest of the ground stays as it was without them.
    const front = Number(a.g.front === true) - Number(b.g.front === true);
    if (front !== 0) return front;
    const steps = Number(b.g.surface === "steps") - Number(a.g.surface === "steps");
    if (steps !== 0) return steps;
    const stone = rank === "carriageway" ? Number(KERB_STONES.has(b.g)) - Number(KERB_STONES.has(a.g)) : 0;
    if (stone !== 0) return stone;
    const way = rank === "carriageway" ? (CARRIAGEWAY[b.g.surface] ?? 0) - (CARRIAGEWAY[a.g.surface] ?? 0) : 0;
    if (way !== 0) return way;
    const lift = liftOf(b.g) - liftOf(a.g);
    if (lift !== 0) return lift;
    const one = (OF_ONE_LIFT[b.g.surface] ?? 0) - (OF_ONE_LIFT[a.g.surface] ?? 0);
    if (one !== 0) return one;
    if (Math.abs(a.area - b.area) > 1e-6) return a.area - b.area;
    return a.box.minX - b.box.minX || a.box.minZ - b.box.minZ || a.i - b.i;
  };

/** A ring as Clipper gives it, its repeated points dropped. */
const distinct = (ring: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (const p of ring) {
    const last = out[out.length - 1];
    if (!last || last.x !== p.x || last.z !== p.z) out.push(p);
  }
  if (out.length > 1 && out[0]!.x === out[out.length - 1]!.x && out[0]!.z === out[out.length - 1]!.z) out.pop();
  return out;
};

/**
 * An outer ring of a difference with its holes as one outline, straightened; where that would make
 * it cross itself, not straightened. Null when it crosses itself even so: a spike or a neck a
 * millimetre or two wide, between a cut edge and the 0.1 m steps of an uncut one.
 */
const outline = (outer: Path64, holes: readonly Path64[]): Pt[] | null => {
  for (const straight of [STRAIGHT, 0]) {
    const o = removeCollinear(toPts(outer), straight);
    const r = distinct(holes.length > 0 ? cutHoles(o, holes.map((h) => removeCollinear(toPts(h), straight))) : ccw(o));
    // Nor with a hole touching the ring at a corner, off its seam (a zebra's corner on a carriageway's edge, Podzamcze
    // by 731; 351.4): ear clipping laid the road over the zebra. Such a part is halved across its holes.
    if (!selfIntersects(r) && (holes.length === 0 || !touchesItself(r))) return r;
  }
  return null;
};

/**
 * A ring that touches itself at a corner (Clipper gives a lobe joined at a point as one ring) as its
 * lobes, each a ring of its own, turning as it turned in the ring (one turning back is a hole): the
 * renderer's ear clipping lays such a ring over more than its area.
 */
const lobes = (ring: readonly Pt[]): Pt[][] => {
  const seen = new Map<string, number>();
  for (let i = 0; i < ring.length; i++) {
    const key = `${ring[i]!.x},${ring[i]!.z}`;
    const j = seen.get(key);
    if (j !== undefined) return [...lobes(ring.slice(j, i)), ...lobes([...ring.slice(0, j), ...ring.slice(i)])].filter((l) => l.length >= 3);
    seen.set(key, i);
  }
  return [[...ring]];
};

/** How many times a part is halved across its holes (or a crossing outline) at most; past that its holes are cut in by seams. */
const SPLITS = 24;

/** A part halved across the middle of `hole` (or of its own outer ring), along x: two parts, the hole in neither as a hole. */
const halves = (part: Paths64, hole: Path64): Paths64[] => {
  const b = getBounds(part.flat());
  const h = getBounds(hole);
  const x = Math.round((h.left + h.right) / 2);
  const box = (x0: number, x1: number): Path64 => [{ x: x0, y: b.top }, { x: x1, y: b.top }, { x: x1, y: b.bottom }, { x: x0, y: b.bottom }];
  return [intersect(part, [box(b.left, x)], FillRule.NonZero), intersect(part, [box(x, b.right)], FillRule.NonZero)];
};

/**
 * A difference's paths as the ground's outlines, crumbs dropped: a part with holes halved across
 * them until it has none (`SPLITS` at most, then its holes cut in, `outline`), one whose outline
 * crosses itself opened of its spikes and necks and halved; no part is dropped but a crumb, so the
 * pieces under it are not left bare where it lay.
 */
const outlines = (paths: Paths64, depth = 0): number[][] => {
  const outers = paths.filter((p) => isPositive(p));
  const holes = paths.filter((p) => !isPositive(p));
  // A hole is the smallest outer ring's round it.
  const size = outers.map((o) => Math.abs(signedArea(toPts(o))));
  const owner = holes.map((h) => outers.reduce((best, o, k) => (pointInRing(toPts(h)[0]!, toPts(o)) && (best < 0 || size[k]! < size[best]!) ? k : best), -1));
  return outers.flatMap((o, k) => {
    if (size[k]! < CRUMB) return [];
    const own = holes.filter((_, n) => owner[n] === k);
    const r = outline(o, own);
    // A part whose holes no seam cuts in without crossing is halved across them.
    if (!r && own.length > 0 && depth < SPLITS) return halves([o, ...own], own[0]!).flatMap((h) => outlines(h, depth + 1));
    if (r && own.length > 0) return Math.abs(signedArea(r)) >= CRUMB ? [r.flatMap((p) => [p.x, p.z])] : [];
    if (r) {
      const parts = lobes(r);
      // A lobe turning the other way is a hole touching the ring at a corner: halved across like a hole.
      const hole = parts.find((l) => signedArea(l) < 0);
      if (hole && depth < SPLITS) return halves([o], toPath(hole)).flatMap((h) => outlines(h, depth + 1));
      return parts.filter((l) => signedArea(l) >= CRUMB).map((l) => l.flatMap((p) => [p.x, p.z]));
    }
    if (depth >= SPLITS) return [distinct(toPts(o)).flatMap((p) => [p.x, p.z])];
    // Its spikes and necks narrower than `NECK` opened (shrunk and grown back): gaps of a centimetre at most.
    const open = (d: number, p: Paths64) => inflatePaths(p, d * SCALE, JoinType.Miter, EndType.Polygon, 2);
    return halves(intersect(open(NECK, open(-NECK, [o])), [o], FillRule.NonZero), o).flatMap((h) => outlines(h, depth + 1));
  });
};

/**
 * How far a cut part's corner is moved onto a corner of a piece laid over it (m): Clipper rounds a cut
 * to the millimetre, and the part's edge from it, 54 m long and slanting, lapped over the carriageway
 * it was cut on by 0.054 m² (Podzamcze by 750-805; 355-362, ground-partition).
 */
const SNAP = 0.002;

/** `parts` (flat outlines) with each corner within `SNAP` of a corner of `near` moved onto it, a part that would cross itself left as it is. */
const snapped = (parts: number[][], near: readonly { readonly path: Path64 }[]): number[][] => {
  const cell = (v: number) => Math.floor(v / SNAP);
  const grid = new Map<string, Pt[]>();
  for (const o of near)
    for (const q of o.path) {
      const p = { x: q.x / SCALE, z: q.y / SCALE };
      const k = `${cell(p.x)},${cell(p.z)}`;
      (grid.get(k) ?? grid.set(k, []).get(k)!).push(p);
    }
  return parts.map((flat) => {
    const out = [...flat];
    for (let k = 0; k + 1 < out.length; k += 2) {
      const [x, z] = [out[k]!, out[k + 1]!];
      let best: Pt | null = null;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const p of grid.get(`${cell(x) + i},${cell(z) + j}`) ?? [])
            if (Math.hypot(p.x - x, p.z - z) <= SNAP && (!best || Math.hypot(p.x - x, p.z - z) < Math.hypot(best.x - x, best.z - z))) best = p;
      if (best) [out[k], out[k + 1]] = [best.x, best.z];
    }
    // Not where it makes the outline cross itself (a corner moved past its neighbour's edge).
    return selfIntersects(ringOf(out)) ? flat : out;
  });
};

/**
 * The chunk's ground (`chunkGround`, with the cover's fills) as disjoint pieces: each piece less
 * the pieces ranked over it (`before`) as they are laid, cut and with their crumbs dropped, so it
 * keeps what of it they dropped; in the order and with the properties it came in. One a piece over
 * it splits comes out as its parts, one wholly under others not at all.
 */
export const partitionGround = (ground: readonly GroundOut[], rank: Rank = "drawn"): GroundOut[] => {
  const ranked: Ranked[] = ground.flatMap((g, i) => {
    const ring = ccw(ringOf(g.outline));
    return g.bridge || ring.length < 3 ? [] : [{ i, g, path: toPath(ring), box: ringBounds(ring), area: Math.abs(signedArea(ring)) }];
  });
  ranked.sort(before(rank));
  const laid = new SpatialHash<{ readonly box: Rect; readonly path: Path64 }>(16);
  const lay = (box: Rect, path: Path64) => laid.insert({ box, path }, box.minX, box.minZ, box.maxX, box.maxZ);
  const cut = new Map<number, number[][]>();
  for (const r of ranked) {
    const near = laid.query(r.box.minX, r.box.minZ, r.box.maxX, r.box.maxZ).filter((o) => overlaps(o.box, r.box));
    const left = near.length > 0 ? difference([r.path], near.map((o) => o.path), FillRule.NonZero) : [];
    if (near.length === 0 || r.area - areaOf(left) < SPECK) {
      // Uncut, but crossing itself (a spike of the 0.1 m grid, a lap of a band's end): opened of its spikes and necks as a cut part is.
      if (!selfIntersects(ringOf(r.g.outline))) {
        lay(r.box, r.path);
        continue;
      }
    }
    const parts = snapped(outlines(near.length > 0 && r.area - areaOf(left) >= SPECK ? left : [r.path]), near);
    cut.set(r.i, parts);
    for (const o of parts) lay(ringBounds(ringOf(o)), toPath(ringOf(o)));
  }
  return ground.flatMap((g, i) => {
    const parts = cut.get(i);
    return parts ? parts.map((outline) => ({ ...g, outline })) : [g];
  });
};

/** The districts the crowd walks round squares and along alleys in (`crowd.ts` `squareLanes`): only their chunks get `walkAreas`. */
export const CROWD_DISTRICTS: ReadonlySet<string> = new Set(["shinsekai-7", "kanal"]);

/**
 * The squares of 1 350 m² and more and the footways' bands of 135 m² and more as laid over the other
 * pieces (`chunkGround`), before the partition cut them: the crowd draws its loops round the
 * squares and along the alleys from these (`crowd.ts`, 1 500 and 150 m² there; a tenth under, so
 * no ring it takes is left out by a rounding). Cut, a square has a hole wherever a footway or a
 * lawn lies on it, and an alley a notch wherever a car park's asphalt laps over it.
 */
export const walkAreas = (ground: readonly GroundOut[]): WalkAreaOut[] =>
  ground.flatMap((g) => {
    const big = g.surface === "square" ? 1350 : g.surface === "footway" ? 135 : Infinity;
    const ring = Array.from({ length: g.outline.length >> 1 }, (_, i) => ({ x: g.outline[2 * i]!, z: g.outline[2 * i + 1]! }));
    return (g.surface === "square" || g.surface === "footway") && Math.abs(signedArea(ring)) >= big ? [{ surface: g.surface, outline: g.outline }] : [];
  });
