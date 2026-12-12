import { type LublinChunkData, MAP_REACH, TileMemo } from "@seki/sim/lublin";
import { AT_SLACK, chunksNear, chunksNearBox, perMapChunk } from "./map-reach";
import { type P2, orientedBox } from "./polygon";

/** A run of a steps way the map counts the steps of (`step_count`, G-840). */
interface CountedRun {
  readonly id: string;
  readonly a: P2;
  readonly b: P2;
  readonly steps: number;
}

/** How far a band's middle may lie off its run's axis (m): the castle stairs are 10 m wide, cut into strips (T-113). */
const OFF = 8;
/** How far past a run's ends along it a band's middle may lie (m). */
const PAST_END = 0.5;
/** A band's long side turned no further than this from its run (cosine) runs along it. */
const ALONG = 0.95;
/** How far from a run a band's middle that takes it lies at most (m): off its axis, past its ends (exported for the tiles' test, Z12'). */
export const RUN_REACH = Math.hypot(OFF, PAST_END);

/**
 * A chunk's counted runs (ADR-0115 B3c3). The import lists a run, whole, in every chunk it reaches into: each point of
 * a run lies in the bounds of a chunk listing it, and each chunk listing it meets its box (tested).
 */
const chunkRuns = perMapChunk((c: LublinChunkData): readonly CountedRun[] =>
  (c.stepRuns ?? []).map((s) => ({ id: s.id, a: { x: s.run[0]!, z: s.run[1]! }, b: { x: s.run[2]!, z: s.run[3]! }, steps: s.steps })),
);

/** Each run's place, kept with the chunks it was read from: a run of a tile that left is placed afresh once back (ADR-0115 B3c8c). */
const places = new TileMemo<string, number>();
/**
 * A run's place in the whole map's order of runs, each once (its first listing chunk's in the table, then its own
 * there): the order a pass over every chunk kept them in, so two runs as near a band take the one it took.
 */
const placeOf = (run: CountedRun): number => {
  let at = places.get(run.id);
  if (at === undefined) {
    at = Infinity;
    const box = { minX: Math.min(run.a.x, run.b.x), maxX: Math.max(run.a.x, run.b.x), minZ: Math.min(run.a.z, run.b.z), maxZ: Math.max(run.a.z, run.b.z) };
    const near = chunksNearBox(box, AT_SLACK);
    for (const k of near) {
      const i = chunkRuns(k).findIndex((r) => r.id === run.id);
      // Up to 65 536 runs a chunk.
      if (i >= 0) at = Math.min(at, MAP_REACH.order(k) * 65536 + i);
    }
    places.set(run.id, at, near);
  }
  return at;
};

/** How many runs' places are kept (tests: the places of a tile that left go with it). */
export const placesKept = (): number => places.kept();

/** The counted runs a band's middle at (x, z) may take, each once, in the whole map's order: of the chunks near it alone (exported for tests). */
export const runsNear = (x: number, z: number): CountedRun[] => {
  const byId = new Map<string, CountedRun>();
  for (const c of chunksNear(x, z, RUN_REACH + AT_SLACK)) for (const r of chunkRuns(c)) if (!byId.has(r.id)) byId.set(r.id, r);
  return [...byId.values()].sort((p, q) => placeOf(p) - placeOf(q));
};

/**
 * How many steps the map counts on a band of steps (world ring, G-840): its run's share of the
 * way's `step_count`, by the band's length along it (a piece a chunk's edge cut off has its part;
 * the strips a wide flight is cut into along it have all). Undefined where the map counts none.
 */
export const osmStepCount = (ring: readonly P2[]): number | undefined => {
  if (ring.length < 3) return undefined;
  const box = orientedBox(ring);
  let best: { run: CountedRun; off: number; len: number } | null = null;
  for (const run of runsNear(box.cx, box.cz)) {
    const len = Math.hypot(run.b.x - run.a.x, run.b.z - run.a.z);
    if (len < 1e-6) continue;
    const [ux, uz] = [(run.b.x - run.a.x) / len, (run.b.z - run.a.z) / len];
    if (Math.abs(ux * box.ux + uz * box.uz) < ALONG) continue;
    const s = (box.cx - run.a.x) * ux + (box.cz - run.a.z) * uz;
    const off = Math.abs((box.cz - run.a.z) * ux - (box.cx - run.a.x) * uz);
    if (s < -PAST_END || s > len + PAST_END || off > OFF || (best && off >= best.off)) continue;
    best = { run, off, len };
  }
  if (!best) return undefined;
  return Math.max(1, Math.round((best.run.steps * Math.min(best.len, box.halfLong * 2)) / best.len));
};
