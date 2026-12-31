import { segmentParam } from "@seki/core";
import type { LublinChunkData } from "@seki/sim/lublin";
import { type P2, orientedBox } from "../../src/renderer/mapcity/polygon";

/**
 * The renderer's readers of the map data over the whole city, as they were before ADR-0115 B3c3 (one list of every
 * chunk's streets and runs of steps): the reference the readers per chunk are held equal to.
 */

/** The OSM kind of the street of Podzamcze and Nabrzeże nearest (x, z) within 25 m, of every chunk's streets (`utility-poles.ts`). */
export const streetKindAtWhole = (chunks: readonly LublinChunkData[], x: number, z: number): string | null => {
  let best = 25;
  let kind: string | null = null;
  for (const c of chunks) {
    if (c.district !== "targ" && c.district !== "doki") continue;
    for (const s of c.streets)
      for (let i = 0; i + 3 < s.line.length; i += 2) {
        const [ax, az, bx, bz] = [s.line[i]!, s.line[i + 1]!, s.line[i + 2]!, s.line[i + 3]!];
        const t = segmentParam(x, z, ax, az, bx, bz);
        const d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
        if (d < best) [best, kind] = [d, s.kind];
      }
  }
  return kind;
};

/** The steps the map counts on a band, of every chunk's runs each once (`steps-osm.ts`). */
export const osmStepCountWhole = (chunks: readonly LublinChunkData[], ring: readonly P2[]): number | undefined => {
  if (ring.length < 3) return undefined;
  const byId = new Map<string, { a: P2; b: P2; steps?: number }>();
  for (const c of chunks) for (const s of c.stepRuns ?? []) byId.set(s.id, { a: { x: s.run[0]!, z: s.run[1]! }, b: { x: s.run[2]!, z: s.run[3]! }, ...(s.steps !== undefined ? { steps: s.steps } : {}) });
  const box = orientedBox(ring);
  let best: { steps?: number; off: number; len: number } | null = null;
  for (const run of byId.values()) {
    const len = Math.hypot(run.b.x - run.a.x, run.b.z - run.a.z);
    if (len < 1e-6) continue;
    const [ux, uz] = [(run.b.x - run.a.x) / len, (run.b.z - run.a.z) / len];
    if (Math.abs(ux * box.ux + uz * box.uz) < 0.95) continue;
    const s = (box.cx - run.a.x) * ux + (box.cz - run.a.z) * uz;
    const off = Math.abs((box.cz - run.a.z) * ux - (box.cx - run.a.x) * uz);
    if (s < -0.5 || s > len + 0.5 || off > 8 || (best && off >= best.off)) continue;
    best = { ...(run.steps !== undefined ? { steps: run.steps } : {}), off, len };
  }
  if (best?.steps === undefined) return undefined;
  return Math.max(1, Math.round((best.steps * Math.min(best.len, box.halfLong * 2)) / best.len));
};
