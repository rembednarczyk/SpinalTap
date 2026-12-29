import { type Frame, LEANS, LONG, Line, type P3, add, cross, curve, dot, mix, spinePoints, unit } from "./carp-shape";

/**
 * When the hologram swims out of Neon Koi's carp and which way it goes (ADR-0143 P4, the user's decision of 28.12). All of
 * it follows from the game's clock alone, so it stands in a pause and two players at the same hour see the same; nothing
 * in the simulation knows of it.
 */
export const FLIGHT = {
  /** A flight in every minute of the world, up to so many seconds late: 45 to 75 s from one to the next. */
  every: 60,
  late: 15,
  /** Seconds the wave runs through the sculpture's neon, the fish swims, and how many of the last ones it goes apart in. */
  wave: 2.4,
  swim: 13,
  apart: 3.4,
  /** The neon comes back over so many seconds after the fish has left. */
  back: 3,
  /** Metres a second once it has left, and the seconds it takes to. */
  speed: 3.3,
  start: 2.6,
  /** By day only every third one. */
  day: 3,
} as const;

/** Where it swims after the sculpture's nose (world m): out past the gable, round over the paving and west along it, over the lanterns' strings (their highest is at 8.5 m) and under the eaves' eye level of the terrace. */
const WAY: readonly P3[] = [[321.8, 14.9, -91.8], [323.3, 14.2, -89.2], [323, 13.2, -85.6], [320.2, 12.4, -82.8], [315.5, 12, -81.6], [309.5, 12, -81.9], [303, 12.4, -83], [296, 13.2, -84.2], [288, 14.2, -85]];

/** Its way from the sculpture's tail on: the first `LONG` metres are the sculpture's own spine. */
export const SWIM = new Line([...spinePoints().reverse().filter((_, i) => i % 4 === 0), ...curve(WAY, 12)]);

const ease = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface Flight {
  /** Seconds since it left the sculpture; below 0 the wave is still in the neon. */
  readonly t: number;
  /** Metres of its way the nose has gone. */
  readonly nose: number;
  /** How far it has come out of the neon and gone apart, 0..1. */
  readonly shown: number;
  readonly apart: number;
}

/** A share of 0..1 for a minute of the world, the same for everybody. */
const roll = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const goneBy = (t: number): number => {
  const q = Math.min(t, FLIGHT.start) / FLIGHT.start;
  return FLIGHT.speed * (FLIGHT.start * q * q * (1 - q / 2) + Math.max(0, t - FLIGHT.start));
};

/** The flight at `seconds` of the world (60 of the game's to one), or null between two; `day`: only the rare ones of the day. */
export const flightAt = (seconds: number, day: boolean): Flight | null => {
  const minute = Math.floor(seconds / FLIGHT.every);
  if (day && minute % FLIGHT.day !== 1) return null;
  const t = seconds - minute * FLIGHT.every - roll(minute) * FLIGHT.late - FLIGHT.wave;
  if (t < -FLIGHT.wave || t > FLIGHT.swim + FLIGHT.back) return null;
  return { t, nose: LONG + goneBy(Math.max(0, t)), shown: ease(-1.3, 0.2, t), apart: Math.max(0, Math.min(1, (t - FLIGHT.swim + FLIGHT.apart) / FLIGHT.apart)) };
};

/** How bright the sculpture's neon is at the share `along` of it while the wave runs from its tail to its nose. */
export const neonAt = (f: Flight | null, along: number): number => {
  if (!f) return 1;
  const dim = 1 - 0.62 * ease(-FLIGHT.wave, -FLIGHT.wave + 0.9, f.t) * (1 - ease(0.8, FLIGHT.back + 0.8, f.t));
  const crest = 1.3 - 1.6 * ((f.t + FLIGHT.wave) / FLIGHT.wave);
  return dim + 0.9 * Math.exp(-(((along - crest) / 0.16) ** 2)) * (1 - ease(-0.2, 0.3, f.t));
};

/** The nodes of the spine the shader has, a step apart from the nose to the end of the tail. */
export const NODES = 17;
export const NODE_STEP = (1.28 * LONG) / (NODES - 1);

/** Which way its back is at `s` metres of its way: leaning as the sculpture, then up, and into the turn. */
const backAt = (s: number): P3 => {
  const free = ease(LONG - 2, LONG + 9, s);
  const [a, b] = [SWIM.along(s - 1.5, 0.6), SWIM.along(s + 1.5, 0.6)];
  const turn: P3 = [b[0] - a[0], 0, b[2] - a[2]];
  return unit(mix(LEANS, add([0, 1, 0], turn, 0.85), free));
};

/** The spine of the fish with its nose `nose` metres along its way, bent by its own beat. */
export const spineAt = (nose: number, t: number): Frame[] => {
  const swims = ease(0, 3, t);
  return Array.from({ length: NODES }, (_, i) => {
    const s = i * NODE_STEP;
    const back = SWIM.along(nose - s, 0.35);
    const tail: P3 = [-back[0], -back[1], -back[2]];
    const guide = backAt(nose - s);
    const up = unit(add(guide, tail, -dot(tail, guide)));
    const side = cross(tail, up);
    const out: P3 = [-side[0], -side[1], -side[2]];
    const q = s / LONG;
    const wide = swims * (0.05 + 0.5 * q * q);
    return { p: add(SWIM.point(nose - s), out, wide * Math.sin((2 * Math.PI * t) / 2.9 - 3.4 * q)), t: tail, up, out };
  });
};
