import { METRO_STATION_IDS, type MetroStationId, type Vec3 } from "@seki/core";
import type { GroundCut } from "../world/ground";
import type { Rect } from "./builders";
import { METRO_GROUND_TABLE } from "./metro-ground.generated";
import { type EndDoorway, type Pavilion, type PavilionGround, type PavilionSpot, pavilion, pavilionChunk, pavilionOutline, pavilionRoof } from "./metro-pavilion";
import { type PlatformDef, type PlatformSpan, platform, platformArea } from "./metro-platform";
import { lazy, lazyArray } from "./lazy";

export { HALL_DEPTH, PAVILION, STAIRS } from "./metro-pavilion";

/** District ids as world-map.ts names them (kept local: world-map imports this table). */
type DistrictId = "shinsekai-7" | "kanal" | "targ" | "doki";

/**
 * The metro's stations (ADR-0034, moved into Lublin by ADR-0045, entrances by ADR-0071 stage 2):
 * one per district, each with one or two entrances. An entrance is a pavilion on the street with
 * stairs down to a hall 2.7 m lower (`metro-pavilion.ts`). Under an entrance A a second flight
 * goes on down to the station's platform, with the ticket machine and the car (stage 4,
 * `metro-platform.ts`); an entrance B keeps the machine in its hall. A ride starts at a machine
 * and ends on the platform of the destination's entrance A. Kept apart from the district tables
 * (one entry in world-map.ts hooks them up), like the devices of wave 1.
 */
export interface MetroEntranceDef extends Pavilion {
  readonly label: "A" | "B";
  /** Lublin's name of the place, the same in every language. */
  readonly name: string;
  readonly spot: PavilionSpot;
  /** The map chunk the pavilion stands in: its blocks stream in with it (and its platform's). */
  readonly chunk: string;
  /**
   * The platform down the second flight (ADR-0071 stage 4), or null: the entrances A have one,
   * and their ticket machine (`machine`) stands on it; an entrance B keeps its machine in the hall.
   */
  readonly platform: PlatformDef | null;
  /**
   * The doorway in the hall's end wall: down to the platform (entrances A), or on to a passage of
   * its own (entrance B by Alchemia, down to P-1, ADR-0074 stage 10); null for a closed end wall.
   */
  readonly endDoor: EndDoorway | null;
  /** Where a ticket is bought: in front of the machine, facing it. */
  readonly ticket: Vec3;
  readonly ticketYaw: number;
  /** In the hall at the foot of the stairs, facing them up (`arrival` is the platform's where there is one). */
  readonly hallSpot: Vec3;
  readonly hallYaw: number;
}

export interface MetroStationDef {
  readonly id: MetroStationId;
  readonly name: string;
  readonly district: DistrictId;
  /** The station on the map and the line: between its entrances, over the platform-to-be. */
  readonly node: { readonly x: number; readonly z: number };
  readonly entrances: readonly [MetroEntranceDef, ...MetroEntranceDef[]];
  /** Where a rider gets off (entrance A's platform), and the way they face. */
  readonly arrival: Vec3;
  readonly arrivalYaw: number;
}

/** The ticket can be bought this close to the machine (horizontally). */
export const KIOSK_REACH = 2.2;

/** Headroom of the doorway in entrance B's end wall by Alchemia and of the passage beyond it to P-1 (ADR-0074 stage 10). */
export const ALCHEMIA_DOOR_HEAD = 2.1;

/**
 * The terrain under an entrance that the game reads (ADR-0115 B3c6a): its pavilion's, the street at the corners its
 * nodes in the level graph stand on (`metro-nav.ts`) and, for an entrance with a platform, the lowest terrain over the
 * second flight. Baked for the plan's entrances (`metro-ground.generated.ts`, written by `metro-ground.ts`), so every
 * entrance is built without the tiles under it: the stations, the kiosk, the shafts, the platforms' interiors and the
 * line's navigation read no chunk (World Partition's always-loaded data, as `SITE_HEIGHTS`).
 */
export interface EntranceGround extends PavilionGround {
  /** The street at the level graph's corners round the pavilion, in their order (`roundPoints` in `metro-nav.ts`). */
  readonly round: readonly number[];
  readonly over?: number;
}

const entrance = (label: "A" | "B", name: string, spot: PavilionSpot, ground: EntranceGround, span?: PlatformSpan, door: EndDoorway | null = null): MetroEntranceDef => {
  const chunk = pavilionChunk(spot.x, spot.z);
  if (!span) {
    const p = pavilion(spot, door, ground);
    return { label, name, spot, chunk, ...p, platform: null, endDoor: door, ticket: p.arrival, ticketYaw: p.arrivalYaw, hallSpot: p.arrival, hallYaw: p.arrivalYaw };
  }
  if (ground.over === undefined) throw new Error(`metro entrance ${name} ${label}: its baked ground has no platform's terrain (pnpm map:bake)`);
  const deck = platform(spot, span, { street: ground.street, over: ground.over });
  const p = pavilion(spot, { head: deck.doorwayHead }, ground);
  const { machine, machineSize, machineYaw, arrival, arrivalYaw, ticket, ticketYaw } = deck;
  const hall = { hallSpot: p.arrival, hallYaw: p.arrivalYaw };
  return { label, name, spot, chunk, ...p, props: [...p.props, ...deck.props], machine, machineSize, machineYaw, arrival, arrivalYaw, platform: deck, endDoor: { head: deck.doorwayHead }, ticket, ticketYaw, ...hall };
};

const station = (id: MetroStationId, name: string, district: DistrictId, node: { x: number; z: number }, entrances: readonly [MetroEntranceDef, ...MetroEntranceDef[]]): MetroStationDef => ({
  id,
  name,
  district,
  node,
  entrances,
  arrival: entrances[0].arrival,
  arrivalYaw: entrances[0].arrivalYaw,
});

/** Where a platform runs across its flight (ADR-0071 stage 4): 26 m, the car's 16 and room at both ends. */
const SPAN: PlatformSpan = { w0: -13, w1: 13 };

/**
 * Where the entrances stand (ADR-0071), in the order the stations list them: the spots alone, without the terrain, so
 * the pavilions' outlines are known before their chunks are in (`METRO_FOOTPRINTS`).
 */
const SPOTS = {
  litewski: { x: 74, z: 16.9, along: "x", opens: 1 },
  lokietka: { x: 433, z: -107, along: "z", opens: 1 },
  alchemia: { x: 428, z: 28, along: "x", opens: 1 },
  zamkowy: { x: 721.8, z: 286, along: "z", opens: 1 },
  dworzec: { x: 754, z: 379, along: "z", opens: -1 },
  nabrzeze: { x: 2527, z: 388, along: "x", opens: 1 },
} as const satisfies Readonly<Record<string, PavilionSpot>>;

/** An entrance as its station lists it, before it is built: what makes it, all of it known without the terrain. */
interface EntrancePlan {
  readonly label: "A" | "B";
  readonly name: string;
  readonly spot: PavilionSpot;
  /** Where its platform runs across the flight; none for an entrance B, which keeps its machine in the hall. */
  readonly span?: PlatformSpan;
  readonly door?: EndDoorway;
}

interface StationPlan {
  readonly id: MetroStationId;
  readonly name: string;
  readonly district: DistrictId;
  readonly node: { readonly x: number; readonly z: number };
  readonly entrances: readonly [EntrancePlan, ...EntrancePlan[]];
}

/**
 * The entrances of ADR-0071 variant A with the places of the topography curator's review (5.11),
 * moved where the drawn map asks for it (stage 2): each one's long side, its opening and why.
 */
const PLAN: readonly StationPlan[] = [
  // Plac Litewski: the square's east part, on the lawn south of the UMCS weather station (w633015047): the long side
  // east-west, so the station's garden keeps 1.5 m; the opening east, to the crossing of the square's paths.
  { id: "shinsekai", name: "Plac Litewski", district: "shinsekai-7", node: { x: 74, z: 16.9 }, entrances: [{ label: "A", name: "Plac Litewski", spot: SPOTS.litewski, span: SPAN }] },
  // Brama Krakowska: the node on Lubartowska's axis between its two entrances. A on Plac Łokietka west of the
  // carriageway as drawn (Królewska is 6.5 m wide there, x 440.3–446.8), along it, open north to the deptak;
  // B on the car park before Alchemia, 3 m off the archaeological site (w1559354344), open east to Lubartowska.
  {
    id: "kanal",
    name: "Brama Krakowska",
    district: "kanal",
    node: { x: 442, z: -40 },
    entrances: [
      // Its platform runs east under Królewska, off the houses west of the square (w -14 and on):
      // the track's tunnel reaches about 4.3 m past w0, so w0 -9.5 keeps it off w67498758 (G-373).
      { label: "A", name: "Plac Łokietka", spot: SPOTS.lokietka, span: { w0: -9.5, w1: 16 } },
      { label: "B", name: "Alchemia", spot: SPOTS.alchemia, door: { head: ALCHEMIA_DOOR_HEAD, through: true } },
    ],
  },
  // Plac Zamkowy: the node on Aleja Tysiąclecia. A on the square's car park by the west houses, open north to
  // their pavement; B between the Dworzec Autobusowy and the avenue, open south to the avenue's path.
  {
    id: "targ",
    name: "Plac Zamkowy",
    district: "targ",
    node: { x: 740, z: 335 },
    entrances: [
      { label: "A", name: "Plac Zamkowy", spot: SPOTS.zamkowy, span: SPAN },
      { label: "B", name: "Dworzec Autobusowy", spot: SPOTS.dworzec },
    ],
  },
  // Nabrzeże Bystrzycy: outside the Tessen yard, its back to the yard's south wall (the old kiosk stood in the
  // 2.8 m between that wall and the warehouse), open east to the yard's gate. The wall stands 0.2 m off its north
  // side (z 390.0): the eaves stop short of it there (T-160).
  { id: "doki", name: "Nabrzeże Bystrzycy", district: "doki", node: { x: 2527, z: 388 }, entrances: [{ label: "A", name: "Nabrzeże", spot: SPOTS.nabrzeze, span: SPAN }] },
];

/** An entrance with its station, as `METRO_ENTRANCES` lists it. */
export type MetroEntrance = MetroEntranceDef & { readonly station: MetroStationId };
/** An entrance with its platform (ADR-0071 stage 4), as `METRO_PLATFORMS` lists it. */
export type MetroPlatformEntrance = MetroEntrance & { readonly platform: PlatformDef };

/**
 * Each entrance as the stations list it, known without the terrain (ADR-0115 B3c3b): its station, label, name, spot,
 * pavilion's outline and roof (`pavilionOutline`, `pavilionRoof`, as `pavilion` draws them) and its platform's floor. A reader of one
 * entrance's place (a scene's lamp at its opening, a pavilion's light near the eye) reads no other entrance's terrain.
 */
export interface MetroEntranceSite {
  readonly station: MetroStationId;
  readonly label: "A" | "B";
  readonly name: string;
  readonly spot: PavilionSpot;
  readonly outline: Rect;
  readonly roof: Rect;
  /** The platform's floor on the map (`platformArea`), or null for an entrance without one. */
  readonly platform: Rect | null;
}
export const METRO_ENTRANCE_SITES: readonly MetroEntranceSite[] = PLAN.flatMap((s) =>
  s.entrances.map((e) => ({ station: s.id, label: e.label, name: e.name, spot: e.spot, outline: pavilionOutline(e.spot), roof: pavilionRoof(e.spot), platform: e.span ? platformArea(e.spot, e.span) : null })),
);

/**
 * Each entrance built on its first use, alone (Lazy Load, ADR-0115 B3c3b; built with all the stations at once since
 * B3b3b2b): a pavilion stands on the terrain and its platform under it, so building one reads the terrain under that
 * one only. The stations, the entrances and the platforms below are made of these very objects.
 */
const PLANNED: readonly EntrancePlan[] = PLAN.flatMap((s) => s.entrances);

/** The baked key of an entrance: its station and label. */
export const metroGroundKey = (e: { readonly station: string; readonly label: string }): string => `${e.station} ${e.label}`;

/** The baked terrain under an entrance (`metro-ground.generated.ts`, ADR-0115 B3c6a). */
export const metroGround = (e: { readonly station: string; readonly label: string }): EntranceGround => {
  const g = METRO_GROUND_TABLE[metroGroundKey(e)];
  if (!g) throw new Error(`metro entrance ${metroGroundKey(e)} has no baked ground: pnpm map:bake writes metro-ground.generated.ts`);
  return g;
};

const BUILT: readonly (() => MetroEntranceDef)[] = PLANNED.map((e, i) => lazy(() => entrance(e.label, e.name, e.spot, metroGround(METRO_ENTRANCE_SITES[i]!), e.span, e.door ?? null)));
const WITH_STATION: readonly (() => MetroEntrance)[] = METRO_ENTRANCE_SITES.map((site, i) => lazy((): MetroEntrance => ({ ...BUILT[i]!(), station: site.station })));
/** The indices of the entrances with a platform, in the stations' order. */
const PLATFORM_AT: readonly number[] = METRO_ENTRANCE_SITES.flatMap((e, i) => (e.platform ? [i] : []));
const PLATFORM_BUILT: readonly (() => MetroPlatformEntrance)[] = PLATFORM_AT.map((i) =>
  lazy((): MetroPlatformEntrance => {
    const e = WITH_STATION[i]!();
    if (!e.platform) throw new Error(`metro entrance ${e.station} ${e.label} has no platform`);
    return { ...e, platform: e.platform };
  }),
);

/** The entrance `label` of `station`, built alone on the first call (ADR-0115 B3c3b). */
export const metroEntrance = (station: MetroStationId, label: "A" | "B"): MetroEntrance => {
  const i = METRO_ENTRANCE_SITES.findIndex((e) => e.station === station && e.label === label);
  if (i < 0) throw new Error(`no metro entrance ${station} ${label}`);
  return WITH_STATION[i]!();
};

/** The entrance of `METRO_ENTRANCE_SITES[i]`, built alone on the first call (ADR-0115 B3c3b). */
export const metroEntranceAt = (i: number): MetroEntrance => {
  const e = WITH_STATION[i];
  if (!e) throw new Error(`no metro entrance ${i}`);
  return e();
};

/** The number of platforms, known without building them: `METRO_PLATFORMS`' length. */
export const METRO_PLATFORM_COUNT = PLATFORM_AT.length;

/** The `k`-th entrance with a platform in `METRO_PLATFORMS`' order, built alone on the first call (ADR-0115 B3c3b). */
export const metroPlatformAt = (k: number): MetroPlatformEntrance => {
  const p = PLATFORM_BUILT[k];
  if (!p) throw new Error(`no metro platform ${k}`);
  return p();
};

/** The `k`-th platform's entrance site, known without the terrain (as `metroPlatformAt`). */
export const metroPlatformSite = (k: number): MetroEntranceSite => {
  const i = PLATFORM_AT[k];
  if (i === undefined) throw new Error(`no metro platform ${k}`);
  return METRO_ENTRANCE_SITES[i]!;
};

/** The stations, made on first use (ADR-0115 B3b3b2b) of their entrances built one by one. */
const stations = lazy((): readonly MetroStationDef[] => {
  let next = 0;
  return PLAN.map((s) => {
    const [first, ...rest] = s.entrances.map(() => BUILT[next++]!());
    return station(s.id, s.name, s.district, s.node, [first!, ...rest]);
  });
});
export const METRO_STATIONS: readonly MetroStationDef[] = lazyArray(stations);

export const metroStation = (id: MetroStationId): MetroStationDef => {
  const s = stations().find((m) => m.id === id);
  if (!s) throw new Error(`no metro station ${id}`);
  return s;
};

/**
 * A station as the plan has it, known without the terrain (ADR-0115 B3c5c3b, the curator's W6): its name, district,
 * node and its entrances' sites. A reader of the line on the map or of the stations' names (the map's layer, the
 * kiosk's list, the ride's caption) builds no entrance, so it reads no terrain of any station's chunks.
 */
export interface MetroStationSite {
  readonly id: MetroStationId;
  readonly name: string;
  readonly district: DistrictId;
  readonly node: { readonly x: number; readonly z: number };
  readonly entrances: readonly MetroEntranceSite[];
}

const STATION_SITES: ReadonlyMap<MetroStationId, MetroStationSite> = new Map(
  PLAN.map((s) => [s.id, { id: s.id, name: s.name, district: s.district, node: s.node, entrances: METRO_ENTRANCE_SITES.filter((e) => e.station === s.id) }]),
);

/** The stations as the plan has them, in `METRO_STATIONS`' order. */
export const METRO_STATION_SITES: readonly MetroStationSite[] = [...STATION_SITES.values()];

/** The station `id` as the plan has it (as `metroStation`, without building its entrances). */
export const metroStationSite = (id: MetroStationId): MetroStationSite => {
  const s = STATION_SITES.get(id);
  if (!s) throw new Error(`no metro station ${id}`);
  return s;
};

/** Every entrance with its station. */
const entrances = lazy((): readonly MetroEntrance[] => WITH_STATION.map((e) => e()));
export const METRO_ENTRANCES: readonly MetroEntrance[] = lazyArray(entrances);

/**
 * The entrances as a plain array, for readers in a hot loop (the rain's roof check per drop and frame): a read through
 * `METRO_ENTRANCES` goes through its Proxy's trap (ADR-0115 B3b3b2b, as the traffic facade).
 */
export const metroEntrances: () => readonly MetroEntrance[] = entrances;

/**
 * The pavilions' outlines: crowd routes, traffic and the map's furniture keep off them. From the spots alone (ADR-0115
 * B3c2b), as the entrances are listed: a reader of the outlines reads no terrain under a pavilion, the quay's neither.
 */
export const METRO_FOOTPRINTS: readonly Rect[] = METRO_ENTRANCE_SITES.map((e) => e.outline);

/** The ground dug out under the pavilions' stairs and halls (`GroundField`, and the renderer's terrain and paving). */
export const METRO_CUTS: readonly GroundCut[] = lazyArray(() => entrances().map((e) => e.cut));

/** How far under the street at the opening the feet are down the stairs before the pavilion's roof and walls hold the street off (m). */
const UNDER_STREET = 0.5;

/**
 * Is `p` down in a pavilion's hall, under its roof, its stairs' lower half included (G-1061: the
 * street's rain and traffic dull there as in a room; the platform below is an interior already)?
 */
export const metroHallAt = (p: Vec3): boolean =>
  entrances().some((e) => p.x > e.outline.minX && p.x < e.outline.maxX && p.z > e.outline.minZ && p.z < e.outline.maxZ && p.y < e.street - UNDER_STREET && p.y > e.floor - 1);

/** The entrances with a platform as a plain array, for readers in a hot loop (as `metroEntrances`). */
export const metroPlatforms = lazy((): readonly MetroPlatformEntrance[] => PLATFORM_BUILT.map((p) => p()));
/** The entrances with a platform (ADR-0071 stage 4), each with its station. */
export const METRO_PLATFORMS: readonly MetroPlatformEntrance[] = lazyArray(metroPlatforms);

/** The station whose ticket machine is within reach of `p` (and on its level), or null. */
export const kioskAt = (p: Vec3, stations: readonly MetroStationDef[] = METRO_STATIONS): MetroStationDef | null =>
  stations.find((s) => s.entrances.some((e) => Math.hypot(p.x - e.machine.x, p.z - e.machine.z) <= KIOSK_REACH && Math.abs(p.y - e.machine.y) <= 1.6)) ?? null;

// ---- the line on the map (ADR-0071 stage 1) ----

/**
 * The metro line as the map draws it (ADR-0071 stage 1): the tunnel between the stations and the
 * stations the city may get later. Map data only, no geometry and no rules: the simulation never
 * reads it, so it changes neither the state hash nor the save. Points are world metres (x east,
 * z north), the stations themselves are the `node`s of `METRO_STATIONS`.
 */
export interface MetroMapPoint {
  readonly x: number;
  readonly z: number;
}

/** The tunnel between two neighbouring stations of the line, without the stations themselves. */
export interface MetroTunnelDef {
  readonly from: MetroStationId;
  readonly to: MetroStationId;
  readonly via: readonly MetroMapPoint[];
}

/**
 * The tunnel (ADR-0071, "Przebieg tunelu"): from Plac Litewski down its path to Krakowskie
 * Przedmieście, under the deptak to Plac Łokietka and north under Lubartowska to the station
 * between its two entrances (stage 2, T-149), on past Alchemia, down the valley of the
 * Czechówka under Aleja Tysiąclecia to Plac Zamkowy, then east under the avenue and
 * ul. Kalinowszczyzna, over the Bystrzyca by the Lutosławski bridge (w834402001) to Nabrzeże. It
 * keeps off the Old Town's hill with its cellars, off the castle hill and at least 39 m off the Old
 * Jewish Cemetery (w40049437, G-314). The points follow the streets of the map data (OSM) and the
 * topography curator's review of ADR-0071 (T-150).
 */
export const METRO_TUNNEL: readonly MetroTunnelDef[] = [
  { from: "shinsekai", to: "kanal", via: [{ x: 78, z: -15 }, { x: 88, z: -57 }, { x: 130, z: -55 }, { x: 156, z: -47 }, { x: 188, z: -54 }, { x: 240, z: -66 }, { x: 342, z: -89 }, { x: 443, z: -94 }] },
  {
    from: "kanal",
    to: "targ",
    via: [{ x: 442, z: -20 }, { x: 447, z: 16 }, { x: 460, z: 56 }, { x: 502, z: 160 }, { x: 550, z: 281 }, { x: 585, z: 362 }, { x: 680, z: 352 }],
  },
  {
    from: "targ",
    to: "doki",
    via: [
      { x: 743, z: 345 },
      { x: 904, z: 325 },
      { x: 1060, z: 300 },
      { x: 1250, z: 290 },
      { x: 1395, z: 270 },
      { x: 1580, z: 232 },
      { x: 1738, z: 386 },
      { x: 2084, z: 384 },
      { x: 2340, z: 428 },
      { x: 2386, z: 414 },
      { x: 2462, z: 420 },
    ],
  },
];

/**
 * A station the line may get (ADR-0071, "możliwe stacje"): dashed on the map, without a ticket,
 * "under construction". Not a `MetroStationId`, so neither the contract nor the save knows it;
 * it becomes a station with the ADR of its district.
 */
export interface MetroPlannedDef {
  readonly id: string;
  /** Lublin's own name, the same in every language. */
  readonly name: string;
  /** The working station the extension starts from. */
  readonly from: MetroStationId;
  readonly at: MetroMapPoint;
  /** The dashed line between `from` and `at`; empty for a station on the line itself (`onLine`). */
  readonly via: readonly MetroMapPoint[];
  /** A station on the tunnel between `from` and the next one: no branch, only its hollow ring. */
  readonly onLine?: true;
}

/** The possible stations of ADR-0071, with the places of the topography curator's review (T-151…T-153). */
export const METRO_PLANNED: readonly MetroPlannedDef[] = [
  // Ogród Saski: the line carried on west along Krakowskie and Aleje Racławickie, under the avenue on the park's south edge (G-315).
  { id: "ogrod-saski", name: "Ogród Saski", from: "shinsekai", at: { x: -630, z: -84 }, via: [{ x: 78, z: -15 }, { x: 50, z: -57 }, { x: 20, z: -59 }, { x: -242, z: -67 }, { x: -480, z: -88 }] },
  // Lublin Główny: Plac Dworcowy between the railway station and the Dworzec Metropolitalny, a branch south from the
  // station under Lubartowska to Plac Łokietka, then by Kozia and
  // Bernardyńska, clear of St Peter's church (G-315); schematic south of the imported city.
  {
    id: "lublin-glowny",
    name: "Lublin Główny",
    from: "kanal",
    at: { x: 590, z: -1840 },
    via: [{ x: 443, z: -94 }, { x: 440, z: -110 }, { x: 420, z: -128 }, { x: 390, z: -144 }, { x: 368, z: -170 }, { x: 380, z: -210 }, { x: 413, z: -256 }, { x: 492, z: -370 }, { x: 506, z: -389 }],
  },
  // Kalinowszczyzna: on the line in the gap of T-022, under ul. Kalinowszczyzna by the stops "Tatarska" (T-153).
  { id: "kalinowszczyzna", name: "Kalinowszczyzna", from: "targ", at: { x: 1738, z: 386 }, via: [], onLine: true },
];

/** The line's stations between `from` and `to` in the order of the ride, both ends included. */
export const metroRoute = (from: MetroStationId, to: MetroStationId): MetroStationId[] => {
  const a = METRO_STATION_IDS.indexOf(from);
  const b = METRO_STATION_IDS.indexOf(to);
  const step = b >= a ? 1 : -1;
  const out: MetroStationId[] = [];
  for (let i = a; i !== b + step; i += step) out.push(METRO_STATION_IDS[i] as MetroStationId);
  return out;
};
