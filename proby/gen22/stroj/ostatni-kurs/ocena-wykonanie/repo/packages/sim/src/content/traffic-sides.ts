import { type TrafficRoute, pointAt, projectOn } from "./traffic-lane";

/**
 * Left lanes on their own side of the road (G-1081). OSM draws a dual road's carriageways along
 * their middles, and where a two-way street splits into one (Ruska west of Lwowska, Podzamcze,
 * Turystyczna) both axes run into the node they share. A carriageway's left lane, 1.6 m off its
 * axis towards the other one, lay there on the other carriageway's lanes: a lane change along it
 * ran 0.3-0.7 m beside the lane coming the other way, and two cars met nose to nose and stood for
 * good, each giving way to the other. Pattern: the lane graph of road networks (OpenDRIVE's lanes
 * on either side of the reference line, SUMO's edges of a dual road): a lane of one way never lies
 * across the line between the ways. Unlike those, which take the lanes' count and widths from the
 * map, the import knows only the axes: the left lane keeps off the end along which a lane the other
 * way lies within `CLEAR` of it, and begins or ends where the carriageways part (a lane gain, and a
 * lane drop the route changes off before its end, `traffic-drops.ts`).
 */

/** A lane the other way lies at least this far off a left lane (m): the two lanes of a narrow two-way street (`laneOffset`'s 1.2 m each side). */
const CLEAR = 2.4;
/** Lanes heading within this of opposite ways (its cosine) run the other way. */
const OPPOSITE_COS = -0.7;
/** Where the carriageways part a left lane's end runs along a lane the other way at least this far (m); less is a junction's crossing. */
const SPLIT = 10;
/** A left lane is read this often along it (m). */
const STEP = 0.5;
/**
 * A left lane's stretch shorter than this is left out (m): room for a lane change off it before its end (`traffic-drops.ts`:
 * 14 m of taper and 4 m clear). Shorter than a street's `MIN_ROUTE`: the stretch drives on with its street's other lanes
 * through the junctions (Ruska's eastbound left lane, 42 m before Lwowska).
 */
const MIN_SIDE = 20;
/**
 * A left lane's end clear of a lane the other way for less than this before it comes within `CLEAR` of it (m, a car's
 * length) runs along it all the same: carriageways meeting at a slant, whose axes the kerbs' fit moved towards each other
 * (3 Maja by Niecała, its left lane 2.6 m off the other way's at its end and 0.8 m 18 m on).
 */
const SLANT = 4;

/** Is a lane the left one of a carriageway's two (`Name#k:1`, or a piece of it clear of the blocks)? */
const isLeftLane = (r: TrafficRoute): boolean => r.use === "cars" && /:1(\/\d+)?$/.test(r.id);

/** The road chain a lane is drawn along (`Name#k`). */
const chainOf = (r: TrafficRoute): string => r.id.slice(0, r.id.lastIndexOf(":"));

type Box = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
const boxOf = (r: TrafficRoute): Box => {
  const xs = r.points.map((p) => p[0]);
  const zs = r.points.map((p) => p[1]);
  return { minX: Math.min(...xs) - CLEAR, maxX: Math.max(...xs) + CLEAR, minZ: Math.min(...zs) - CLEAR, maxZ: Math.max(...zs) + CLEAR };
};
const meet = (a: Box, b: Box): boolean => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;

/**
 * Each lane's stretch on its own side, by its index: undefined where the whole lane is (every lane
 * but a left one by a lane the other way), else the lane less its ends that lie within `CLEAR` of a
 * lane the other way of another chain for `SPLIT` or more, or null where less than `MIN_SIDE` is left.
 */
export const ownSideSpans = (lanes: readonly TrafficRoute[]): (readonly [number, number] | null | undefined)[] => {
  const cars = lanes.filter((r) => r.use === "cars" && r.points.length >= 2);
  const boxes = new Map(cars.map((r) => [r, boxOf(r)]));
  return lanes.map((r) => {
    if (!isLeftLane(r) || r.points.length < 2) return undefined;
    const box = boxes.get(r)!;
    const others = cars.filter((o) => chainOf(o) !== chainOf(r) && meet(box, boxes.get(o)!));
    const across = (s: number): boolean => {
      const p = pointAt(r.points, s);
      return others.some((o) => {
        const q = projectOn(o.points, p.x, p.z);
        if (q.d >= CLEAR) return false;
        const t = pointAt(o.points, q.s);
        return t.tx * p.tx + t.tz * p.tz < OPPOSITE_COS;
      });
    };
    // From an end along the stretch within `CLEAR` of the lane the other way, on past a gap shorter than `SLANT`.
    const from = (s: number, dir: number, stop: number): number => {
      const inside = (t: number) => (dir > 0 ? t < stop : t > stop);
      const next = (t: number) => (dir > 0 ? Math.min(stop, t + STEP) : Math.max(stop, t - STEP));
      const runOn = (t: number): number => {
        let u = t;
        while (inside(u) && across(u)) u = next(u);
        return u;
      };
      let end = s;
      for (let t = s; inside(t) && Math.abs(t - end) < SLANT; t = next(t)) if (across(t)) end = t = runOn(t);
      return end;
    };
    const a = from(0, 1, r.length);
    const b = from(r.length, -1, a);
    // Shorter runs at an end are a junction's: the lane crosses another street's there, along the joins' arcs.
    const [start, end] = [a < SPLIT ? 0 : a, r.length - b < SPLIT ? r.length : b];
    if (start === 0 && end === r.length) return undefined;
    return end - start < MIN_SIDE ? null : [start, end];
  });
};
