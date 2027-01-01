import { clinicWall } from "./worn-mark";

/**
 * A shop front's light and its shutter by its building's seed and its place along the wall. Drawn by the shaders alone they
 * hang on a card's `sin`; where the neons light the street (ADR-0143 P1d-2) the light before a front has to be the front's
 * own, so there they are rolled in whole numbers, the same on every card and here. One shop has one light, as in the vision.
 */

/** What a pink front's roll goes up by among the neons, by night: its light there is a deeper pink than elsewhere (ADR-0143, the model street). */
const DEEP = 2;

/** From which roll on (0..1) a front has which light; the last one is no roll's: a house of `WARM` by day (`GREY`). */
const LIGHTS = [
  [DEEP, [0.9, 0.28, 0.66]],
  [0.82, [0.35, 0.92, 1]],
  [0.66, [1, 0.42, 0.78]],
  [0.5, [0.75, 1, 0.6]],
  [-0.5, [1, 0.8, 0.52]],
  [-Infinity, [0.22, 0.228, 0.243]],
] as const;

/** The roll of a front whose panes are plain grey glass (the last of `LIGHTS`). */
const GREY = -1;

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

const colour = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const over = ([from, c]: (typeof LIGHTS)[number]): string => `h > ${f(from)} ? ${colour(c)} :`;
const [PINKEST, CYAN, ROSE, GREEN, WARMTH, NONE] = LIGHTS;

/** The colour of a front's light by its roll `h`, as GLSL, on lines of its own: the deep pink is only the neons', the grey only of the looks whose rolls can be `GREY`. In brackets: Babylon drops a line that is a semicolon alone. */
export const SHOP_LIGHT = `(
#ifdef NEON
  ${over(PINKEST)}
#endif
  ${[CYAN, ROSE, GREEN].map(over).join(" ")}
#if defined(WORN) || defined(NEON)
  ${over(WARMTH)} ${colour(NONE[1])}
#else
  ${colour(WARMTH[1])}
#endif
)`;

/**
 * On the clinic's wall, of 2077 or among the neons (ADR-0143 P3a-3), every front has the light of this one, by night and by day: the
 * pane on the door's one side was yellow, on its other side and in the door pink, one room, and by day the far windows were brown.
 */
export const CLINIC_LIGHT = 0;

/**
 * Houses of the model street with two pink windows at most by night: by the seed's bin and where they stand (world m: x from and to, z
 * from and to), only the fronts to the street (they face -z) up to the front `last` stay pink, the others are warm. A front is told by its
 * wall's direction and its number, never by a place on it: a line through a pane left it with two colours. The rings' shop, and the Siec,
 * whose door stands in its third front between two warm windows. By day the panes of a `grey` one have no colour: the two that are pink
 * by night were brown and those beside them plum.
 */
const WARM = [
  { bin: 199, at: [350, 372, -88, -63], last: 9, grey: false },
  { bin: 215, at: [324, 345, -73, -47], last: 0, grey: true },
] as const;
const STREET = -0.9;
/** Whether the front `c` is one of those that are not pink, on a wall that faces `nz` along z, by any place on it: here, and in GLSL. */
export const warmFront = (seed: number, c: number, x: number, z: number, nz: number): boolean =>
  WARM.some(({ bin, at: [a, b, from, to], last }) => Math.floor(seed * 256) === bin && x > a && x < b && z > from && z < to && (nz > STREET || c > last));
const stands = ({ bin, at: [a, b, from, to] }: (typeof WARM)[number]): string => `abs(floor(seed * 256.0) - ${f(bin)}) < 0.5 && vWorldPos.x > ${f(a)} && vWorldPos.x < ${f(b)} && vWorldPos.z > ${f(from)} && vWorldPos.z < ${f(to)}`;
const warmHere = WARM.map((w) => `(${stands(w)} && (vNormal.z > ${f(STREET)} || c > ${f(w.last + 0.5)}))`).join(" || ");
const greyHere = WARM.filter((w) => w.grey).map((w) => `(${stands(w)})`).join(" || ");

/** A roll of the front whose number is in `c`, as GLSL. */
const rolled = ([a, b, k, parts]: readonly [number, number, number, number], c: string): string => `mod(floor(seed * 256.0) * ${f(a)} + ${c} * ${f(b)} + ${f(k)}, ${f(parts)}) / ${f(parts)}`;

const OLD = { light: "hash(vec2(c, seed * 53.0))", shutter: "hash(vec2(c, seed * 7.0))" } as const;
const [PINK, CLEAR] = SHOP_ROLL.pink.map(f) as [string, string];
const LAST = SHOP_ROLL.pinkLast.toFixed(5);

/** In GLSL: whether it is night enough for the front `c` to have its light among the neons. */
const dark = (night: string, c = "c"): string => `${night} > mix(${SHOP_ROLL.from.map(f).join(", ")}, hash(vec2(${c}, seed * 31.0)))`;

/** GLSL that asks once, into the bool `its`, what both of a front's lines ask (`shopLine`'s `known`); `when`: a condition without which nobody asks. */
export const shopDark = (its: string, night: string, when = ""): string => `#if defined(WORN) || defined(NEON)\n  bool ${its} = ${when && `${when} && `}${dark(night)};\n#endif`;

/**
 * The light's roll among the neons, worked out once however many limits it is held against. The clinic's fronts all take the one
 * front's number before the roll, not a second roll after it.
 */
const neonLight = (night?: string, known?: string): string => {
  const one = f(CLINIC_LIGHT);
  const roll = `float roll = ${rolled(SHOP_ROLL.light, "by")};
      h = roll > ${PINK} && roll <= ${CLEAR} ? (mod(by, 2.0) < 0.5 && (by < 3.5 || roll < ${LAST}) ? roll + ${f(DEEP)} : 0.0) : roll;`;
  return `  float h;
  {
    float by = c;
${night ? `    bool on = ${known ?? dark(night)};\n` : ""}    if (${clinicWall("vWorldPos")}) {
      by = ${one};
${night ? `      on = ${dark(night, one)};\n` : ""}    }
    ${night ? "if (on) " : ""}{
      ${roll}
    }${night ? ` else h = ${OLD.light.replace("(c,", "(by,")};` : ""}
  }
  if (h > ${f(DEEP)} && (${warmHere})) h = 0.0;`;
};

/**
 * A line of GLSL that rolls a front's light (into `h`) or its shutter with the shader's `hash` (c = the front along the wall), and by
 * `SHOP_ROLL` among the neons; `night`: how much of it there is (0..1), as GLSL; `known`: the bool that has the answer of `shopDark` already.
 */
export const shopLine = (line: string, night?: string, known?: string): string => {
  const both = (a: string, b: string): string => `#ifdef NEON\n${a}\n#else\n${b}\n#endif`;
  if (!line.includes(OLD.light)) {
    const shutter = `(${rolled(SHOP_ROLL.shutter, "c")})`;
    return both(line.replace(OLD.shutter, night ? `(${known ?? dark(night)} ? ${shutter} : ${OLD.shutter})` : shutter), line);
  }
  const clinic = `  if (${clinicWall("vWorldPos")}) h = ${OLD.light.replace("(c,", `(${f(CLINIC_LIGHT)},`)};`;
  const grey = night ? `\n#if defined(WORN) || defined(NEON)\n  if ((${greyHere}) && !(${known ?? dark(night)})) h = ${f(GREY)};\n#endif` : "";
  return `${both(neonLight(night, known), line)}\n#if defined(WORN) && !defined(NEON)\n${clinic}\n#endif${grey}`;
};

const roll = (seed: number, c: number, [a, b, k, parts]: readonly [number, number, number, number]): number => ((Math.floor(seed * 256) * a + c * b + k) % parts) / parts;

/** How wide a wall's shop fronts are over its bays. */
export const shopWide = (seed: number): number => ((seed * 3.1) % 1 > 0.5 ? 1 : 2);

/** The light behind the front `c` of a wall (the screen's colour), on the clinic's own (`clinic`) as `CLINIC_LIGHT` has it, a `warm` one (`warmFront`) never pink; null with its shutter down. */
export const shopLight = (seed: number, c: number, clinic = false, warm = false): readonly [number, number, number] | null => {
  if (roll(seed, c, SHOP_ROLL.shutter) >= SHOP_ROLL.shut) return null;
  const by = clinic ? CLINIC_LIGHT : c;
  const its = roll(seed, by, SHOP_ROLL.light);
  const pink = its > SHOP_ROLL.pink[0] && its <= SHOP_ROLL.pink[1];
  const h = !pink ? its : !warm && by % 2 === 0 && (by < 4 || its < SHOP_ROLL.pinkLast) ? its + DEEP : 0;
  return LIGHTS.find(([from]) => h > from)![1];
};
