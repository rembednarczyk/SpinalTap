import type { CoverPoint } from "./cover-point";
import { W3_COVER_POINTS } from "./tessen-w3/cover";

export type { CoverPoint } from "./cover-point";

/** Every cover point of the world, hand-placed (stage 7a: W-3's); stage 7b adds the city's from the prisms. */
export const COVER_POINTS: readonly CoverPoint[] = [...W3_COVER_POINTS];

const byId = new Map(COVER_POINTS.map((p) => [p.id, p]));
/** The point with `id`, or undefined when the content has none (a save from other content). */
export const coverPointOf = (id: string): CoverPoint | undefined => byId.get(id);
