import { type Frame, LEANS, LONG, Line, type P3, REST, add, cross, curve, dot, mix, sub, unit } from "./carp-shape";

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
  swim: 14,
  apart: 4.4,
  /** The neon comes back over so many seconds after the fish has left. */
  back: 3,
  /** The seconds it takes to rise off the sculpture. */
  rise: 2.8,
  /** Metres a second once it has left, and the seconds it takes to. */
  speed: 3.3,
  start: 2.6,
  /** By day only every third one. */
  day: 3,
} as const;

/** Its way (world m): its first `LONG` metres are where it lies once it has risen off the sculpture, over the gable; then straight across the street, so that who comes along it from 80 m away sees the whole of its side, round before the clinic's roof and back across the middle. */
const WAY: readonly P3[] = [[309.8, 15.6, -94.3], [312.6, 16.3, -94.2], [315.6, 16.9, -93.7], [318.2, 17.1, -92.3], [319.9, 17, -89.6], [320.5, 16.8, -86], [319.9, 16.4, -82.4], [317.8, 16, -79.6], [314.6, 15.6, -78.3], [310.9, 15.3, -79], [307.7, 15.1, -81.2], [305.2, 15, -84.4], [302.2, 15.1, -87.3], [298, 15.4, -88.4], [292, 15.8, -88]];
export const SWIM = new Line(curve(WAY, 12));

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

/** The wave of light that runs from the sculpture's tail to its nose before the fish leaves: 0..1 at the share `along` of it. */
export const waveAt = (f: Flight | null, along: number): number => {
  if (!f || f.t > 0.3) return 0;
  const crest = 1.3 - 1.6 * ((f.t + FLIGHT.wave) / FLIGHT.wave);
  return Math.exp(-(((along - crest) / 0.25) ** 2)) * ease(-FLIGHT.wave, -FLIGHT.wave + 0.5, f.t) * (1 - ease(-0.2, 0.3, f.t));
};

/** How bright its neon is there. */
export const neonAt = (f: Flight | null, along: number): number =>
  f ? 1 - 0.62 * ease(-FLIGHT.wave, -FLIGHT.wave + 0.9, f.t) * (1 - ease(0.8, FLIGHT.back + 0.8, f.t)) + 1.5 * waveAt(f, along) : 1;

/** How much stronger its light is as it leaves the sculpture, over the lit wall and the strings: 1 once it is over the street. */
export const startAt = (f: Flight): number => 1 + 0.5 * (1 - ease(3, 4.5, f.t));

/** The least it covers of what is behind it: while it still lies on the sculpture one would see two fish at once. */
export const coversAt = (f: Flight): number => 0.55 * (1 - ease(1.5, 3, f.t));

/** The nodes of the spine the shader has, a step apart from the nose to the end of the tail. */
export const NODES = 17;
export const NODE_STEP = (1.28 * LONG) / (NODES - 1);

/** Which way its back is at `s` metres of its way: leaning as the sculpture, then up, and into the turn. */
const backAt = (s: number, off: number): P3 => {
  const [a, b] = [SWIM.along(s - 1.5, 0.6), SWIM.along(s + 1.5, 0.6)];
  const turn: P3 = [b[0] - a[0], 0, b[2] - a[2]];
  return unit(mix(LEANS, add([0, 1, 0], turn, 0.85), Math.max(ease(LONG - 2, LONG + 9, s), 0.5 * off)));
};

/** The spine of the fish with its nose `nose` metres along its way, bent by its own beat: first it rises off the sculpture's. */
export const spineAt = (nose: number, t: number): Frame[] => {
  const [swims, off] = [ease(0, 3, t), ease(0, FLIGHT.rise, t)];
  const line = Array.from({ length: NODES }, (_, i) => mix(REST.point(i * NODE_STEP), SWIM.point(nose - i * NODE_STEP), off));
  return line.map((p, i) => {
    const s = i * NODE_STEP;
    const tail = unit(sub(line[Math.min(NODES - 1, i + 1)]!, line[Math.max(0, i - 1)]!));
    const guide = mix(LEANS, backAt(nose - s, off), off);
    const up = unit(add(guide, tail, -dot(tail, guide)));
    const side = cross(tail, up);
    const out: P3 = [-side[0], -side[1], -side[2]];
    const q = s / LONG;
    const wide = swims * (0.05 + 0.5 * q * q);
    return { p: add(p, out, wide * Math.sin((2 * Math.PI * t) / 2.9 - 3.4 * q)), t: tail, up, out };
  });
};
