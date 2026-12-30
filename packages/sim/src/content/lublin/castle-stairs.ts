import type { GroundPoint } from "@seki/core";
import type { Ramp } from "./shape";

/**
 * The stairs from Plac Zamkowy up to the castle (T-113, G-849). The import's terrain is a smooth
 * slope: it climbs on through the landings, 0.17-0.20 m a metre, so the flights got 7.5 of the
 * 9.8 m and steps of 8-10 cm. In the city the landings are level and the whole climb is on the 65
 * mapped steps (`step_count` 12, 40 and 13) and the low ones on the square. The levels are the
 * NMT's at the landings' middles within 0.6 m, set so that each flight's risers come within the
 * norm of a step (`STEP_NORM`) over the length the map gives it: 0.12-0.157 m a step.
 */
export const CASTLE_LANDINGS = {
  /** The wide landing on the square, before the first flight. */
  square: -18.66,
  /** w1305889407, under the main flight. */
  lower: -16.8,
  /** w1305940838, over it. */
  upper: -11.5,
  /** w48500135, over the last flight, as far as the NMT's own rise to this level. */
  top: -9.05,
} as const;

/** The square at the foot of the low steps, where the terrain is left as it is (m). */
const SQUARE_FOOT = -19.16;

/**
 * How wide the stairs' ground is laid (m): their 10.4 m and a part of the cells under them
 * (`STEPS_CELL`) to either side, so no point of the slope beside them pulls the ground up through
 * a tread. Past it the terrain is the import's within one cell of its grid.
 */
const WIDTH = 12.8;

/** A flight of the stairs, foot to top as its way runs, the levels it joins, and how much of each end is level with them (m; below 0, how far its slope goes on past it). */
interface CastleFlight {
  readonly foot: GroundPoint;
  readonly top: GroundPoint;
  readonly from: number;
  readonly to: number;
  readonly level: readonly [number, number];
}

const FLIGHTS: readonly CastleFlight[] = [
  // The low steps w1435832499, 1.4 m deep, about a cell of the grid: their slope goes on past them, so their strips, askew to the grid, all climb alike.
  { foot: { x: 766.95, z: 244.75 }, top: { x: 768.35, z: 244.65 }, from: SQUARE_FOOT, to: CASTLE_LANDINGS.square, level: [-0.35, -0.9] },
  // w1305940836, 12 steps, shorter than its run: the grid rounds a slope's ends, so they are level with the landings.
  { foot: { x: 776.8, z: 244 }, top: { x: 781.4, z: 243.6 }, from: CASTLE_LANDINGS.square, to: CASTLE_LANDINGS.lower, level: [0.3, 0.3] },
  // w1305889408, 40 steps.
  { foot: { x: 784.7, z: 243.4 }, top: { x: 800.3, z: 242.5 }, from: CASTLE_LANDINGS.lower, to: CASTLE_LANDINGS.upper, level: [0, 0] },
  // w1305940837, 13 steps in 3.9 m, the shortest treads: its slope ends past the top step, so the ground keeps under every tread.
  { foot: { x: 802.7, z: 242.4 }, top: { x: 806.6, z: 242.1 }, from: CASTLE_LANDINGS.upper, to: CASTLE_LANDINGS.top, level: [0.3, -0.7] },
];

/** How far past the last flight's top its landing is laid (m): to where the NMT comes up to it. */
const TOP_LEVEL = 7.4;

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

/** The stairs' ground: a level stretch a landing, then an even grade a flight over them, square across, laid in finer cells of their own (`fineUnder`, `terrain.ts`). */
export const CASTLE_RAMPS: readonly Ramp[] = [
  ...FLIGHTS.map((f, i) => {
    const next = FLIGHTS[i + 1];
    const [a, b] = [slope(f).b, next ? slope(next).a : past(f.top, f.foot, -TOP_LEVEL)];
    return ramp(past(a, b, -UNDER), next ? past(b, a, -UNDER) : b, f.to, f.to);
  }),
  ...FLIGHTS.map(slope),
];
