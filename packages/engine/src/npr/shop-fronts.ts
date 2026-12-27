/**
 * A shop front's light and its shutter by its building's seed and its place along the wall. Drawn by the shaders alone they
 * hang on a card's `sin`; where the neons light the street (ADR-0143 P1d-2) the light before a front has to be the front's
 * own, so there they are rolled in whole numbers, the same on every card and here. One shop has one light, as in the vision.
 */

/** From which roll on (0..1) a front has which light, the last from 0. */
const LIGHTS = [
  [0.82, [0.35, 0.92, 1]],
  [0.66, [1, 0.42, 0.78]],
  [0.5, [0.75, 1, 0.6]],
  [0, [1, 0.8, 0.52]],
] as const;

export const SHOP_ROLL = {
  /** A roll: the seed's bin and the front's number times these, more by this, in so many parts; the light's so that the story's fronts by the clinic come out as the vision has them. */
  light: [95, 2, 40, 103],
  shutter: [2, 37, 14, 101],
  /** Shutters from this roll on. */
  shut: 0.8,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** The colour of a front's light by its roll `h`, as GLSL. */
export const SHOP_LIGHT = LIGHTS.map(([from, c]) => (from > 0 ? `h > ${f(from)} ? vec3(${c.map(f).join(", ")})` : `vec3(${c.map(f).join(", ")})`)).join(" : ");

const rolled = ([a, b, k, parts]: readonly [number, number, number, number]): string => `mod(floor(seed * 256.0) * ${f(a)} + c * ${f(b)} + ${f(k)}, ${f(parts)}) / ${f(parts)}`;

export const SHOP_ROLL_GLSL = /* glsl */ `
/** The roll for the light of the front `c` of a wall, and the one for its shutter. */
float shopLit(float c, float seed) {
#ifdef NEON
  return ${rolled(SHOP_ROLL.light)};
#else
  return hash(vec2(c, seed * 53.0));
#endif
}
float shopShut(float c, float seed) {
#ifdef NEON
  return ${rolled(SHOP_ROLL.shutter)};
#else
  return hash(vec2(c, seed * 7.0));
#endif
}
`;

const roll = (seed: number, c: number, [a, b, k, parts]: readonly [number, number, number, number]): number => ((Math.floor(seed * 256) * a + c * b + k) % parts) / parts;

/** How wide a wall's shop fronts are over its bays. */
export const shopWide = (seed: number): number => ((seed * 3.1) % 1 > 0.5 ? 1 : 2);

/** The light behind the front `c` of a wall (the screen's colour); null with its shutter down. */
export const shopLight = (seed: number, c: number): readonly [number, number, number] | null =>
  roll(seed, c, SHOP_ROLL.shutter) >= SHOP_ROLL.shut ? null : LIGHTS.find(([from]) => from === 0 || roll(seed, c, SHOP_ROLL.light) > from)![1];
