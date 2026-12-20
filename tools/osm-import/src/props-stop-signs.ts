/**
 * The stop signs (`bus-stop`) of the stops the plan of furniture has none for (BDOT10k stage 2, decyzja 17.12):
 * OSM's posts drawn as nodes and the BDOT10k stops the chunks took (`withBdotStops`). The plan's 19 signs stand
 * on their OSM nodes; a stop with none within `SIGN_REACH` gets one on the pavement by the kerb, `KERB_GAP` off
 * the carriageway, out of the zebras' mouths (`crossingBands`) and clear of the buildings, the nearest such spot
 * to its post within `SPOT_REACH`. A platform drawn as a way (the bus station's sawtooth w458862470) is a
 * station's, its bays under its roof: no ZTM post.
 */
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { type CrossingBand, crossingBands, inCrossingBand } from "../../../packages/sim/src/content/lublin/crossing-bands.ts";
import type { BdotBusStop } from "../../gugik/src/extracts.ts";
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import { type Pt, pointInRing, ringBounds } from "./geometry.ts";
import type { OsmData } from "./osm.ts";
import type { PlanItem, PropsPlan } from "./props-gen.ts";
import { Site } from "./props-site.ts";
import { geoToWorld } from "./project.ts";

/** How near its post a stop's sign stands (m): Plac Wolności 01 and 02 stand 17 m apart, Brama Krakowska 04 and the tourist stop 15 m. */
export const SIGN_REACH = 7;
/**
 * How far from its post a new sign is looked for (m): the kerb of a stop drawn at the back of a wide pavement.
 * Prusa 02 (n1088932038, 265.6, 767.4) stands 6.2 m from its nearest spot since G-1546's carriageway moved
 * its kerb 0.4 m off (5.8 m before): within 6 m it lost its sign.
 */
export const SPOT_REACH = 6.5;
/** How far the sign stands from the carriageway (m): a post 0.5 m to 0.8 m in from the kerb. */
export const KERB_GAP = { min: 0.5, max: 0.8 } as const;
/** How far a sign keeps from a building's wall (m). */
const WALL_GAP = 0.5;
/** The plan's group of the signs this rule adds. */
export const STOP_SIGNS = "stops.bus-stop";
/** The plan's group of their bins, the plan's last (`bins` in `props-streets.ts`): one beside each sign with no bin within 30 m. */
export const STOP_BINS = "stops.waste-bin";

/** A stop of the map: OSM's post (`n…`) or a BDOT10k stop the chunks took (`bdot:…`). */
export interface MapStop {
  readonly id: string;
  readonly name: string | null;
  readonly at: Pt;
}

const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const key = (p: Pt) => `${r1(p.x)},${r1(p.z)}`;

/** The chunks' own stop posts (those in their rects), by their 0.1 m point. */
const chunkPosts = (chunks: readonly LublinChunkData[]): Set<string> => {
  const out = new Set<string>();
  for (const c of chunks) {
    const b = c.busStops ?? [];
    for (let k = 0; k + 1 < b.length; k += 2) {
      const p = { x: b[k]!, z: b[k + 1]! };
      if (p.x >= c.bounds.minX && p.x < c.bounds.maxX && p.z >= c.bounds.minZ && p.z < c.bounds.maxZ) out.add(key(p));
    }
  }
  return out;
};

/** The map's stops: OSM's posts drawn as nodes within the chunks, then the BDOT10k stops the chunks took, by id. */
export const mapStops = (osm: OsmData, bdot: readonly BdotBusStop[], chunks: readonly LublinChunkData[]): MapStop[] => {
  const inMap = (p: Pt) => chunks.some((c) => p.x >= c.bounds.minX && p.x < c.bounds.maxX && p.z >= c.bounds.minZ && p.z < c.bounds.maxZ);
  const posts = chunkPosts(chunks);
  const nodes = [...osm.nodes.values()]
    .filter((n) => n.tags !== undefined && (n.tags.highway === "bus_stop" || n.tags.public_transport === "platform" || n.tags.highway === "platform"))
    .sort((a, b) => a.id - b.id)
    .map((n) => ({ id: `n${n.id}`, name: n.tags!.name ?? null, at: geoToWorld(n.lat, n.lon) }))
    .filter((s) => inMap(s.at));
  const taken = [...bdot].sort((a, b) => a.id.localeCompare(b.id)).flatMap((s) => (posts.has(key(s.at)) && inMap(s.at) ? [{ id: `bdot:${s.id}`, name: s.name, at: s.at }] : []));
  return [...nodes, ...taken];
};

const AROUND = Array.from({ length: 32 }, (_, i) => ({ x: Math.sin((i * Math.PI) / 16), z: Math.cos((i * Math.PI) / 16) }));

/** How far p lies from the carriageway (m, 5 cm steps up to `KERB_GAP.max`), or null when farther. */
const toRoad = (site: Site, p: Pt): number | null => {
  for (let r = 0.05; r <= KERB_GAP.max + 1e-9; r += 0.05) if (AROUND.some((d) => site.surfaceAt({ x: p.x + d.x * r, z: p.z + d.z * r }) === "road")) return r;
  return null;
};

/** Whether a sign may stand at p: on the pavement, by the kerb, out of a zebra's mouth and clear of the walls. */
export const signSpot = (site: Site, bands: readonly CrossingBand[], p: Pt): boolean => {
  if (site.surfaceAt(p) !== "walk" || bands.some((b) => inCrossingBand(b, p))) return false;
  if (AROUND.some((d) => site.surfaceAt({ x: p.x + d.x * WALL_GAP, z: p.z + d.z * WALL_GAP }) === "building")) return false;
  const d = toRoad(site, p);
  return d !== null && d >= KERB_GAP.min;
};

/** The outlines of the chunks' roads and zebras within `reach` of `at`: every ring a sample of `toRoad` may find "road" in. */
const roadRings = (site: Site, at: Pt, reach: number): Pt[][] =>
  site.chunks.flatMap((c) =>
    c.ground.flatMap((g) => {
      if (g.surface !== "road" && g.surface !== "crossing") return [];
      const ring = Array.from({ length: g.outline.length >> 1 }, (_, k) => ({ x: g.outline[2 * k]!, z: g.outline[2 * k + 1]! }));
      const b = ringBounds(ring);
      return ring.length >= 3 && b.minX - reach <= at.x && at.x <= b.maxX + reach && b.minZ - reach <= at.z && at.z <= b.maxZ + reach ? [ring] : [];
    }),
  );

/** Whether p lies in one of the rings or within `reach` of its edge: a sample `reach` off p can be in none otherwise. */
const ringWithin = (rings: readonly Pt[][], p: Pt, reach: number): boolean =>
  rings.some((r) => pointInRing(p, r) || r.some((a, k) => segmentDistance(p.x, p.z, a.x, a.z, r[(k + 1) % r.length]!.x, r[(k + 1) % r.length]!.z) <= reach));

/** The spot nearest `at` a sign may stand (`signSpot`), on a 0.1 m grid within `SPOT_REACH`, or null. */
export const kerbSpot = (site: Site, bands: readonly CrossingBand[], at: Pt): Pt | null => {
  // A spot with no road within the kerb's reach fails `signSpot` on its 500 samples of `toRoad`, most of the cells round a post set back
  // from the kerb: asking the road's outlines first skips them (a centimetre to spare), 6.5 s to 0.2 s a post under coverage.
  const reach = KERB_GAP.max + 0.01;
  const roads = roadRings(site, at, SPOT_REACH + reach);
  const c = { x: r1(at.x), z: r1(at.z) };
  const steps = Math.round(SPOT_REACH * 10);
  const cells: { p: Pt; d: number }[] = [];
  for (let i = -steps; i <= steps; i++)
    for (let j = -steps; j <= steps; j++) {
      const p = { x: r1(c.x + i / 10), z: r1(c.z + j / 10) };
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d <= SPOT_REACH) cells.push({ p, d });
    }
  cells.sort((a, b) => a.d - b.d || a.p.x - b.p.x || a.p.z - b.p.z);
  return cells.find((q) => site.chunkAt(q.p) !== null && ringWithin(roads, q.p, reach) && signSpot(site, bands, q.p))?.p ?? null;
};

export interface StopSigns {
  readonly plan: PropsPlan;
  /** The signs added, by stop, and the stops with no spot for one. */
  readonly added: readonly { readonly stop: MapStop; readonly at: Pt }[];
  readonly unplaced: readonly MapStop[];
}

/** The plan with a sign by the kerb for each stop it has none within `SIGN_REACH` of (`kerbSpot`). */
export const withStopSigns = (plan: PropsPlan, chunks: readonly LublinChunkData[], stops: readonly MapStop[]): StopSigns => {
  const site = new Site(chunks);
  const bands = crossingBands(chunks);
  const signs = plan.items.filter((i) => i.kind === "bus-stop").flatMap((i) => [...(i.position ? [i.position] : []), ...(i.points ?? []).map(([x, z]) => ({ x, z }))]);
  const added: { stop: MapStop; at: Pt }[] = [];
  const unplaced: MapStop[] = [];
  for (const stop of stops) {
    if (signs.some((s) => Math.hypot(s.x - stop.at.x, s.z - stop.at.z) < SIGN_REACH)) continue;
    const at = kerbSpot(site, bands, stop.at);
    if (at) added.push({ stop, at });
    else unplaced.push(stop);
  }
  const items: PlanItem[] = added.map(({ stop, at }) => ({
    id: `${STOP_SIGNS}.${stop.id}`,
    kind: "bus-stop",
    area: { chunk: site.chunkAt(at)!.id },
    position: at,
    count: 1,
    ...(stop.id.startsWith("n") ? { osm: stop.id } : {}),
    note: `Słupek przystanku ${stop.name ?? stop.id} przy krawędzi jezdni (BDOT10k etap 2).`,
  }));
  const binGroup: PlanItem[] = items.length > 0 ? [{ id: STOP_BINS, kind: "waste-bin", count: items.length, note: "Kosz przy słupku przystanku (BDOT10k etap 2)." }] : [];
  return { plan: { ...plan, items: [...plan.items, ...items, ...binGroup] }, added, unplaced };
};
