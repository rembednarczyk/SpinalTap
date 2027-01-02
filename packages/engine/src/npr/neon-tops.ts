/**
 * How high the buildings stand over the ground, metre by metre, for the neons' light to be dark behind them (ADR-0143 P1d-2): read off the
 * outlines once for each block of the grid and kept till a building there comes or goes (`neon-field.ts`).
 */

/** A building in the light's way: where its outline is and how high it stands (world y). */
export interface NeonSolid {
  readonly ring: readonly { readonly x: number; readonly z: number }[];
  readonly top: number;
}

/** No roof over a place: the street, or a metre a wall runs through. */
export const NO_SOLID = -99;

/** The corners of a metre from its middle, a little within it. */
const CORNERS = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]] as const;
/** Whether a place lies in an outline. */
export const within = (ring: NeonSolid["ring"], x: number, z: number): boolean => {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [p, q] = [ring[a]!, ring[b]!];
    if (p.z > z !== q.z > z && x < ((q.x - p.x) * (z - p.z)) / (q.z - p.z) + p.x) inside = !inside;
  }
  return inside;
};

export const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** A block of the grid by its place. */
export const blockKey = (bx: number, bz: number): string => `${bx}:${bz}`;

export class NeonTops {
  private readonly kept = new Map<string, Float32Array>();

  constructor(
    /** The buildings whose outlines meet a box. */
    private readonly solids: (minX: number, minZ: number, maxX: number, maxZ: number) => readonly NeonSolid[],
    /** Metres to a side of a block, and how many blocks are kept before all are let go. */
    private readonly block: number,
    private readonly most: number,
  ) {}

  /** The top of the building over a place, `NO_SOLID` over none. */
  at(x: number, z: number): number {
    const [cx, cz] = [Math.floor(x), Math.floor(z)];
    return this.over(Math.floor(cx / this.block), Math.floor(cz / this.block))[mod(cz, this.block) * this.block + mod(cx, this.block)]!;
  }

  /** A building of the block came or went. */
  forget(bx: number, bz: number): void {
    this.kept.delete(blockKey(bx, bz));
  }

  /** The tops over a block; `NO_SOLID` in a metre a wall runs through too, or a wall would stand in the way of the light along it. */
  private over(bx: number, bz: number): Float32Array {
    const { block } = this;
    const key = blockKey(bx, bz);
    const kept = this.kept.get(key);
    if (kept) return kept;
    const tops = new Float32Array(block * block).fill(NO_SOLID);
    const [x0, z0] = [bx * block, bz * block];
    for (const { ring, top } of this.solids(x0, z0, x0 + block, z0 + block)) {
      for (let k = 0; k < block; k++) for (let i = 0; i < block; i++) {
        const [x, z] = [x0 + i + 0.5, z0 + k + 0.5];
        if (CORNERS.every(([dx, dz]) => within(ring, x + dx, z + dz))) tops[k * block + i] = Math.max(tops[k * block + i]!, top);
      }
    }
    if (this.kept.size > this.most) this.kept.clear();
    this.kept.set(key, tops);
    return tops;
  }
}
