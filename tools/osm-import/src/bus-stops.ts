/**
 * The bus stops of OSM with those of BDOT10k (`OT_OIKM_P`, `data/gugik/przystanki.json`, decyzja
 * 17.12, ADR-0077): a BDOT10k stop with no OSM post within `STOP_PAIR`, nor one of its name within
 * `STOP_NAME_PAIR`, is a stop OSM lacks and comes in as a post of its own, unless it stands on a
 * carriageway or in a building. A pair is one stop: OSM's posts keep their places, but a post on a
 * carriageway (a stop's position mapped as its post) takes the BDOT10k stop's place by the kerb.
 */
import { type BdotBusStop, loadBdotBusStops } from "../../gugik/src/extracts.ts";
import { type Area, type Line } from "./features.ts";
import { type Pt, ringBounds } from "./geometry.ts";
import { busStopPosts } from "./kerbside.ts";
import type { OsmData, Tags } from "./osm.ts";
import { geoToWorld } from "./project.ts";
import { RingBins } from "./ring-bins.ts";

/** How near an OSM post a BDOT10k stop is the same stop (m): the scout's pairs lie within 9 m. */
export const STOP_PAIR = 15;
/** How near an OSM post of the same name (m): Brama Krakowska 01 lies 26 m from OSM's. */
export const STOP_NAME_PAIR = 60;

/** An OSM post with its stop's name (`stopName`). */
export interface NamedPost {
  readonly name: string;
  readonly at: Pt;
}

export interface StopGround {
  /** Whether the point lies on a carriageway. */
  readonly onRoad: (p: Pt) => boolean;
  /** Whether the point lies in a building (a stop's own shelter is none). */
  readonly inBuilding: (p: Pt) => boolean;
}

export interface StopMerge {
  /** OSM's posts, those on a carriageway paired moved to their BDOT10k stops, then the stops added. */
  readonly posts: Pt[];
  /** The BDOT10k stops added, by id. */
  readonly added: readonly string[];
  /** The BDOT10k stops paired with an OSM post. */
  readonly paired: readonly string[];
  /** OSM's posts on a carriageway moved to their BDOT10k stop. */
  readonly moved: number;
  /** The BDOT10k stops left out, by id and why. */
  readonly rejected: readonly { readonly id: string; readonly why: "road" | "building" }[];
}

/** A stop's name for comparing: lower case, letters and digits only. */
export const stopName = (name: string): string => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);

/** OSM's bus stop posts (`busStopPosts`) with the BDOT10k stops, in that order; the BDOT10k stops by id. */
export const withBdotStops = (osm: readonly Pt[], named: readonly NamedPost[], bdot: readonly BdotBusStop[], ground: StopGround): StopMerge => {
  const posts = [...osm];
  const [added, paired, rejected]: [string[], string[], { id: string; why: "road" | "building" }[]] = [[], [], []];
  const moved = new Set<number>();
  for (const s of [...bdot].sort((a, b) => a.id.localeCompare(b.id))) {
    const near = osm.flatMap((p, i) => (dist(p, s.at) < STOP_PAIR ? [i] : []));
    const name = s.name === null ? "" : stopName(s.name);
    const twin = name !== "" && named.some((p) => p.name === name && dist(p.at, s.at) < STOP_NAME_PAIR);
    const why = ground.onRoad(s.at) ? "road" : ground.inBuilding(s.at) ? "building" : null;
    if (near.length > 0 || twin) {
      paired.push(s.id);
      for (const i of why === null ? near : []) {
        if (moved.has(i) || !ground.onRoad(osm[i]!)) continue;
        moved.add(i);
        posts[i] = s.at;
      }
    } else if (why === null) {
      added.push(s.id);
      posts.push(s.at);
    } else rejected.push({ id: s.id, why });
  }
  return { posts, added, paired, moved: moved.size, rejected };
};

/** OSM's stop posts drawn as nodes with their names (`withBdotStops`). */
export const namedPosts = (data: OsmData): NamedPost[] =>
  [...data.nodes.values()]
    .filter((n) => n.tags?.name !== undefined && (n.tags.highway === "bus_stop" || n.tags.public_transport === "platform"))
    .sort((a, b) => a.id - b.id)
    .map((n) => ({ name: stopName(n.tags!.name!), at: geoToWorld(n.lat, n.lon) }));

/**
 * The posts the chunks take (`chunkBusStops`): OSM's (`busStopPosts`) with BDOT10k's
 * (`withBdotStops`), on the laid carriageways and the buildings but the stops' own shelters (G-395).
 */
export const stopPosts = (
  osm: { readonly data: OsmData; readonly lines: readonly Line[]; readonly areas: readonly Area[] },
  carriageways: { holds(x: number, z: number): boolean },
  buildings: readonly { readonly ring: readonly Pt[]; readonly tags: Tags }[],
  bdot = loadBdotBusStops(),
): StopMerge => {
  const walls = new RingBins(buildings.filter((b) => !isShelter(b.tags)).map((b) => ({ ring: b.ring, box: ringBounds(b.ring) })));
  return withBdotStops(busStopPosts(osm.data, osm.lines, osm.areas), namedPosts(osm.data), bdot, { onRoad: (p) => carriageways.holds(p.x, p.z), inBuilding: (p) => walls.holds(p.x, p.z) });
};

/** A stop's shelter or roof mapped as a building: a post under it stands in no building. */
const isShelter = (t: Tags): boolean => t.building === "roof" || t.amenity === "shelter" || t.shelter_type === "public_transport" || t.public_transport !== undefined;
