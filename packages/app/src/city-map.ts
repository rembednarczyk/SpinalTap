import type { GroundSurface } from "@seki/core";
import { DISTRICTS, type DistrictId, INTERIORS, type InteriorRoom, METRO_PLATFORMS, WORLD_CHUNKS, WORLD_METRO, clearedBuilding, gamePropsOf, ground } from "@seki/sim";
import { LUBLIN_MAP_CHUNKS, type LublinMapChunkData } from "@seki/sim/lublin";
import type { MapAreaKind, MapAreaVm, MapLabelVm, MapPlaceVm, MapPolygon, MapRectVm, MapVm } from "@seki/ui";
import { buildDistrictMap, sidewalkProps } from "./minimap";
import { metroLayerVm } from "./presenters/metro-map";

/**
 * Lublin for the minimap and the map tab (ADR-0045): the surfaces and the buildings of the map
 * data under the game's own blocks, decks and links, with the names of the streets, the
 * districts, the landmarks and the metro stations, the venues and the named interiors (ADR-0100),
 * and the metro line as a layer (ADR-0071).
 */

const AREA: Readonly<Record<GroundSurface, MapAreaKind>> = {
  road: "road",
  sidewalk: "walk",
  square: "walk",
  cobble: "walk",
  footway: "walk",
  steps: "walk",
  crossing: "road",
  grass: "green",
  water: "water",
  basin: "water",
  rail: "rail",
};

/** A street gets a name where it runs straight (or gently curving) for this long, or is this long as a whole, metres. */
const LABEL_RUN = 24;
/** The same name again only this far from the last one, metres. */
const LABEL_GAP = 90;

const round = (v: number) => Math.round(v * 10) / 10;

/** Kept readable: the text never runs upside down (−π/2..π/2]. */
export const readableAngle = (a: number): number => {
  let out = a;
  while (out > Math.PI / 2) out -= Math.PI;
  while (out <= -Math.PI / 2) out += Math.PI;
  return Math.round(out * 1000) / 1000;
};

export const cityAreas = (chunks: readonly LublinMapChunkData[]): MapAreaVm[] => chunks.flatMap((c) => c.ground.map((g) => ({ kind: AREA[g.surface], points: g.outline })));

/** Outlines of the buildings that stand (the set pieces cleared some, ADR-0045), in world metres. */
export const cityBuildings = (chunks: readonly LublinMapChunkData[]): MapPolygon[] =>
  chunks.flatMap((c) => c.buildings.filter((b) => !clearedBuilding(b)).map((b) => b.outline.map((v, i) => round(v + (i % 2 === 0 ? b.x : b.z)))));

/** How far a run may turn from its first segment and stay one run (rad, about 20°): a gentle arc is one run. */
const RUN_BEND = 0.35;

type Run = { x: number; z: number; angle: number; length: number };

/** The point `at` metres along the line's segments `from`..`to` (indices of points). */
const pointAlong = (line: readonly number[], from: number, to: number, at: number): { x: number; z: number } => {
  let left = at;
  for (let k = from + 1; k <= to; k++) {
    const [ax, az, bx, bz] = [line[2 * k - 2]!, line[2 * k - 1]!, line[2 * k]!, line[2 * k + 1]!];
    const l = Math.hypot(bx - ax, bz - az);
    if (left <= l || k === to) {
      const t = l > 0 ? Math.min(1, left / l) : 0;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t };
    }
    left -= l;
  }
  return { x: line[2 * from]!, z: line[2 * from + 1]! };
};

/** A run of points `from`..`to`: its length along the line, its name at its middle along the chord. */
const runOf = (line: readonly number[], from: number, to: number, length: number): Run => {
  const mid = pointAlong(line, from, to, length / 2);
  return { ...mid, angle: Math.atan2(line[2 * to + 1]! - line[2 * from + 1]!, line[2 * to]! - line[2 * from]!), length };
};

/**
 * Where a street's name goes (G-1011): its longest run of segments turning less than `RUN_BEND`
 * from the run's first, its name at the run's middle along its chord (a straight label along a
 * gentle curve, as maps set them). A street of short segments bending more (a roundabout) gets its
 * name over the middle of its points, level, when it is long enough as a whole.
 */
const longestRun = (s: LublinMapChunkData["streets"][number]): Run | null => {
  const line = s.line;
  const n = line.length / 2;
  if (n < 2) return null;
  const dir = (k: number): number => Math.atan2(line[2 * k + 1]! - line[2 * k - 1]!, line[2 * k]! - line[2 * k - 2]!);
  const seg = (k: number): number => Math.hypot(line[2 * k]! - line[2 * k - 2]!, line[2 * k + 1]! - line[2 * k - 1]!);
  let best: Run | null = null;
  let total = 0;
  for (let start = 1; start < n; start++) {
    const first = dir(start);
    let length = 0;
    let end = start;
    while (end < n && Math.abs(Math.atan2(Math.sin(dir(end) - first), Math.cos(dir(end) - first))) <= RUN_BEND) length += seg(end++);
    if (!best || length > best.length) best = runOf(line, start - 1, end - 1, length);
  }
  for (let k = 1; k < n; k++) total += seg(k);
  if (best && best.length >= LABEL_RUN) return best;
  if (total < LABEL_RUN) return best;
  let [x, z] = [0, 0];
  for (let k = 0; k < n; k++) [x, z] = [x + line[2 * k]! / n, z + line[2 * k + 1]! / n];
  return { x, z, angle: 0, length: total };
};

export const streetLabels = (chunks: readonly LublinMapChunkData[]): MapLabelVm[] => {
  const out: MapLabelVm[] = [];
  for (const c of chunks) {
    for (const s of c.streets) {
      const run = s.name ? longestRun(s) : null;
      if (!run || run.length < LABEL_RUN) continue;
      if (out.some((l) => l.text === s.name && Math.hypot(l.x - run.x, l.z - run.z) < LABEL_GAP)) continue;
      out.push({ kind: "street", text: s.name, x: round(run.x), z: round(run.z), angle: readableAngle(run.angle) });
    }
  }
  return out;
};

/** Landmarks: the historic, civic and church buildings the map names (Zamek, Brama Krakowska, Trybunał). */
const LANDMARK_USES: ReadonlySet<string> = new Set(["historic", "civic", "church"]);
const landmarkLabels = (chunks: readonly LublinMapChunkData[]): MapLabelVm[] =>
  chunks.flatMap((c) => c.buildings.filter((b) => b.name && LANDMARK_USES.has(b.use)).map((b) => ({ kind: "landmark" as const, text: b.name ?? "", x: b.x, z: b.z, angle: 0 })));

/** The listed houses named in OSM (G-1013): a house's use, a register's `heritage`, its own name (Klasztor Kapucynów, Archiwum Państwowe). */
const heritageLabels = (chunks: readonly LublinMapChunkData[]): MapLabelVm[] =>
  chunks.flatMap((c) => c.buildings.filter((b) => b.name && b.heritage).map((b) => ({ kind: "heritage" as const, text: b.name ?? "", x: b.x, z: b.z, angle: 0 })));

/** How near a street's label of the same name makes a square's own label a repeat (m): Plac Łokietka's frontage is a street of that name. */
const SQUARE_GAP = 150;

/**
 * The named squares (G-084): OSM draws a square as an area, so no street's label names it; its name
 * over the point inside it the import gives, as a landmark's, unless a street of its name or of its
 * `alt_name` is labelled by it already (Plac Litewski, the Rynek).
 */
export const squareLabels = (chunks: readonly LublinMapChunkData[], streets: readonly MapLabelVm[]): MapLabelVm[] =>
  chunks.flatMap((c) =>
    (c.squares ?? [])
      .filter((s) => !streets.some((l) => (l.text === s.name || l.text === s.alt) && Math.hypot(l.x - s.x, l.z - s.z) < SQUARE_GAP))
      .map((s) => ({ kind: "landmark" as const, text: s.name, x: s.x, z: s.z, angle: 0 })),
  );

/** The venues of the map's buildings that stand (ADR-0064 stage 4) with their 2077 names, kinds and neon (ADR-0100). */
export const venueLabels = (chunks: readonly LublinMapChunkData[]): MapLabelVm[] =>
  chunks.flatMap((c) =>
    c.buildings
      .filter((b) => !clearedBuilding(b))
      .flatMap((b) => (b.venues ?? []).map((v) => ({ kind: "venue" as const, text: v.name, x: round(b.x + v.x), z: round(b.z + v.z), angle: 0, venue: v.kind, color: v.color }))),
  );

const roomArea = (r: InteriorRoom) => (r.maxX - r.minX) * (r.maxZ - r.minZ);
/** The metro's platforms go by their stations' names already. */
const PLATFORMS: ReadonlySet<string> = new Set(METRO_PLATFORMS.map((e) => `metro-${e.station}`));

/**
 * The game's named interiors (ADR-0061) as venues (ADR-0100): the name's key over the middle of
 * the biggest room; neither a shop inside another (`within`, the gallery's) nor a metro platform.
 */
export const interiorLabels = (): MapLabelVm[] =>
  INTERIORS.filter((i) => !i.within && !PLATFORMS.has(i.id)).flatMap((i) => {
    const r = i.rooms.reduce<InteriorRoom | null>((best, room) => (!best || roomArea(room) > roomArea(best) ? room : best), null);
    return r ? [{ kind: "venue" as const, text: i.name, key: true as const, venue: "interior" as const, x: round((r.minX + r.maxX) / 2), z: round((r.minZ + r.maxZ) / 2), angle: 0 }] : [];
  });

/** Each district's name over the middle of its chunks. */
export const districtPlaces = (chunks: readonly LublinMapChunkData[]): MapPlaceVm[] =>
  (Object.keys(DISTRICTS) as DistrictId[]).flatMap((d) => {
    const own = chunks.filter((c) => c.district === d);
    if (own.length === 0) return [];
    const minX = Math.min(...own.map((c) => c.bounds.minX));
    const maxX = Math.max(...own.map((c) => c.bounds.maxX));
    const minZ = Math.min(...own.map((c) => c.bounds.minZ));
    const maxZ = Math.max(...own.map((c) => c.bounds.maxZ));
    return [{ name: DISTRICTS[d].name, x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 }];
  });

const chunkRect = (c: LublinMapChunkData): MapRectVm => ({ x: (c.bounds.minX + c.bounds.maxX) / 2, z: (c.bounds.minZ + c.bounds.maxZ) / 2, w: c.bounds.maxX - c.bounds.minX, d: c.bounds.maxZ - c.bounds.minZ });

const unionRect = (rects: readonly MapRectVm[]): MapRectVm => {
  const minX = Math.min(...rects.map((r) => r.x - r.w / 2));
  const maxX = Math.max(...rects.map((r) => r.x + r.w / 2));
  const minZ = Math.min(...rects.map((r) => r.z - r.d / 2));
  const maxZ = Math.max(...rects.map((r) => r.z + r.d / 2));
  return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: maxX - minX, d: maxZ - minZ };
};

/**
 * The map of the whole city: Lublin's chunks, the game's content on them, and the names. The game's
 * layer (decks, links, water) comes from the chunks' own props of the game (`gamePropsOf`), not from
 * their `props` (ADR-0115 B2): the map's buildings among those are drawn by their outlines and give
 * the layer nothing, and making their solids for every chunk at the session's start read the whole city.
 * The surfaces, buildings and names come from the map tiles' `map` layer (ADR-0115 B3), which the
 * game holds of every tile, not from the chunks' content, which it holds only round the player; the
 * chunks themselves give the same map (a superset of the layer's fields).
 */
export const buildCityMap = (chunks: readonly LublinMapChunkData[] = LUBLIN_MAP_CHUNKS): MapVm => {
  const game = buildDistrictMap([...WORLD_CHUNKS.flatMap((c) => gamePropsOf(c.id)), ...sidewalkProps()], (x, z) => ground(x, z).y);
  const plates = chunks.map(chunkRect);
  const places = districtPlaces(chunks);
  const streets = streetLabels(chunks);
  const labels: MapLabelVm[] = [
    ...places.map((p) => ({ kind: "district" as const, text: p.name, x: p.x, z: p.z, angle: 0 })),
    ...landmarkLabels(chunks),
    ...heritageLabels(chunks),
    ...WORLD_METRO.map((s) => ({ kind: "station" as const, text: `Ⓜ ${s.name}`, x: s.node.x, z: s.node.z, angle: 0 })),
    ...streets,
    ...squareLabels(chunks, streets),
    ...venueLabels(chunks),
    ...interiorLabels(),
  ];
  return {
    ...game,
    bounds: plates.length > 0 ? unionRect(plates) : game.bounds,
    ground: plates,
    areas: cityAreas(chunks),
    buildings: cityBuildings(chunks),
    labels,
    places,
    metro: metroLayerVm(),
  };
};
