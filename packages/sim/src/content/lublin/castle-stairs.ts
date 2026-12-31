import type { GroundPoint } from "@seki/core";
import type { Ramp } from "./shape";
import { BAND_CELL } from "./step-bands";

/**
 * The stairs from Plac Zamkowy up to the castle (T-113, G-849). The import's terrain is a smooth
 * slope: it climbs on through the landings, 0.17-0.20 m a metre, so the flights got 7.5 of the
 * 9.8 m and steps of 8-10 cm. In the city the landings are level and the whole climb is on the 65
 * mapped steps (`step_count` 12, 40 and 13) and the low ones on the square. The levels are the
 * NMT's at the landings' middles within 0.6 m, set so that each flight's risers come within the
 * norm of a step (`STEP_NORM`) over the length the map gives it, 0.13-0.17 m a step, and its last
 * one ends on the landing: no slope is left past it.
 */
export const CASTLE_LANDINGS = {
  /** The wide landing on the square, before the first flight. */
  square: -18.66,
  /** w1305889407, under the main flight. */
  lower: -16.8,
  /** w1305940838, over it. */
  upper: -11.5,
  /** w48500135, over the last flight: as high as its 13 steps climb by the norm. */
  top: -9.32,
} as const;

/** The square at the foot of the low steps, where the terrain is left as it is (m). */
const SQUARE_FOOT = -19.16;

/**
 * The cell of the stairs' ground (m), as under the other flights: the flights stand askew to the grid,
 * and a slope 3.9 m long ends up to a cell off the last step. On 1.25 m a ramp of 0.4 m was left on the
 * landing past it, on 0.625 m the 13 even steps of the last flight sank in its slope and stood uneven (G-2277).
 */
export const CASTLE_CELL = BAND_CELL;

/**
 * How wide the stairs' ground is laid (m): their 10.4 m and past the cells under them to either side, so no
 * point of the slope beside them pulls the ground up through a tread. Past it are the banks (`BANK`), then the import's terrain.
 */
const WIDTH = 11.5;

/**
 * How far past the stairs' ground to either side it eases into the import's (m). The path w65351910 goes over
 * the upper landing, and off its edge, 0.8 m high in one cell of 0.3125 m: as steep over this as a walker climbs.
 */
const BANK = 1.6;

/** A flight of the stairs, foot to top as its way runs, the levels it joins, and how much of each end is level with them (m; below 0, how far its slope goes on past it). */
interface CastleFlight {
  readonly foot: GroundPoint;
  readonly top: GroundPoint;
  readonly from: number;
  readonly to: number;
  readonly level: readonly [number, number];
}

const FLIGHTS: readonly CastleFlight[] = [
  // The low steps w1435832499, 1.4 m deep, two cells of the grid: their slope goes on a little past them, so their strips, askew to the grid, all climb alike.
  { foot: { x: 766.95, z: 244.75 }, top: { x: 768.35, z: 244.65 }, from: SQUARE_FOOT, to: CASTLE_LANDINGS.square, level: [-0.5, -0.3] },
  // w1305940836, 12 steps, shorter than its run: the grid rounds a slope's ends, so they are level with the landings.
  { foot: { x: 776.8, z: 244 }, top: { x: 781.4, z: 243.6 }, from: CASTLE_LANDINGS.square, to: CASTLE_LANDINGS.lower, level: [0.3, 0.3] },
  // w1305889408, 40 steps: its slope starts and ends inside its run, as the last flight's, so no step lands on the ends of its strips, cut askew by 1 cm.
  { foot: { x: 784.7, z: 243.4 }, top: { x: 800.3, z: 242.5 }, from: CASTLE_LANDINGS.lower, to: CASTLE_LANDINGS.upper, level: [0.2, 0.1] },
  // w1305940837, 13 steps in 3.9 m, the shortest treads: its slope ends with the top step and the landing starts level.
  { foot: { x: 802.7, z: 242.4 }, top: { x: 806.6, z: 242.1 }, from: CASTLE_LANDINGS.upper, to: CASTLE_LANDINGS.top, level: [0.2, 0.1] },
];

/** How far past the last flight's top its landing is level (m), and how far from there it climbs evenly to the NMT, which it meets at `y`. */
const TOP_LEVEL = 3;
const TOP_END = { past: 7.4, y: -9.14 } as const;

const past = (a: GroundPoint, b: GroundPoint, d: number): GroundPoint => {
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  return { x: a.x + ((b.x - a.x) * d) / l, z: a.z + ((b.z - a.z) * d) / l };
};
const ramp = (a: GroundPoint, b: GroundPoint, ya: number, yb: number): Ramp => ({ a, b, ya, yb, width: WIDTH, blend: 0, square: true });

/** A flight's slope, its ends moved to where it leaves the landings. */
const slope = (f: CastleFlight): Ramp => ramp(past(f.foot, f.top, f.level[0]), past(f.top, f.foot, f.level[1]), f.from, f.to);

/**
 * How far a landing goes on under the flights at its ends (m), which are laid over it: the flights
 * turn a little against each other, and between two ramps cut square at one point a wedge at the
 * stairs' edge would keep the import's slope.
 */
const UNDER = 0.8;

/** The last flight's landing's grade up to the NMT: in one piece with it, no kerb at the end of its level stretch. */
const topGrade = ({ foot, top, to }: CastleFlight): Ramp => ramp(past(top, foot, -TOP_LEVEL), past(top, foot, -TOP_END.past), to, TOP_END.y);

/** The ground under the stairs: a level stretch a landing, then an even grade a flight over them, square across. */
const STAIRS: readonly Ramp[] = [
  topGrade(FLIGHTS[FLIGHTS.length - 1]!),
  ...FLIGHTS.map((f, i) => {
    const next = FLIGHTS[i + 1];
    const [a, b] = [slope(f).b, next ? slope(next).a : past(f.top, f.foot, -TOP_LEVEL)];
    return ramp(past(a, b, -UNDER), next ? past(b, a, -UNDER) : b, f.to, f.to);
  }),
  ...FLIGHTS.map(slope),
];

/** A piece's bank to either side, drawn in from the stairs' own ends (`foot`, `top`): past them the ground is the import's. */
const bank = (r: Ramp, foot: number, top: number): Ramp => {
  const len = Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z);
  const y = (t: number) => r.ya + ((r.yb - r.ya) * t) / len;
  return { ...r, a: past(r.a, r.b, foot), b: past(r.b, r.a, top), ya: y(foot), yb: y(len - top), blend: BANK };
};

/** The stairs' ground, laid in finer cells of its own (`fineUnder`, `terrain.ts`): the banks beside it first, so past a flight's end none of its bank is left on the next piece. */
export const CASTLE_RAMPS: readonly Ramp[] = [...STAIRS.map((r, i) => bank(r, i === STAIRS.length - FLIGHTS.length ? BANK : 0, i === 0 ? BANK : 0)), ...STAIRS];
