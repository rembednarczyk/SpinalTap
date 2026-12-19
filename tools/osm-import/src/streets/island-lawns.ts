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
/**
 * How far a lawn's outline keeps inside the cover's green cells (m): simplified by `LAWN_SIMPLIFY`,
 * it stays short of the centre of the paved cell past them (`lawn-strip-on-paving` samples there).
 */
const LAWN_INSET = 0.1;
/**
 * Half the narrowest lawn laid (m): a strip of the green past the island's edge, a verge's or a
 * lawn's the cover's rule lays, is no lawn of the island, and laid beside theirs it left a slit bare.
 */
const LAWN_NARROW = 0.5;
/**
 * The paving by a lawn that goes to it (m): narrower than twice `SLIVER_HALF` (a wedge between the
 * lawn and the facade, a neck along it), or a piece under `SLIVER_AREA` (m²) once those are gone,
 * within `SLIVER_HALF * 2` of the lawn. The import cut such a wedge off and a chunk dropped it
 * under 0.5 m² (`chunkGround`): Chopina 6's facade by (−363; −191) was left bare.
 */
const SLIVER_HALF = 0.25;
const SLIVER_AREA = 1;
/**
 * How far a lawn's outline strays from its opening's arcs (m): their vertices 0.1 m apart and less,
 * rounded to 0.1 m, crossed the outline over and the import opened it again, off the facade.
 */
const LAWN_ARCS = 0.05;
/**
 * The walk by a carriageway's kerb a lawn keeps off (m): the widest sidewalk by the tags (3 m) and
 * the kerb's 0.3 m. An island by the kerb is the street's walk there: a lawn in it broke the walk
 * and narrowed it (`sidewalk-gap`, `sidewalk-width-jump`, Aleja Unii Lubelskiej by 1035; 95).
 */
const KERB_WALK = 3.3;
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
 * seams up to `2 * LAWN_CLOSE` across, kept `LAWN_INSET` inside them, simplified off the cells'
 * staircase and kept from `LAWN_MIN`.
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
  const closed = grown(grown(join(...runs), LAWN_CLOSE), -LAWN_CLOSE - LAWN_INSET);
  return join(...rings(closed).map((r) => simplifyRing(r, LAWN_SIMPLIFY)).filter((r) => r.length >= 3 && Math.abs(signedArea(r)) >= LAWN_MIN).map(areaOfRing));
};

/**
 * The lawns of a paved island (`whole`, laid from `ring`): its `greenPatches` off the walk by the
 * kerbs of `roads` (`KERB_WALK`), none narrower than `2 * LAWN_NARROW` nor under `LAWN_MIN`, with
 * the slivers of paving by them (`SLIVER_HALF`), simplified off their arcs (`LAWN_ARCS`).
 */
export const islandLawns = (whole: Area, ring: readonly Pt[], cover: (p: Pt) => number, roads: Area): Area => {
  const patches = greenPatches(ring, cover);
  if (patches.length === 0) return [];
  const kerbs = grown(within(roads, grown(whole, KERB_WALK)), KERB_WALK);
  const opened = grown(grown(less(within(whole, patches), kerbs), -LAWN_NARROW), LAWN_NARROW);
  // A patch the island's edge or the kerbs cut under `LAWN_MIN` stays paving.
  const green = join(...rings(opened).filter((r) => Math.abs(signedArea(r)) >= LAWN_MIN).map(areaOfRing));
  if (green.length === 0) return [];
  const rest = less(whole, green);
  const wide = grown(grown(rest, -SLIVER_HALF), SLIVER_HALF);
  const small = rings(wide).filter((r) => Math.abs(signedArea(r)) < SLIVER_AREA);
  const slivers = within(join(less(rest, wide), ...small.map(areaOfRing)), grown(green, 2 * SLIVER_HALF));
  // Simplified again off the slivers' arcs, and cut to the island: its own edges stay as they are.
  return within(join(...rings(join(green, slivers)).map((r) => areaOfRing(simplifyRing(r, LAWN_ARCS)))), whole);
};
