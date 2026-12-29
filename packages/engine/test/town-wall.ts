import { FILM } from "../src/npr/film-curve";
import { type TownWall, townAlpha } from "../src/npr/town-mark";
import { WALL_WEAR } from "../src/npr/wall-wear";
import { WORN_MARK } from "../src/npr/worn-mark";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import type { Value } from "./glsl-functions";
import { HOUSE, type How, PLASTER, type Vec, wear } from "./worn-wall";

/** A worn wall of the city worked out on the CPU (`npr/wall-town.ts`, ADR-0143 P3a-3): its own GLSL, the patterns made up by the test. */

export interface TownAt extends How {
  /** Metres along the wall and up from the ground floor. */
  readonly q: Vec;
  readonly state?: number;
  readonly of?: TownWall;
  readonly floors?: number;
  readonly night?: number;
  readonly dist?: number;
  readonly hue?: Vec;
  readonly bays?: number;
  readonly bay?: number;
  /** 0 a plinth, which has no storeys. */
  readonly storey?: number;
  readonly pipe?: 0 | 1 | 2;
  readonly style?: number;
  readonly shop?: boolean;
  readonly seed?: number;
  readonly n?: Vec;
  /** The colour's alpha itself, in place of a wall's. */
  readonly alpha?: number;
}
/** The wall at q: `k` = what is left of its paint's light, in linear light and before the night's power; `bare` = how much of the plaster is off; `out` the shader's own variables after it. */
export const town = (o: TownAt) => {
  const night = o.night ?? 1;
  const albedo = [0.4, 0.4, 0.4];
  const [x, y] = wallMeta(o.storey ?? HOUSE.storey, o.bay ?? HOUSE.bay, (o.style ?? HOUSE.style) + (o.shop ? 8 : 0), o.seed ?? HOUSE.seed);
  const mark = 1 + 3 * (o.bays ?? HOUSE.bays) + (o.pipe ?? 0);
  const alpha = o.alpha ?? townAlpha(o.state ?? 1, o.of ?? "plaster", o.floors ?? 3);
  const { value, out, looks } = wear("townWear", [albedo, [...o.q], [x, y + WORN_MARK * mark], alpha, [...(o.n ?? [0, 0, 1])], night, [...(o.hue ?? PLASTER)], o.dist ?? 5, 0.5] as Value[], o);
  const paint = value as number[];
  const power = (1 + (WALL_WEAR.night - 1) * night) / FILM.gamma;
  return { paint, k: paint.map((c) => (c / 0.4) ** (1 / power)), bare: out["wearBare"] as number, out, looks };
};
