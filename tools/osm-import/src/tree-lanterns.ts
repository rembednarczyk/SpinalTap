/**
 * The street lamps' lanterns against the trees' drawn crowns (G-267): the glitch scan's
 * `lamp-in-crown` finds a light buried in the leaves by the renderer's models. The import does not
 * read those models (they need `@seki/core`, which its node does not resolve), so it holds their
 * measures here, kept equal to the renderer's by `tree-lanterns.test.ts`: the lights of each standing
 * lamp and how far each species' crown reaches at each height. It reads a crown a little wider than
 * the scan (its full reach, not 0.85 of it, and the whole band round each step), so a crown this
 * clears the scan clears too.
 */
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import type { StreetPropItem, StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import { treeScale, treeSpecies, treeSpread } from "../../../packages/core/src/world/trees.ts";
import type { Pt } from "./geometry.ts";

/** The lights of the standing lamps at size 1 (m, across, up, ahead of the lamp's yaw): `prop-lamps.ts`. */
export const LAMP_LIGHTS: Readonly<Partial<Record<StreetPropKind, readonly (readonly [number, number, number])[]>>> = {
  "lamp-pastoral": [[0, 3.64, 1.05]],
  "lamp-candelabra": [
    [0.41, 3.78, 0.41],
    [0.41, 3.78, -0.41],
    [-0.41, 3.78, -0.41],
    [-0.41, 3.78, 0.41],
    [0, 4.15, 0],
  ],
  "lamp-modern-pole": [
    [-0.8, 7.45, 0],
    [0.8, 7.45, 0],
  ],
  "lamp-road": [[0, 8.8, 2.38]],
  "lamp-park": [[0, 3.92, 0]],
};

/** The height of a step of `CROWN_PROFILE` (m at size 1). */
export const CROWN_STEP = 0.5;

/**
 * How far each species' drawn crown (`prop-green.ts`: lime, maple, horse chestnut, oak, poplar)
 * reaches from its trunk at size 1, step by `CROWN_STEP` up from its foot (m, rounded up): the
 * farthest vertex within the scan's band (0.35 m) of the step, nothing over the last.
 */
export const CROWN_PROFILE: readonly (readonly number[])[] = [
  [0.3, 0, 0, 0.4, 0.4, 0.4, 1.3, 2, 2.6, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8, 2.8, 2.7, 2.3, 1.5, 1.3, 0.5],
  [0, 0.3, 0.4, 0.4, 0.4, 1.4, 2.3, 2.6, 2.8, 3.1, 3.4, 3.4, 3.4, 3.4, 3.4, 3.2, 1.9, 1.6],
  [0, 0, 0.4, 0.4, 0.3, 1.4, 2.6, 3, 3.3, 3.4, 3.4, 3.4, 3.3, 3.2, 2.9, 2.6, 2.1, 1.7],
  [0, 0, 0.5, 0.6, 0.8, 0.8, 1.4, 3.2, 4.2, 4.5, 4.5, 4.5, 4.5, 4.4, 4, 3.4, 3, 2.5, 2.4, 2.1],
  [0, 0, 0.5, 0.5, 0.5, 0.3, 0.4, 1.5, 2.5, 2.8, 3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 3.1, 2.9, 2.5, 1.6, 1.5, 1.2, 0.6],
];

const WIDEST = Math.max(...CROWN_PROFILE.flat());

/** A species' crown's reach at `rel` metres over its foot at size 1; 0 under it and over its top. */
const reachAt = (species: number, rel: number): number => (rel < 0 ? 0 : (CROWN_PROFILE[species]?.[Math.floor(rel / CROWN_STEP)] ?? 0));

type Light = { readonly x: number; readonly y: number; readonly z: number };

/** The lights of the placed standing lamps, as the renderer hangs them (`placePoint`), by a grid. */
export class Lanterns {
  private readonly grid = new SpatialHash<Light>(4);
  constructor(pieces: Iterable<StreetPropItem>) {
    for (const l of pieces) {
      const c = Math.cos(l.yaw);
      const s = Math.sin(l.yaw);
      for (const [x, y, z] of LAMP_LIGHTS[l.prop] ?? []) {
        const at = { x: l.x + x * c + z * s, y: l.y + y, z: l.z - x * s + z * c };
        this.grid.insertPoint(at, at.x, at.z);
      }
    }
  }

  /** Whether a lantern hangs in the drawn crown of the tree `variant` at p, its foot at `foot` (m). */
  inCrown(p: Pt, foot: number, variant: number): boolean {
    const size = treeScale(variant);
    const across = size * treeSpread(variant);
    const species = treeSpecies(variant);
    return this.grid.queryRadius(p.x, p.z, WIDEST * across).some((l) => Math.hypot(l.x - p.x, l.z - p.z) / across < reachAt(species, (l.y - foot) / size));
  }
}
