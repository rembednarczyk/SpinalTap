import { NAV_GROUND_TABLE } from "./nav-ground.generated";
import { lazyHeight } from "./lazy";

/**
 * The terrain under the city's level graph's nodes that stand on the street, Alchemia's and W-3's (ADR-0115 B3c6d1b):
 * baked by `pnpm map:bake` (`nav-ground.generated.ts`, the bake's test in `baked-terrain.test.ts` reads it off the map),
 * so the city's graph is made, and searched, without the chunks under them. The streamer makes it when it is set up,
 * wherever she stands, and a level search reads every node: Alchemia's chunks read their neighbours through the seams as
 * far as Krakowskie's west end, W-3's stand on the quay. A point not in the table is an error naming it, never another
 * height. Pattern: the baked terrain of the metro's entrances (`metro-ground.generated.ts`, B3c6a) and the places'
 * heights (`SITE_HEIGHTS`).
 */

/** The table's key of a point: its coordinates as the shortest text that reads back to them. */
export const navGroundKey = (x: number, z: number): string => `${x},${z}`;

/** The terrain at (x, z) under a node of the city's graph, as `groundY` gave it when the table was baked. */
export const navGroundY = (x: number, z: number): number => {
  const y = NAV_GROUND_TABLE[navGroundKey(x, z)];
  if (y === undefined) throw new Error(`the city's level graph: no terrain baked at ${navGroundKey(x, z)} (\`pnpm map:bake\`)`);
  return y;
};

/** A node's point on the street at (x, z), its height from the table read on first use (`lazyHeight`), as a module's graph made at its import wants. */
export const navGround = (x: number, z: number): { readonly x: number; readonly y: number; readonly z: number } => lazyHeight(x, z, () => navGroundY(x, z));
