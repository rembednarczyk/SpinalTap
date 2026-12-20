import { type BuildingVertical, segmentDistance } from "@seki/core";
import type { LublinBuildingData, LublinChunkData } from "./types";

/**
 * "Vertical Lublin 2077" (ADR-0051): a fictional layer over the real outlines that turns the
 * low, wide streets of the city (3 to 4 storeys, about 13 m, over streets 20 to 30 m wide) into
 * canyons, without moving a street. Each building gets a superstructure of whole 3 m storeys
 * and a density of the layer over the street, both from its `look` seed and its district:
 * - Krakowskie Przedmieście and Podzamcze rise most (2 to 8 and 3 to 8 storeys) and hang the
 *   most cables, ads and neon over their streets;
 * - the Old Town stays recognisable: nothing round the Rynek, a storey of rooftop gear on a
 *   few houses further out, little over the lanes;
 * - landmarks (gates, the Trybunał, towers, churches, the castle, palaces, public buildings)
 *   carry nothing, and the superstructure of a building next to one stands back from it (G-050).
 */

/** Height of one storey of the superstructure, metres. */
export const RISE_STOREY = 3;

type District = LublinChunkData["district"];

interface DistrictRule {
  /** Share of ordinary buildings that rise at all. */
  readonly share: number;
  readonly min: number;
  readonly max: number;
  readonly clutter: number;
  /** The venues' fronts from the Asian Shop Pack (ADR-0096 rule 6). */
  readonly shopfronts?: true;
}

const RULES: Readonly<Record<District, DistrictRule>> = {
  "shinsekai-7": { share: 0.85, min: 2, max: 8, clutter: 0.8 },
  targ: { share: 0.9, min: 3, max: 8, clutter: 0.9, shopfronts: true },
  kanal: { share: 0.3, min: 1, max: 1, clutter: 0.25 },
  doki: { share: 0.6, min: 1, max: 4, clutter: 0.5, shopfronts: true },
  // Raw (ADR-0114 E5): tenements on the hill, Podzamcze's next door without its market.
  czechowka: { share: 0.6, min: 1, max: 4, clutter: 0.6 },
  // Raw (ADR-0114, after E5): below the Old Town's walls, Stare Miasto's next door, until its full card.
  podwale: { share: 0.4, min: 1, max: 3, clutter: 0.4 },
  // Raw (ADR-0114, after Podwale): tenements and the hospital behind Krakowskie, its quieter next door, until its full card.
  niecala: { share: 0.6, min: 1, max: 4, clutter: 0.6 },
  // Raw (ADR-0114, after Podwale): courts, offices and tenements west of Krakowskie, until its full card.
  chopina: { share: 0.5, min: 1, max: 4, clutter: 0.5 },
  // Raw (ADR-0114, after Chopina): palaces, the Ursulines and tenements south of Krakowskie, until its full card.
  narutowicza: { share: 0.5, min: 1, max: 4, clutter: 0.5 },
};

/** The Rynek: the Trybunał's centre and the radius in which the Old Town keeps its skyline. */
const RYNEK = { x: 582.4, z: -61.2, radius: 80, clutter: 0.1 } as const;

const LANDMARK = /brama|trybuna|wieża|baszta|donżon|zamek|archikatedr|katedr|kościół|kosciol|cerkiew|kaplica|klasztor|bazylika|synagog|teatr|pałac|ratusz|urząd|muzeum/i;

/** A landmark keeps its real silhouette: no superstructure, nothing hung on it. */
export const isLandmark = (b: Pick<LublinBuildingData, "use" | "name">): boolean => b.use === "church" || b.use === "civic" || b.use === "historic" || (b.name !== undefined && LANDMARK.test(b.name));

/** A hash of the look seed and a salt in [0, 1) (FNV-like mixing; no randomness). */
const unit = (look: number, salt: number): number => {
  let h = (look ^ Math.imul(salt, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Area and the short side of a flat outline's bounding box, metres. */
const footprint = (outline: readonly number[]): { area: number; short: number } => {
  let s = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const n = Math.floor(outline.length / 2);
  for (let i = 0; i < n; i++) {
    const x0 = outline[i * 2] ?? 0;
    const z0 = outline[i * 2 + 1] ?? 0;
    const k = ((i + 1) % n) * 2;
    s += x0 * (outline[k + 1] ?? 0) - (outline[k] ?? 0) * z0;
    minX = Math.min(minX, x0);
    maxX = Math.max(maxX, x0);
    minZ = Math.min(minZ, z0);
    maxZ = Math.max(maxZ, z0);
  }
  return { area: Math.abs(s) / 2, short: Math.min(maxX - minX, maxZ - minZ) };
};

/**
 * How far (metres) the tiers of a superstructure keep off the outline of a landmark they rise
 * over (`BuildingVertical.landmarks`, G-050): a street's width, so the gate or church next door
 * keeps its silhouette against the sky while the house still rises.
 */
export const LANDMARK_CLEAR = 5;

export type Ring = { readonly pts: readonly (readonly [number, number])[]; readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };

const ringOf = (b: LublinBuildingData): Ring => {
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push([(b.outline[i] ?? 0) + b.x, (b.outline[i + 1] ?? 0) + b.z]);
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return { pts, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
};

/** Shortest distance from the corners of `a` to the edges of `b`. */
const cornersTo = (a: Ring, b: Ring): number => {
  let d = Infinity;
  for (const [x, z] of a.pts) {
    for (let i = 0; i < b.pts.length; i++) {
      const [x0, z0] = b.pts[i]!;
      const [x1, z1] = b.pts[(i + 1) % b.pts.length]!;
      d = Math.min(d, segmentDistance(x, z, x0, z0, x1, z1));
    }
  }
  return d;
};

/** Outlines under `LANDMARK_CLEAR` apart: a tier inside one could come too close to the other. */
const within = (a: Ring, b: Ring): boolean =>
  a.minX - LANDMARK_CLEAR < b.maxX && b.minX - LANDMARK_CLEAR < a.maxX && a.minZ - LANDMARK_CLEAR < b.maxZ && b.minZ - LANDMARK_CLEAR < a.maxZ && Math.min(cornersTo(a, b), cornersTo(b, a)) < LANDMARK_CLEAR;

/** A landmark near a building: its world outline (flat x, z pairs) and top (world y: walls and roof). */
export interface NearLandmark {
  readonly outline: readonly number[];
  readonly top: number;
}

/**
 * The landmarks under `LANDMARK_CLEAR` from each building's outline, by building id. The district
 * alone would stack a house on its edge over the gate or church it adjoins (G-050), whatever
 * district the landmark is in; the renderer keeps the tiers off them instead.
 */
export const nearLandmarks = (buildings: readonly LublinBuildingData[]): ReadonlyMap<string, readonly NearLandmark[]> => {
  const landmarks = buildings.filter(isLandmark).map(landmarkRing);
  const out = new Map<string, readonly NearLandmark[]>();
  for (const b of buildings) {
    const near = landmarksWithin(b, landmarks);
    if (near) out.set(b.id, near);
  }
  return out;
};

/** A landmark as a building near it meets it: its outline's ring, and what the building is told of it. */
export interface LandmarkRing {
  readonly ring: Ring;
  readonly near: NearLandmark;
}

/** A landmark of the map (`isLandmark`) as the buildings near it meet it. */
export const landmarkRing = (b: LublinBuildingData): LandmarkRing => {
  const ring = ringOf(b);
  return { ring, near: { outline: ring.pts.flat(), top: b.y + b.height + (b.roof ?? 0) } };
};

/**
 * The landmarks of `landmarks` under `LANDMARK_CLEAR` from a building's outline, in their order;
 * undefined for a landmark itself or a building with none near it.
 */
export const landmarksWithin = (b: LublinBuildingData, landmarks: readonly LandmarkRing[]): readonly NearLandmark[] | undefined => {
  if (isLandmark(b)) return undefined;
  const ring = ringOf(b);
  const near = landmarks.filter((l) => within(ring, l.ring)).map((l) => l.near);
  return near.length > 0 ? near : undefined;
};

/** Storeys of superstructure of a building (0 for none). */
const storeys = (b: LublinBuildingData, district: District): number => {
  if (isLandmark(b) || b.use === "garage") return 0;
  if (district === "kanal" && Math.hypot(b.x - RYNEK.x, b.z - RYNEK.z) < RYNEK.radius) return 0;
  // A listed house keeps its roofline outside the Old Town (G-066: the Budzyń inn, the Capuchins' friary); in Stare
  // Miasto it takes the district's own low rule.
  if (b.heritage && district !== "kanal") return 0;
  const rule = RULES[district];
  const { area, short } = footprint(b.outline);
  if (area < 60 || short < 4 || unit(b.look, 1) >= rule.share) return 0;
  // Skewed to the low end: most add a few storeys, a few tower over the street.
  const n = rule.min + Math.floor(unit(b.look, 2) ** 1.6 * (rule.max - rule.min + 1));
  const cap = b.use === "industrial" || b.use === "other" ? 2 : short < 7 || area < 120 ? 3 : rule.max;
  return Math.min(n, cap, rule.max);
};

/**
 * The vertical layer of a building of the map in its district, or undefined for none; with the
 * landmarks near it (from `nearLandmarks`) its superstructure would rise over.
 */
export const verticalOf = (b: LublinBuildingData, district: District, near: readonly NearLandmark[] = []): BuildingVertical | undefined => {
  if (isLandmark(b)) return undefined;
  const rise = storeys(b, district) * RISE_STOREY;
  const nearRynek = district === "kanal" && Math.hypot(b.x - RYNEK.x, b.z - RYNEK.z) < RYNEK.radius;
  const base = nearRynek ? RYNEK.clutter : RULES[district].clutter;
  // Each building hangs a little more or less than its district.
  const clutter = Math.round(Math.min(1, Math.max(0, base * (0.7 + 0.6 * unit(b.look, 3)))) * 100) / 100;
  if (rise === 0 && clutter === 0) return undefined;
  const shops = RULES[district].shopfronts ? { shopfronts: true as const } : {};
  const under = near.filter((l) => l.top < b.y + b.height + rise);
  if (rise === 0 || under.length === 0) return { rise, clutter, ...shops };
  const landmarks = under.map((l) => ({ outline: Array.from({ length: l.outline.length / 2 }, (_, i) => ({ x: (l.outline[i * 2] ?? 0) - b.x, z: (l.outline[i * 2 + 1] ?? 0) - b.z })), top: l.top - b.y }));
  return { rise, clutter, landmarks, ...shops };
};
