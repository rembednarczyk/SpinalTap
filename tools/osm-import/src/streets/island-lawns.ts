/**
 * The orthophoto's green over an island of the streets' ground (`graph-bands.ts`, `islands`): its
 * share, which lays a green island whole as lawn, and the lawns of a paved one. Chopina 6's forecourt
 * (w67884896) is setts and asphalt with two lawns by the facade, 122 m² the cover shows green: laid
 * whole as sidewalk, they were lost under it (G-1605, T-428).
 */
import { type Pt, pointInRing, ringBounds, signedArea, simplifyRing } from "../geometry.ts";
import { COVER } from "../../../orto/src/classify.ts";
import { type Area, areaOfRing, grown, join, less, rings, within } from "./clip.ts";

/** The step of the orthophoto's samples over an island or a verge (m): the cover's cell. */
const ISLAND_STEP = 0.5;
/** The least lawn laid in a paved island (m²): a bed by a facade, not a speck of moss between setts. */
export const LAWN_MIN = 4;
/** Half the widest seam of other cover a lawn is closed over (m): a kerb, a shade, a crown's edge. */
const LAWN_CLOSE = 0.5;
/** Half the narrowest lawn, and strip of paving between a lawn and the island's edge, laid (m): narrower, a hair the rounding drops, bare. */
const LAWN_THIN = 0.25;
/** How far a lawn's outline strays from the cover's cells' staircase (m): half a cell. */
const LAWN_SIMPLIFY = ISLAND_STEP / 2;

/** The samples of a ring (`ISLAND_STEP` apart: the orthophoto cover's own cells) in rows, each with whether the orthophoto shows it green. */
const samples = (ring: readonly Pt[], cover: (p: Pt) => number, at: (x: number, z: number, inside: boolean, green: boolean) => void): void => {
  const box = ringBounds(ring);
  const step = ISLAND_STEP;
  for (let z = box.minZ + step / 2; z < box.maxZ; z += step)
    for (let x = box.minX + step / 2; x < box.maxX; x += step) {
      const inside = pointInRing({ x, z }, ring);
      at(x, z, inside, inside && cover({ x, z }) === COVER.green);
    }
};

/** The share of a ring's samples the orthophoto shows green. */
export const greenShare = (ring: readonly Pt[], cover: (p: Pt) => number): number => {
  let [green, all] = [0, 0];
  samples(ring, cover, (_x, _z, inside, isGreen) => {
    if (inside) all++;
    if (isGreen) green++;
  });
  return all === 0 ? 0 : green / all;
};

/**
 * The lawns of a ring the orthophoto shows green: its green cells, a row's run at a time, closed over
 * seams up to `2 * LAWN_CLOSE` across, simplified off the cells' staircase and kept from `LAWN_MIN`.
 * Not cut to the ring: `islandLawns` takes them within the island.
 */
export const greenPatches = (ring: readonly Pt[], cover: (p: Pt) => number): Area => {
  const half = ISLAND_STEP / 2;
  const runs: Area[] = [];
  let run: { x0: number; x1: number; z: number } | null = null;
  const close = () => {
    if (run)
      runs.push(
        areaOfRing([
          { x: run.x0 - half, z: run.z - half },
          { x: run.x1 + half, z: run.z - half },
          { x: run.x1 + half, z: run.z + half },
          { x: run.x0 - half, z: run.z + half },
        ]),
      );
    run = null;
  };
  samples(ring, cover, (x, z, _inside, isGreen) => {
    if (run && (!isGreen || run.z !== z)) close();
    if (isGreen) run = run ? { ...run, x1: x } : { x0: x, x1: x, z };
  });
  close();
  if (runs.length === 0) return [];
  const closed = grown(grown(join(...runs), LAWN_CLOSE), -LAWN_CLOSE);
  return join(...rings(closed).map((r) => simplifyRing(r, LAWN_SIMPLIFY)).filter((r) => r.length >= 3 && Math.abs(signedArea(r)) >= LAWN_MIN).map(areaOfRing));
};

/**
 * The lawns of a paved island (`whole`, laid from `ring`): its `greenPatches`, no lawn narrower than
 * `2 * LAWN_THIN` and none of the paving between a lawn and the island's edge either (that goes to
 * the lawn): a hair of either the rounding drops would leave the ground bare. None under `LAWN_MIN`.
 */
export const islandLawns = (whole: Area, ring: readonly Pt[], cover: (p: Pt) => number): Area => {
  const patches = greenPatches(ring, cover);
  if (patches.length === 0) return [];
  const green = grown(grown(within(whole, patches), -LAWN_THIN), LAWN_THIN);
  if (green.length === 0) return [];
  const paved = grown(grown(less(whole, green), -LAWN_THIN), LAWN_THIN);
  const lawns = within(less(whole, paved), grown(green, 2 * LAWN_THIN));
  // A patch the island's edge cut under `LAWN_MIN` stays paving.
  return join(...rings(lawns).filter((r) => Math.abs(signedArea(r)) >= LAWN_MIN).map(areaOfRing));
};
