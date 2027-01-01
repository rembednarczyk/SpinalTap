/** The accepted numbers of the wet street (ADR-0143 P1c) worked out by hand, for the tests to hold the shader's against. */

type V2 = readonly [number, number];
type C = readonly number[];
export const ease = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const EYES = [0.2126, 0.7152, 0.0722] as const;
export const dot = (a: C, b: C): number => a.reduce((s, x, i) => s + x * b[i]!, 0);
/** A colour's hue as a light of the brightness 1. */
export const hue = (hex: string, power = 2.2): number[] => {
  const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** power);
  return c.map((x) => x / dot(c, EYES));
};
const fract = (x: number): number => x - Math.floor(x);
const hash = ([x, y]: V2): number => {
  let [px, py] = [fract(x * 0.1031), fract(y * 0.103)];
  const d = px * (py + 33.33) + py * (px + 33.33);
  [px, py] = [px + d, py + d];
  return fract((px + py) * px);
};
export const noise = (x: number, y: number): number => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
  return mix(mix(hash([i, j]), hash([i + 1, j]), u), mix(hash([i, j + 1]), hash([i + 1, j + 1]), u), v);
};
/** The roll of the film on a place: 0.49 is where it begins, from 0.56 it is all there. */
export const filmRoll = ([x, z]: V2): number => 0.72 * noise(x / 23, z / 23) + 0.3 * noise(x / 5.3 + 0.37, z / 5.3 + 0.37);
export const film = (at: V2, water: number): number => Math.max(water, ease(0.49, 0.56, filmRoll(at)));
export const band = ([x, z]: V2, away: number, high: number): number => {
  const size = Math.log2(Math.min(8, Math.max(0.06, (away * away * 0.022) / Math.max(high, 0.3))));
  const by = Math.floor(size);
  const at = (k: number): number => noise(x / 2 ** k + k * 7, z / 2 ** k + k * 7);
  return mix(at(by), at(by + 1), ease(0.35, 0.65, size - by));
};
/** Of the light so much is mirrored: wet stone 8% straight down and 60% more at a grazing look, of which 36% is left; water 19% and 78%. */
export const share = (water: number, down: number): number => {
  const graze = (1 - Math.min(1, Math.max(0, down))) ** 3;
  return mix(0.08 + 0.6 * graze, 0.19 + 0.78 * graze, water) * mix(0.36, 1, water);
};
/** What is left of the stone's own light under so much (`much`) of what it mirrors, `seen` as bright there: it gives way to what outshines it. */
export const left = (stone: C, seen: number, much: number): number => (1 - 0.21 * much) * (1 - (0.6 * seen) / (seen + dot(stone, EYES) + 0.002));
/** The screen's colour of a light: over 0.6 it nears white. */
export const screen = (c: C): number[] => {
  const top = Math.max(...c);
  const k = top > 0.6 ? (0.6 + 0.4 * (1 - Math.exp((0.6 - top) / 0.4))) / top : 1;
  return c.map((x) => (Math.max(x, 0) * k) ** (1 / 2.2));
};
/** The circle of a street lamp's light: 2.25 m, going out over the last 40% of that, brightest under the lamp and 70% of it from 1.35 m, from a lamp 3.4 m up; none from one under 3 m. */
export const circle = (d: number, under: number): number => ease(3, 3.4, under) * (1 - ease(1.35, 2.25, d)) * (0.7 + 0.3 * (1 - ease(0, 1.35, d)));
/** How bright the brush leaves a band of what is mirrored: a dark one and a bright one. */
export const strip = (roll: number): number => (roll > 0.42 ? 1.1 : 0.55);
/** A place of the street in so much of a circle. */
export const inCircle = (c: C, on: number): number[] => {
  const its = dot(c, EYES);
  const lamp = hue("#ffbe72", 1);
  const over = Math.min(on * 1.3, 1) * 0.8 * (1 - ease(0.2, 0.5, its));
  return c.map((x, i) => mix(x + lamp[i]! * 0.075 * on, lamp[i]! * (its + 0.075 * on), over));
};
/** What the street takes of a thing by night: 76% of a light 1.36 times as clear, of a white one 32% of that; of a dark thing 16% in the night's violet. */
export const glow = (c: C): number[] => {
  const [top, its] = [Math.max(...c), dot(c, EYES)];
  const coloured = ease(0.12, 0.42, 1 - Math.min(...c) / Math.max(top, 0.0001));
  const night = hue("#523a6a");
  const lit = ease(0.14, 0.5, top / mix(3.2, 1, coloured));
  return c.map((x, i) => mix(night[i]! * its * 0.2, Math.max(mix(its, x, 1.36), 0) * mix(0.32, 1, coloured) * 0.76 * (1 - 0.13 * ease(0.2, 0.5, (Math.min(c[0]!, c[2]!) - c[1]!) / Math.max(top, 0.0001))), lit));
};
