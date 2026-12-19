/**
 * The street lamps' lanterns against the trees' drawn crowns (G-267): the glitch scan's
 * `lamp-in-crown` finds a light buried in the leaves by the renderer's models. The import does not
 * read those models (they need `@seki/core`, which its node does not resolve), so it holds their
 * measures here, kept equal to the renderer's by `tree-lanterns.test.ts`: the lights of each standing
 * lamp and how far each species' crown reaches at each height. It reads a crown as the scan does
 * (0.85 of its reach, off the trunk), so a tree's size is chosen by what the scan finds (T-405).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import type { StreetPropItem, StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import { treeScale, treeSpecies, treeSpread } from "../../../packages/core/src/world/trees.ts";
import type { Pt } from "./geometry.ts";
import { REPO } from "./paths.ts";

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

/** The scan's band round a lantern's height in which a crown's reach is read (model units, `lamp-crown.ts`). */
export const CROWN_BAND = 0.35;
/** The scan's inside: nearer the trunk than this share of the crown's reach. */
const INSIDE = 0.85;
/** The scan's trunk (model units): no crown nearer than this. */
const TRUNK = 0.3;

/**
 * How far each species' drawn crown (`prop-green.ts`: lime, maple, horse chestnut, oak, poplar)
 * reaches at size 1 as the scan reads it at a height over the tree's foot: the farthest vertex
 * within `CROWN_BAND` of that height. Per species, pairs of the height (m, to 1 mm) from which a
 * reach (m, rounded up to 1 mm) holds, up to the next pair's; the last reach is 0
 * (`tree-crowns.json`, written by `tree-lanterns.test.ts` with `CROWNS_WRITE=1`).
 */
export const CROWN_SILHOUETTE: readonly (readonly number[])[] = JSON.parse(readFileSync(join(REPO, "tools/osm-import/src/tree-crowns.json"), "utf8")).species;

const WIDEST = Math.max(...CROWN_SILHOUETTE.flatMap((s) => s.filter((_, i) => i % 2 === 1)));

/** A species' crown's reach at `rel` metres over its foot at size 1; 0 under it and over its top. */
const reachAt = (species: number, rel: number): number => {
  const s = CROWN_SILHOUETTE[species] ?? [];
  let [lo, hi] = [0, s.length / 2];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (s[2 * mid]! <= rel) lo = mid + 1;
    else hi = mid;
  }
  return lo === 0 ? 0 : s[2 * lo - 1]!;
};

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

  /** Whether a lantern hangs in the drawn crown of the tree `variant` at p, its foot at `foot` (m), as the scan finds it. */
  inCrown(p: Pt, foot: number, variant: number): boolean {
    const size = treeScale(variant);
    const across = size * treeSpread(variant);
    const species = treeSpecies(variant);
    return this.grid.queryRadius(p.x, p.z, WIDEST * across).some((l) => {
      const off = Math.hypot(l.x - p.x, l.z - p.z) / across;
      return off > TRUNK && off < INSIDE * reachAt(species, (l.y - foot) / size);
    });
  }
}
