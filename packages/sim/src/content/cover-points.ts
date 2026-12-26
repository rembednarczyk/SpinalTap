import type { CoverPoint } from "./cover-point";
import { W3_COVER_POINTS } from "./tessen-w3/cover";

export type { CoverPoint } from "./cover-point";

/** Every cover point of the city, hand-placed (stage 7a: W-3's); stage 7b adds the streets' from the prisms. */
export const COVER_POINTS: readonly CoverPoint[] = [...W3_COVER_POINTS];

/** The cover points of a world, and each by its id. */
export interface CoverPlan {
  readonly points: readonly CoverPoint[];
  /** The point with `id`, or undefined when the content has none (a save from other content). */
  of(id: string): CoverPoint | undefined;
}

/** The city's points, with those of a world of its own (`ChunkDef.cover`, ADR-0144). */
export const coverPlan = (own: readonly CoverPoint[] = []): CoverPlan => {
  const points = own.length > 0 ? [...COVER_POINTS, ...own] : COVER_POINTS;
  const byId = new Map(points.map((p) => [p.id, p]));
  return { points, of: (id) => byId.get(id) };
};

const CITY_COVER = coverPlan();
/** The city's point with `id`. */
export const coverPointOf = CITY_COVER.of;
