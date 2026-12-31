import { clinicWall } from "./worn-mark";

/**
 * A shop front's light and its shutter by its building's seed and its place along the wall. Drawn by the shaders alone they
 * hang on a card's `sin`; where the neons light the street (ADR-0143 P1d-2) the light before a front has to be the front's
 * own, so there they are rolled in whole numbers, the same on every card and here. One shop has one light, as in the vision.
 */

/** What a pink front's roll goes up by among the neons, by night: its light there is a deeper pink than elsewhere (ADR-0143, the model street). */
const DEEP = 2;

/** From which roll on (0..1) a front has which light, the last from 0. */
const LIGHTS = [
  [DEEP, [0.9, 0.28, 0.66]],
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
  /** A pink front past a wall's fourth keeps its light only up to this roll: the rolls go up by the light's second number a front, so no wall has more than two. */
  pinkLast: 78.5 / 107,
  /** The night from which on, each front at its own, the lights are these: by day the panes are as everywhere. */
  from: [0.35, 0.65],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** The colour of a front's light by its roll `h`, as GLSL. */
export const SHOP_LIGHT = LIGHTS.map(([from, c]) => (from > 0 ? `h > ${f(from)} ? vec3(${c.map(f).join(", ")})` : `vec3(${c.map(f).join(", ")})`)).join(" : ");

/**
 * On the clinic's front of 2077 (ADR-0143 P3a-3) the second front, which the door of the game stands in, has the light of the
 * first one, by night and by day: the pane on the door's one side was yellow, on its other side and in the door pink, one room.
 */
export const CLINIC_LIGHT = { front: 1, as: 0 } as const;

/** The short wall at the corner of the rings' shop (world m: x from and to, z from and to), its third pink one: warm, so the house has two. Too short to light the air (`neon-sources.ts`), so the shader alone knows it. */
const RINGS_CORNER = [350.9, 352.4, -79.6, -77.2] as const;

const rolled = ([a, b, k, parts]: readonly [number, number, number, number]): string => `mod(floor(seed * 256.0) * ${f(a)} + c * ${f(b)} + ${f(k)}, ${f(parts)}) / ${f(parts)}`;

const OLD = { light: "hash(vec2(c, seed * 53.0))", shutter: "hash(vec2(c, seed * 7.0))" } as const;
const [PINK, CLEAR] = SHOP_ROLL.pink.map(f) as [string, string];
const LIGHT_ROLL = rolled(SHOP_ROLL.light);
const NEW = { light: `(${LIGHT_ROLL} > ${PINK} && ${LIGHT_ROLL} <= ${CLEAR} ? (mod(c, 2.0) < 0.5 && (c < 3.5 || ${LIGHT_ROLL} < ${SHOP_ROLL.pinkLast.toFixed(5)}) ? ${LIGHT_ROLL} + ${f(DEEP)} : 0.0) : ${LIGHT_ROLL})`, shutter: `(${rolled(SHOP_ROLL.shutter)})` } as const;

/** A line of GLSL that rolls a front's light or its shutter with the shader's `hash` (c = the front along the wall), and by `SHOP_ROLL` among the neons; `night`: how much of it there is (0..1), as GLSL. */
export const shopLine = (line: string, night?: string): string => {
  const neon = (["light", "shutter"] as const).reduce((l, k) => l.replace(OLD[k], night ? `(${night} > mix(${SHOP_ROLL.from.map(f).join(", ")}, hash(vec2(c, seed * 31.0))) ? ${NEW[k]} : ${OLD[k]})` : NEW[k]), line);
  const both = (a: string, b: string): string => `#ifdef NEON\n${a}\n#else\n${b}\n#endif`;
  if (!line.includes(OLD.light)) return both(neon, line);
  // The clinic's: the same rolls once more, by the other front's number.
  const by = (l: string): string => `  if (${clinicWall("vWorldPos")} && abs(c - ${f(CLINIC_LIGHT.front)}) < 0.5) ${l.trim().replace("float ", "").replace(/\bc\b/g, f(CLINIC_LIGHT.as))}`;
  const [x0, x1, z0, z1] = RINGS_CORNER.map(f);
  const corner = `  if (vWorldPos.x > ${x0} && vWorldPos.x < ${x1} && vWorldPos.z > ${z0} && vWorldPos.z < ${z1}) h = 0.0;`;
  return `${both(neon, line)}\n#ifdef WORN\n${both(`${by(neon)}\n${corner}`, by(line))}\n#endif`;
};

const roll = (seed: number, c: number, [a, b, k, parts]: readonly [number, number, number, number]): number => ((Math.floor(seed * 256) * a + c * b + k) % parts) / parts;

/** How wide a wall's shop fronts are over its bays. */
export const shopWide = (seed: number): number => ((seed * 3.1) % 1 > 0.5 ? 1 : 2);

/** The light behind the front `c` of a wall (the screen's colour), on the clinic's own (`clinic`) as `CLINIC_LIGHT` has it; null with its shutter down. */
export const shopLight = (seed: number, c: number, clinic = false): readonly [number, number, number] | null => {
  if (roll(seed, c, SHOP_ROLL.shutter) >= SHOP_ROLL.shut) return null;
  const by = clinic && c === CLINIC_LIGHT.front ? CLINIC_LIGHT.as : c;
  const its = roll(seed, by, SHOP_ROLL.light);
  const pink = its > SHOP_ROLL.pink[0] && its <= SHOP_ROLL.pink[1];
  const h = !pink ? its : by % 2 === 0 && (by < 4 || its < SHOP_ROLL.pinkLast) ? its + DEEP : 0;
  return LIGHTS.find(([from]) => from === 0 || h > from)![1];
};
