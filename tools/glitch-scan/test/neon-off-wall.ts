import type { StaticProp } from "../../../packages/sim/src/content/builders";
import type { BuildingWalls } from "../../../packages/sim/src/content/lublin/places";
import type { Finding } from "../src/map-coverage";

/** The walls a check reads: the import's (`places.ts`) or the game's drawn ones (`drawn-walls.ts`). */
export type WallsOf = Pick<BuildingWalls, "inBuilding" | "nearestWall">;

const near = (x: number, z: number) => `${x.toFixed(0)},${z.toFixed(0)}`;

/**
 * A game neon set against a wall (its centre within 0.2 m of one) whose plate, square to an
 * axis, leaves the slanting wall (G-160): an end of its long side over 0.4 m out in the air
 * (measured to that end's nearest wall), or over 15% of its width in a building, sampled along
 * the plate's middle, where the renderer draws the sign (the wall cuts the letters there).
 * By the walls as the game draws them, a room's front straightened (G-191): by the import's
 * outline, the signs on the clinic's and Neon Koi's fronts read as half in the wall.
 */
export const neonsOffWall = (props: readonly StaticProp[], walls: WallsOf): Finding[] =>
  props.flatMap(({ center: c, view }) => {
    if (view.kind !== "neon" || walls.nearestWall(c.x, c.z).d > 0.2) return [];
    const along = view.size.x >= view.size.z;
    const width = along ? view.size.x : view.size.z;
    const at = (t: number) => (along ? { x: c.x + t * width, z: c.z } : { x: c.x, z: c.z + t * width });
    const air = [-0.5, 0.5].map(at).filter((e) => !walls.inBuilding(e.x, e.z) && walls.nearestWall(e.x, e.z).d > 0.4);
    const samples = Array.from({ length: 40 }, (_, i) => at((i + 0.5) / 40 - 0.5));
    const inside = samples.filter((q) => walls.inBuilding(q.x, q.z)).length / samples.length;
    if (air.length === 0 && inside <= 0.15) return [];
    return [{ at: near(c.x, c.z), what: `${view.label ?? "neon"} ${(inside * 100).toFixed(0)}% in, ${air.length} end(s) off` }];
  });
