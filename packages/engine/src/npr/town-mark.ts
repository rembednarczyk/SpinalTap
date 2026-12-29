/**
 * The worn walls of the rest of the city (ADR-0143 P3a-3, `wall-town.ts`): the colour's alpha says how worn a wall is, of what it
 * is made and how many storeys are over its ground floor, a step for each code down from `from`; a wall left alone has 1, and
 * under them all are the characters' 0.97 with 0.015 round it (`PERSON_FLAG`). How long the wall is and where its drainpipe runs
 * is over the style in uv2.y, as on the fronts of 2077 (`WORN_MARK`).
 */
export const TOWN_CODE = { from: 0.999, steps: 131072, state: 8, states: 32, floors: 15 } as const;

/** What a wall is made of, for its wear: plaster over brick, or the concrete slabs of a block. */
export type TownWall = "plaster" | "concrete";

export const townAlpha = (state: number, wall: TownWall, floors: number): number => {
  const worn = Math.max(0, Math.min(2 * TOWN_CODE.state, Math.round(state * TOWN_CODE.state)));
  return TOWN_CODE.from - (worn + TOWN_CODE.states * ((wall === "concrete" ? 1 : 0) + 2 * Math.max(0, Math.min(TOWN_CODE.floors, floors)))) / TOWN_CODE.steps;
};

/** In GLSL: whether a facade's fragment is of such a wall. */
export const TOWN_WALL = "(vColor.a > 0.9865 && vColor.a < 0.9995)";
