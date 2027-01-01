/**
 * The houses on church land (ADR-0143 P3i, the curator's check of PR #2246): a parish house, a monastery's outbuilding.
 * Their own tags name no church (`isProtected` has those), only the land they stand on does. No graffiti goes on them.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { DISTRICTS } from "./config.ts";
import { extractFeatures } from "./features.ts";
import { type Pt, pointInRing, rectsOverlap, ringBounds } from "./geometry.ts";
import { type OsmData, type Tags, mergeOsm, parseExtract } from "./osm.ts";
import { REPO } from "./paths.ts";

/** From how much of its outline on church land (0 to 1) on a house is the church's. */
export const CHURCH_SHARE = 0.4;

/** The land of parishes and monasteries of the map (`landuse=religious`, `amenity=monastery`), in the world. */
export const churchLand = (osm: OsmData): Pt[][] => {
  const isChurch = (t: Tags): boolean => t.landuse === "religious" || t.amenity === "monastery";
  return extractFeatures(osm).areas.filter((a) => isChurch(a.tags)).map((a) => [...a.ring]);
};
export const loadChurchLand = (root = REPO): Pt[][] => churchLand(mergeOsm(DISTRICTS.map((d) => parseExtract(readFileSync(join(root, "data/osm", `${d.slug}.json`), "utf8")))));

/** How much of `ring` (0 to 1) lies on `land`, by a net of `NET` by `NET` points over it. */
const NET = 40;
export const shareOn = (ring: readonly Pt[], land: readonly (readonly Pt[])[]): number => {
  const box = ringBounds(ring);
  const near = land.filter((l) => rectsOverlap(ringBounds(l), box));
  if (near.length === 0) return 0;
  let [all, on] = [0, 0];
  for (let i = 0; i < NET; i++) for (let j = 0; j < NET; j++) {
    const p = { x: box.minX + ((i + 0.5) / NET) * (box.maxX - box.minX), z: box.minZ + ((j + 0.5) / NET) * (box.maxZ - box.minZ) };
    if (!pointInRing(p, ring)) continue;
    all++;
    if (near.some((l) => pointInRing(p, l))) on++;
  }
  return all === 0 ? 0 : on / all;
};

/** The map's ids of the chunks' buildings with over `CHURCH_SHARE` of their outline on `land`. */
export const churchHouses = (chunks: readonly Pick<LublinChunkData, "buildings">[], land: readonly (readonly Pt[])[]): Set<string> =>
  new Set(chunks.flatMap((c) => c.buildings).filter((b) => {
    const ring = Array.from({ length: b.outline.length / 2 }, (_, i) => ({ x: b.x + b.outline[i * 2]!, z: b.z + b.outline[i * 2 + 1]! }));
    return shareOn(ring, land) > CHURCH_SHARE;
  }).map((b) => b.id));
