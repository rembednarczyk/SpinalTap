import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites";
import type { OsmData } from "../../osm-import/src/osm.ts";
import { type LanduseWorld, cityLanduseWorld, flatRing, landuseBareAt } from "./landuse-bare";
import { SCANLINE } from "./scanline";

/**
 * Bare terrain between a carriageway and its pavement (`kerb-gap-bare`, G-522, proposed in the
 * review of G-440): a point of a 0.25 m grid on no ground piece of the map's, outside buildings and
 * lawns, beds and water (drawn or not), at most `KERB_GAP` from a road's edge, with paving on the
 * same side, past it along the line from the road's nearest point, before `KERB_GAP` from that
 * point and with nothing else between. A strip wider than that, or one ending at a wall or a lawn,
 * is another kind of bare. A cell `landuse-bare` counts is left to it, so the coverage report holds
 * each bare place once. Each chunk is rasterised on its own, on one raster in turn: the city takes
 * under a second.
 */

type Pt = { readonly x: number; readonly z: number };
type Ring = readonly Pt[];
type Box = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
type Finding = { readonly at: string; readonly what: string };

/** The grid (m): samples at cells' middles, off the import's 0.1 m vertices and the chunks' seams. */
export const KERB_GRID = 0.25;
/** The widest gap between a road's edge and its pavement the check counts (m). */
export const KERB_GAP = 3;
/** The step along the line from the road out to the pavement (m), half a cell. */
const MARCH = KERB_GRID / 2;

export interface KerbWorld {
  /** The carriageways and car parks of the map (ground pieces `road`). */
  readonly roads: readonly Ring[];
  /** The map's paving a walker stands on: pavements, footways, squares, cobbles, steps, crossings. */
  readonly paving: readonly Ring[];
  /** Everything else that covers the ground: buildings, the other ground pieces, lawns and water of the map data. */
  readonly covered: readonly Ring[];
  readonly chunks: readonly Box[];
  /** A sample `landuse-bare` counts already. */
  readonly landuseBare?: (x: number, z: number) => boolean;
}

const ROAD = 1;
const PAVED = 2;
const COVERED = 4;

type Boxed = { readonly ring: Ring; readonly box: Box };
const boxed = (ring: Ring): Boxed => ({
  ring,
  box: {
    minX: Math.min(...ring.map((p) => p.x)),
    maxX: Math.max(...ring.map((p) => p.x)),
    minZ: Math.min(...ring.map((p) => p.z)),
    maxZ: Math.max(...ring.map((p) => p.z)),
  },
});
const meets = (a: Box, b: Box) => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;

/**
 * A chunk's raster: what covers each sample, and the nearest point of a road's edge to the bare ones.
 * One raster serves every chunk in turn (`lay`): a chunk's four arrays anew each time, about 9 MB, made
 * the heap of the whole scan collect again and again (G-1689: 42% of the check's time in context).
 */
class Raster {
  x0 = 0;
  z0 = 0;
  nx = 0;
  nz = 0;
  /** The cells whose sample may lie in the chunk: the margin past it is for the line out to the paving only. */
  i0 = 0;
  i1 = -1;
  j0 = 0;
  j1 = -1;
  cells = new Uint8Array(0);
  gap = new Float32Array(0);
  nearX = new Float32Array(0);
  nearZ = new Float32Array(0);
  /** Lays the raster over the box round the chunk, cleared. */
  lay(b: Box, chunk: Box): void {
    this.x0 = Math.floor(b.minX);
    this.z0 = Math.floor(b.minZ);
    this.nx = Math.ceil((b.maxX - this.x0) / KERB_GRID);
    this.nz = Math.ceil((b.maxZ - this.z0) / KERB_GRID);
    const n = this.nx * this.nz;
    if (n > this.cells.length) {
      this.cells = new Uint8Array(n);
      this.gap = new Float32Array(n);
      this.nearX = new Float32Array(n);
      this.nearZ = new Float32Array(n);
    } else this.cells.fill(0, 0, n);
    // `nearX` and `nearZ` are read only where `gap` is set, with them.
    this.gap.fill(Infinity, 0, n);
    this.i0 = Math.max(0, Math.floor((chunk.minX - this.x0) / KERB_GRID - 0.5));
    this.i1 = Math.min(this.nx - 1, Math.ceil((chunk.maxX - this.x0) / KERB_GRID - 0.5));
    this.j0 = Math.max(0, Math.floor((chunk.minZ - this.z0) / KERB_GRID - 0.5));
    this.j1 = Math.min(this.nz - 1, Math.ceil((chunk.maxZ - this.z0) / KERB_GRID - 0.5));
  }
  x(i: number): number {
    return this.x0 + (i + 0.5) * KERB_GRID;
  }
  z(j: number): number {
    return this.z0 + (j + 0.5) * KERB_GRID;
  }
  at(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / KERB_GRID);
    const j = Math.floor((z - this.z0) / KERB_GRID);
    return i >= 0 && j >= 0 && i < this.nx && j < this.nz ? this.cells[j * this.nx + i]! : COVERED;
  }
  /** Marks the samples inside the ring (even-odd, a scanline per row). */
  fill(r: Boxed, bit: number): void {
    const j0 = Math.max(0, Math.ceil((r.box.minZ - this.z0) / KERB_GRID - 0.5));
    const j1 = Math.min(this.nz - 1, Math.floor((r.box.maxZ - this.z0) / KERB_GRID - 0.5));
    const row = SCANLINE;
    for (let j = j0; j <= j1; j++) {
      row.cross(r.ring, this.z(j));
      for (let k = 0; k + 1 < row.n; k += 2) {
        const i0 = Math.max(0, Math.ceil((row.xs[k]! - this.x0) / KERB_GRID - 0.5));
        const i1 = Math.min(this.nx - 1, Math.floor((row.xs[k + 1]! - this.x0) / KERB_GRID - 0.5));
        for (let i = i0; i <= i1; i++) this.cells[j * this.nx + i]! |= bit;
      }
    }
  }
  /** Keeps, for each bare sample of the chunk within `KERB_GAP` of the ring's edges, the nearest point on them. */
  nearest(ring: Ring): void {
    for (let k = 0, m = ring.length - 1; k < ring.length; m = k++) {
      const a = ring[m]!;
      const b = ring[k]!;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len2 = dx * dx + dz * dz || 1;
      const i0 = Math.max(this.i0, Math.floor((Math.min(a.x, b.x) - KERB_GAP - this.x0) / KERB_GRID));
      const i1 = Math.min(this.i1, Math.ceil((Math.max(a.x, b.x) + KERB_GAP - this.x0) / KERB_GRID));
      const j0 = Math.max(this.j0, Math.floor((Math.min(a.z, b.z) - KERB_GAP - this.z0) / KERB_GRID));
      const j1 = Math.min(this.j1, Math.ceil((Math.max(a.z, b.z) + KERB_GAP - this.z0) / KERB_GRID));
      for (let j = j0; j <= j1; j++) {
        const z = this.z(j);
        for (let i = i0; i <= i1; i++) {
          const c = j * this.nx + i;
          if (this.cells[c] !== 0) continue;
          const x = this.x(i);
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
          const px = a.x + dx * t;
          const pz = a.z + dz * t;
          const d = Math.hypot(x - px, z - pz);
          if (d < this.gap[c]!) {
            this.gap[c] = d;
            this.nearX[c] = px;
            this.nearZ[c] = pz;
          }
        }
      }
    }
  }
  /** Whether the line from the road's nearest point out through the sample reaches paving over bare ground only. */
  pavedPast(c: number, x: number, z: number): boolean {
    const d = this.gap[c]!;
    const ux = (x - this.nearX[c]!) / d;
    const uz = (z - this.nearZ[c]!) / d;
    // Back to the road: a cell of the road itself is the kerb's raster, anything else stands between.
    for (let t = -MARCH; t > -d; t -= MARCH) {
      const bits = this.at(x + ux * t, z + uz * t);
      if (bits !== 0 && bits !== (ROAD | COVERED)) return false;
    }
    for (let t = MARCH; t <= KERB_GAP - d; t += MARCH) {
      const bits = this.at(x + ux * t, z + uz * t);
      if (bits & PAVED) return true;
      if (bits !== 0) return false;
    }
    return false;
  }
}

const inChunk = (c: Box, x: number, z: number) => x >= c.minX && x < c.maxX && z >= c.minZ && z < c.maxZ;

/** The bare samples between the world's carriageways and pavements: one finding per point, at its metre. */
export const kerbGapBare = (w: KerbWorld): Finding[] => {
  const [roads, paving, covered] = [w.roads.map(boxed), w.paving.map(boxed), w.covered.map(boxed)];
  const out: Finding[] = [];
  const grid = new Raster();
  for (const chunk of w.chunks) {
    const reach = 2 * KERB_GAP;
    const box = { minX: chunk.minX - reach, maxX: chunk.maxX + reach, minZ: chunk.minZ - reach, maxZ: chunk.maxZ + reach };
    const near = (rs: readonly Boxed[]) => rs.filter((r) => meets(r.box, box));
    grid.lay(box, chunk);
    const chunkRoads = near(roads);
    for (const r of chunkRoads) grid.fill(r, ROAD | COVERED);
    for (const r of near(paving)) grid.fill(r, PAVED | COVERED);
    for (const r of near(covered)) grid.fill(r, COVERED);
    for (const r of chunkRoads) grid.nearest(r.ring);
    for (let j = grid.j0; j <= grid.j1; j++)
      for (let i = grid.i0; i <= grid.i1; i++) {
        const c = j * grid.nx + i;
        const gap = grid.gap[c]!;
        if (grid.cells[c] !== 0 || !(gap <= KERB_GAP) || gap < 1e-6) continue;
        const x = grid.x(i);
        const z = grid.z(j);
        if (!inChunk(chunk, x, z) || w.landuseBare?.(x, z) || !grid.pavedPast(c, x, z)) continue;
        out.push({ at: `${x.toFixed(0)},${z.toFixed(0)}`, what: `kerb gap ${x.toFixed(2)},${z.toFixed(2)}, ${gap.toFixed(2)} m off the road` });
      }
  }
  return out;
};

const PAVING = new Set(["sidewalk", "footway", "square", "cobble", "steps", "crossing"]);

/** The city's world: the game's ground pieces and buildings, the map data's lawns and water, `landuse-bare`'s cells (of `landuse`, the scan's shared world). */
export const cityKerbWorld = (osm: OsmData, landuse: LanduseWorld = cityLanduseWorld(osm)): KerbWorld => {
  const ground = MAP_CHUNKS.flatMap((c) => c.ground);
  const of = (keep: (s: string) => boolean) => ground.filter((g) => keep(g.surface)).map((g) => flatRing(g.outline));
  return {
    // A zebra is a piece of the carriageway of its own since the ground is a partition (ADR-0078 step 3); it is paving over it as before.
    roads: of((s) => s === "road" || s === "crossing"),
    paving: of((s) => PAVING.has(s)),
    covered: [...of((s) => s !== "road" && !PAVING.has(s)), ...landuse.buildings, ...landuse.green],
    chunks: landuse.chunks,
    landuseBare: landuseBareAt(landuse),
  };
};
