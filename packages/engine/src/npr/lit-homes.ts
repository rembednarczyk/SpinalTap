import { TOWN_WALL } from "./town-mark";
import { WORN_MARK, WORN_TOP } from "./worn-mark";

/**
 * More lit homes over the ground floor of the fourteen houses with a front of 2077 (ADR-0143, the user's decision of 31.12): besides
 * those the shader's `hash` lights everywhere, so many more by a roll in whole numbers, the same on every card. It is square in the
 * window's place along the wall and in its storey, so no line of them shows; its numbers were picked by how the fourteen fronts come
 * out: few stand side by side, and most are on the south side, where hardly a window was lit.
 */
export const LIT_HOMES = {
  /** Of `parts` rolls this many are lit at full night. */
  lit: 28,
  parts: 101,
  /** The roll: the bay's square, the storey's, both together, the seed's bin, the bay, the storey, and this more. */
  by: [50, 21, 2, 57, 23, 97, 17],
  /** Single windows lit besides, by the seed's bin, the bay and the storey: down the street from the clinic a front had but one. */
  more: [[219, 0, 1], [255, 1, 2]],
} as const;

/** The roll of the window in the bay `c` (from 0) and the storey `row` (from 1) of a wall whose seed is in this bin. */
export const homeRoll = (bin: number, c: number, row: number): number => {
  const [cc, rr, cr, b, one, storey, more] = LIT_HOMES.by;
  return (c * c * cc + row * row * rr + c * row * cr + bin * b + c * one + row * storey + more) % LIT_HOMES.parts;
};

/** Whether that window is one of the single ones. */
export const homeMore = (bin: number, c: number, row: number): boolean => LIT_HOMES.more.some(([b, cc, r]) => b === bin && cc === c && r === row);

const [CC, RR, CR, B, C, R, MORE] = LIT_HOMES.by.map((n) => n.toFixed(1));

/** In `facadeGlass`, after `lit`. */
export const LIT_HOMES_GLSL = /* glsl */ `#ifdef WORN
  if (meta.y > ${WORN_MARK - 0.5} && meta.y < ${WORN_TOP}.0 && !${TOWN_WALL} && row > 0.5) {
    float bin = floor(seed * 256.0);
    float roll = mod(c * c * ${CC} + row * row * ${RR} + c * row * ${CR} + bin * ${B} + c * ${C} + row * ${R} + ${MORE}, ${LIT_HOMES.parts}.0);
    lit = max(lit, step(roll + 0.5, ${LIT_HOMES.lit}.0 * night));
    vec3 home = vec3(bin, c, row);
    if (${LIT_HOMES.more.map((m) => `distance(home, vec3(${m.map((n) => n.toFixed(1)).join(", ")})) < 0.5`).join(" || ")}) lit = max(lit, step(0.5, night));
  }
#endif`;
