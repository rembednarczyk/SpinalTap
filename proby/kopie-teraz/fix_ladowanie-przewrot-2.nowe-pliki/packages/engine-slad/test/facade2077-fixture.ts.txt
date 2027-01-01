import { WORLD_SCENERY } from "@seki/sim";
import { LUBLIN_CHUNKS, type LublinBuildingData } from "@seki/sim/lublin";
import { type Span, findSpans } from "../src/renderer/mapcity/canyon-plan";
import { type FacadeFrame, facadeFrame } from "../src/renderer/mapcity/facade-frame";
import { designOf, facadeDesigns } from "../src/renderer/mapcity/facade2077/assigned";
import type { FacadeDesign } from "../src/renderer/mapcity/facade2077/family";
import { type Overhead, overheadOf } from "../src/renderer/mapcity/facade2077/taken";
import { landmarkAt } from "../src/renderer/mapcity/landmarks";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { boundsOf, centroid, cleanRing } from "../src/renderer/mapcity/polygon";

/** The fourteen tenements of P3a (ADR-0143) as the game frames them in the clinic's cell, among the buildings round them. */

/** The clinic's cell (x 256..384, z −128..0) and what stands within reach of its walls and cables. */
const inCell = (x: number, z: number): boolean => x >= 256 && x < 384 && z >= -128 && z < 0;
const REACH = 90;

export interface FrontCase {
  readonly d: FacadeDesign;
  readonly f: FacadeFrame;
}

export interface Clinic {
  readonly entries: MapEntries;
  /** Every building of the cell, in the order the cell plans them. */
  readonly frames: readonly FacadeFrame[];
  readonly spans: readonly Span[];
  readonly over: Overhead;
  readonly fronts: readonly FrontCase[];
}

/** The map's entries as the game has them: its ground, and its buildings where `near` is so; and which of these stand where `own` is so. */
const mapOf = (near: (at: { readonly x: number; readonly z: number }) => boolean, own: (c: { readonly x: number; readonly z: number }) => boolean): { readonly entries: MapEntries; readonly ids: readonly number[] } => {
  const entries = new MapEntries();
  const ids: number[] = [];
  let id = 1;
  for (const { view, at } of WORLD_SCENERY) {
    id++;
    if (view.kind === "terrain") {
      const g = view.grid;
      entries.terrains.set(id, { grid: g, open: view.open, bounds: { minX: g.originX, maxX: g.originX + (g.cols - 1) * g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows - 1) * g.cell }, mesh: null } as never);
    }
    if (view.kind !== "building" || !near(at)) continue;
    const ring = cleanRing(view.outline.map((p) => ({ x: p.x + at.x, z: p.z + at.z })));
    if (ring.length < 3) continue;
    entries.addBuilding(id, { ring, view, at, base: at.y, bounds: boundsOf(ring), cell: "2:-1", landmark: landmarkAt(at.x, at.z, view.outline.length) } as never);
    if (own(centroid(ring))) ids.push(id);
  }
  return { entries, ids };
};

/** Every building of the city as the game frames it, among its neighbours and with its doorways and its passages; the landmarks of a recipe of their own left out. */
export const cityFrames = (): readonly FacadeFrame[] => {
  const { entries, ids } = mapOf(() => true, () => true);
  return ids.filter((i) => !entries.buildings.get(i)!.landmark).map((i) => facadeFrame(entries.building(i, entries.buildings.get(i)!), entries.neighbourAt, entries.neighboursNear, entries.mapEdgeAt));
};

let made: Clinic | null = null;

export const clinicCell = (): Clinic => {
  if (made) return made;
  const { entries, ids } = mapOf((at) => Math.abs(at.x - 320) <= 64 + REACH && Math.abs(at.z + 64) <= 64 + REACH, (c) => inCell(c.x, c.z));
  const frames = ids.map((i) => facadeFrame(entries.building(i, entries.buildings.get(i)!), entries.neighbourAt, entries.neighboursNear, entries.mapEdgeAt));
  const spans = frames.flatMap((f) => findSpans(f, entries.acrossAt, entries.drawnGround));
  const fronts = facadeDesigns().map((d) => ({ d, f: frames.find((f) => designOf(f) === d)! }));
  return (made = { entries, frames, spans, over: overheadOf(spans, entries.drawnGround), fronts });
};

export const buildingsOfCity = (): readonly LublinBuildingData[] => LUBLIN_CHUNKS.flatMap((c) => c.buildings);
