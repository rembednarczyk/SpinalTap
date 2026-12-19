/**
 * Corrections of the NMT where its 1 m model is wrong under a mapped surface (ADR-0042: the game
 * keeps the NMT, a departure is written down in `docs/topografia.md`). The importer reads every
 * height through one source (`load.ts`), so a fill here reaches the chunks' grids, the decks,
 * the buildings' plinths and the trees alike, and `pnpm map:przelicz` carries it to the tables.
 */
import { type HeightSource } from "./dtm.ts";

/** An axis-aligned box of the world (m). */
interface Box {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * A trench of the NMT filled up to its banks: inside `box` a point takes at least the level read
 * on the box's west and east sides at its z, interpolated across (the trench runs along z), so the
 * fill meets the terrain on those sides and the ends are where the NMT has no trench left.
 */
export interface NmtFill {
  readonly id: string;
  readonly box: Box;
  readonly reason: string;
  /** Its row in `docs/topografia.md` (T-NNN). */
  readonly ref: string;
}

/**
 * 3 Maja by the zebra w300663418 (T-402, G-1465): the NMT has a trench 2 m wide and up to 5 m deep
 * between the carriageways at z 238-256, and on to z 273 a trough 0.6-1 m deep; the NMPT over both
 * lies 4-4.8 m and 0.6 m above it, at the street's level (nothing stands there): a fault of the NMT.
 * Two boxes along it, the trench and its trough turning east.
 */
export const NMT_FILLS: readonly NmtFill[] = [
  {
    id: "3-maja-row",
    box: { minX: -97.5, maxX: -88.5, minZ: 236, maxZ: 256 },
    reason: "NMT trench up to 5 m deep under the carriageways of 3 Maja; NMPT at the street's level",
    ref: "T-402",
  },
  {
    id: "3-maja-row-pd",
    box: { minX: -94, maxX: -85, minZ: 255, maxZ: 274 },
    reason: "the trench's trough 0.6-1 m deep under 3 Maja; NMPT at the street's level",
    ref: "T-402",
  },
];

/** The height source with the fills laid over it: inside a box, never under the level across its banks. */
export const filledSource =
  (src: HeightSource, fills: readonly NmtFill[] = NMT_FILLS): HeightSource =>
  (p) => {
    const h = src(p);
    let out = h;
    for (const { box: b } of fills) {
      if (p.x < b.minX || p.x > b.maxX || p.z < b.minZ || p.z > b.maxZ) continue;
      const t = (p.x - b.minX) / (b.maxX - b.minX);
      const level = src({ x: b.minX, z: p.z }) * (1 - t) + src({ x: b.maxX, z: p.z }) * t;
      out = Math.max(out, level);
    }
    return out;
  };
