import type { ChunkDef } from "@seki/sim";
import { OLD_MARKET_CHUNK } from "../../../sim/test/fixtures/old-market";

/** How far a seam's chunks reach over it (m): a prop within it of the seam is listed by both, as the map's tables do. */
const SEAM = 5;

type StaticProp = ChunkDef["props"][number];

const shifted = (p: StaticProp, dx: number): StaticProp => ({ ...p, center: { ...p.center, x: p.center.x + dx } });

/**
 * The old market's row (the sim's test floor, buildings of the game's own with signs) cut into `n` × `n` chunks, and
 * copies of it `apart` metres east, cut the same: a table of chunks whose bounds overlap at the seams and whose seams
 * cut through blocks, the props near a seam listed by both chunks (ADR-0115 C2's measure of the parts per chunk).
 */
export const splitMarket = (n = 3, copies = 2, apart = 400): ChunkDef[] => {
  const b = OLD_MARKET_CHUNK.bounds;
  const w = (b.maxX - b.minX) / n;
  const d = (b.maxZ - b.minZ) / n;
  const out: ChunkDef[] = [];
  for (let copy = 0; copy < copies; copy++) {
    const dx = copy * apart;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const bounds = { minX: b.minX + i * w + dx, maxX: b.minX + (i + 1) * w + dx, minZ: b.minZ + j * d, maxZ: b.minZ + (j + 1) * d };
        const props = OLD_MARKET_CHUNK.props
          .map((p) => shifted(p, dx))
          .filter((p) => p.center.x >= bounds.minX - SEAM && p.center.x <= bounds.maxX + SEAM && p.center.z >= bounds.minZ - SEAM && p.center.z <= bounds.maxZ + SEAM);
        out.push({
          id: `market-${copy}-${i}-${j}`,
          district: "targ",
          bounds: { minX: bounds.minX - SEAM, maxX: bounds.maxX + SEAM, minZ: bounds.minZ - SEAM, maxZ: bounds.maxZ + SEAM },
          props,
          actors: [],
        });
      }
    }
  }
  return out;
};

/** A seeded shuffle (the order chunks are asked for in). */
export const shuffled = <T>(items: readonly T[], seed: number): T[] => {
  const out = [...items];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const k = s % (i + 1);
    [out[i], out[k]] = [out[k] as T, out[i] as T];
  }
  return out;
};
