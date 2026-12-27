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
  light: [40, 2, 32, 107],
  shutter: [2, 37, 14, 101],
  /** Shutters from this roll on. */
  shut: 0.8,
  /** Rolls of a pink front: of these every other one along a wall has the warm light instead, or a whole house would be pink and its street with it. */
  pink: [0.66, 0.82],
  /** The night from which on, each front at its own, the lights are these: by day the panes are as everywhere. */
  from: [0.35, 0.65],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** The colour of a front's light by its roll `h`, as GLSL. */
export const SHOP_LIGHT = LIGHTS.map(([from, c]) => (from > 0 ? `h > ${f(from)} ? vec3(${c.map(f).join(", ")})` : `vec3(${c.map(f).join(", ")})`)).join(" : ");

const rolled = ([a, b, k, parts]: readonly [number, number, number, number]): string => `mod(floor(seed * 256.0) * ${f(a)} + c * ${f(b)} + ${f(k)}, ${f(parts)}) / ${f(parts)}`;

const OLD = { light: "hash(vec2(c, seed * 53.0))", shutter: "hash(vec2(c, seed * 7.0))" } as const;
const LIGHT_ROLL = rolled(SHOP_ROLL.light);
const [PINK, CLEAR] = SHOP_ROLL.pink.map(f) as [string, string];
const NEW = { light: `(${LIGHT_ROLL} > ${PINK} && ${LIGHT_ROLL} <= ${CLEAR} && mod(c, 2.0) > 0.5 ? 0.0 : ${LIGHT_ROLL})`, shutter: `(${rolled(SHOP_ROLL.shutter)})` } as const;

/** A line of GLSL that rolls a front's light or its shutter with the shader's `hash` (c = the front along the wall), and by `SHOP_ROLL` among the neons; `night`: how much of it there is (0..1), as GLSL. */
export const shopLine = (line: string, night?: string): string => `#ifdef NEON
${(["light", "shutter"] as const).reduce((l, k) => l.replace(OLD[k], night ? `(${night} > mix(${SHOP_ROLL.from.map(f).join(", ")}, hash(vec2(c, seed * 31.0))) ? ${NEW[k]} : ${OLD[k]})` : NEW[k]), line)}
#else
${line}
#endif`;

const roll = (seed: number, c: number, [a, b, k, parts]: readonly [number, number, number, number]): number => ((Math.floor(seed * 256) * a + c * b + k) % parts) / parts;

/** How wide a wall's shop fronts are over its bays. */
export const shopWide = (seed: number): number => ((seed * 3.1) % 1 > 0.5 ? 1 : 2);

/** The light behind the front `c` of a wall (the screen's colour); null with its shutter down. */
export const shopLight = (seed: number, c: number): readonly [number, number, number] | null => {
  if (roll(seed, c, SHOP_ROLL.shutter) >= SHOP_ROLL.shut) return null;
  const its = roll(seed, c, SHOP_ROLL.light);
  const h = its > SHOP_ROLL.pink[0] && its <= SHOP_ROLL.pink[1] && c % 2 === 1 ? 0 : its;
  return LIGHTS.find(([from]) => from === 0 || h > from)![1];
};
