/**
 * Street furniture of Lublin 2077 (ADR-0047) from `docs/world/lublin-props.todo.json`: every
 * group of the plan becomes `StreetPropItem`s per chunk. Points stay exact, lines with a
 * spacing are walked (lamps on the pavement beside the axis or on the facades), areas are
 * scattered by a Halton sequence, and the groups without geometry (manholes, cabinets, name
 * plates, bins) follow the streets and benches of the chunks. `y` is the chunk's terrain.
 */
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import type { StreetPropItem, StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { crossingBands } from "../../../packages/sim/src/content/lublin/crossing-bands.ts";
import { type Pt, centroid } from "./geometry.ts";
import { stepsRule } from "./props-steps.ts";
import type { Tags } from "./osm.ts";
import { ART_SHAPE, artShape } from "./props-art.ts";
import { KERB_SHY, MAPPED, MAX_MOVE, ON_BUILDINGS, WALL_REACH, WALL_ROOM, propOf, withShape } from "./props-kinds.ts";
import { bulkyPieces } from "./props-bulky.ts";
import { litSpot } from "./props-lit-spot.ts";
import { Clearances, GOODS_KEY, type MarketContext, foodStalls, stallGoods } from "./props-food.ts";
import { type Tent, marketEntrances, marketStalls } from "./props-market.ts";
import { EntranceZones, boardDoor } from "./props-entrances.ts";
import { venueGardens } from "./props-gardens.ts";
import { venueClutter } from "./props-clutter.ts";
import { venueAFrames } from "./props-aframes.ts";
import { startPlates } from "./props-plates.ts";
import { sculptureFacing } from "./props-statues.ts";
import { onKerb } from "./props-bollard-lines.ts";
import { type SideMode, type Station, evenStations, fnv, offRoad, offWall, openFacing, scatter, sideSpot, stations, towardsStreet, unit, yawOf } from "./props-place.ts";
import { type BoardSpan, boardBehind, offBoards } from "./props-boards.ts";
import { byStyledLamp, oldTownLook } from "./props-lamp-looks.ts";
import { type KerbRowStats, type KerbRuleContext, kerbBollards } from "./props-kerb-bollards.ts";
import { type BollardRef, stringBollards, walkLegs } from "./props-rows.ts";
import { Site, ownerOf } from "./props-site.ts";
import { PropSolidIndex, clearSpot } from "./props-solid.ts";
import { BASKET, BASKET_LAMPS, nearTraffic, placeStreetGroup } from "./props-streets.ts";
import { measureCityTree, treeVariant } from "./tree-heights.ts";
import type { GugikTrees } from "../../gugik/src/trees.ts";
import { treeSpeciesOf } from "./tree-species.ts";

/** One group of the plan, as far as placement reads it. */
export interface PlanItem {
  readonly id: string;
  readonly kind: string;
  readonly area?: { readonly district?: string; readonly chunk?: string | readonly string[] | null };
  readonly position?: { readonly x: number; readonly z: number };
  readonly points?: readonly (readonly [number, number])[];
  readonly line?: readonly number[];
  readonly lines?: readonly (readonly number[])[];
  readonly polygon?: readonly number[];
  readonly count?: number;
  readonly spacing?: number;
  readonly yaw?: number;
  readonly osm?: string | readonly string[];
  /** True: its positions are the map's (the ortho report counts its pieces as OSM, not the generator's). */
  readonly inOsm?: boolean;
  readonly look?: string;
  readonly note?: string;
  /** False: its lamps hang no basket, and the others' baskets stay where they were (T0's square, ADR-0074 stage 7). */
  readonly baskets?: false;
  /**
   * How far its lamps keep from a car street's axis wherever they stand (m), the kerb found or not;
   * with it, at the kerb on or by the paving, not at the fallback on a lawn, and not on the ground
   * under a bridge's deck (`litSpot`): the `lit` rule's (G-798), whose ways are not hand-checked as
   * the plan's lines were.
   */
  readonly keepOff?: number;
  /** A marketplace's tents mapped from the orthophoto (G-964, `Tent` in `props-market.ts`): its stalls stand under them. */
  readonly tents?: readonly Tent[];
}

export interface PropsPlan {
  readonly items: readonly PlanItem[];
  /** GUGiK's trees that size the trees where OSM gives no height (`measureCityTree`): the last placement's only (`props-crowns.ts`). */
  readonly sizedBy?: GugikTrees;
}

/** A placed piece before it is split into chunks: `key` seeds its variant. */
export interface Placed {
  readonly prop: StreetPropKind;
  readonly p: Pt;
  readonly yaw: number | null;
  readonly key: string;
  readonly shape?: number;
  /** Id of the plan's group (filled in by the generator). */
  readonly from?: string;
  /** A lamp of a group with no baskets (`PlanItem.baskets`). */
  readonly bare?: true;
  /** Standing on a bridge's deck, not on the ground under it (`sideSpot`). */
  readonly deck?: boolean;
}

export interface PropsStats {
  /** Pieces per kind and per district. */
  readonly perKind: Record<string, number>;
  readonly perDistrict: Record<string, number>;
  /** Pieces the plan asked for in groups that were left out, per plan kind, and monuments left out by their tags, per `SKIPPED_ART` key. */
  readonly skipped: Record<string, number>;
  /** Plan kinds drawn as another kind. */
  readonly mapped: Record<string, string>;
  /** Pieces dropped: outside every chunk, inside a building outline, or too close to the same kind. */
  readonly outside: number;
  readonly inBuilding: number;
  /** Pieces moved off the carriageway onto the pavement or out from a wall, and dropped on a road with no pavement near. */
  readonly offRoad: number;
  readonly onRoad: number;
  readonly merged: number;
  /** Pieces dropped because their solid ran into one placed before, with no clear spot beside. */
  readonly crowded: number;
  /** Wall lanterns slid along the wall off a venue's board, and dropped with no wall beside it. */
  readonly offBoard: number;
  readonly onBoard: number;
  /** Per group of the plan: pieces asked for and pieces placed. */
  readonly perItem: Record<string, [number, number]>;
  /** The rule's rows along the kerbs (G-820), when it ran. */
  readonly kerbRows?: KerbRowStats;
}

/** The groups of the rule's posts along the kerbs (G-820): with chains, and without (a narrow or steep pavement). */
export const KERB_ROWS = "rule.kerb-bollards";
export const KERB_ROWS_BARE = "rule.kerb-bollards.bare";

/** OSM tags of the plan's nodes by id (`n123`), for the shapes of monuments and the trees' species (`loadNodeTags`). */
export type NodeTags = ReadonlyMap<string, Tags>;

export interface PropsOut {
  readonly byChunk: ReadonlyMap<string, StreetPropItem[]>;
  readonly stats: PropsStats;
}

/**
 * The furniture placed but its bollards not yet strung (`finish` strings them, once): a pass of
 * the plan whose lamps or trees alone are read (`placeLit`, `placeWithCrowns`) needs no rows.
 */
export interface PropsDraft {
  readonly byChunk: ReadonlyMap<string, readonly StreetPropItem[]>;
  readonly finish: () => PropsOut;
}

const flat = (f: readonly number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < f.length; i += 2) out.push({ x: f[i]!, z: f[i + 1]! });
  return out;
};

const linesOf = (item: PlanItem): Pt[][] => [...(item.line ? [flat(item.line)] : []), ...(item.lines ?? []).map(flat)].filter((l) => l.length >= 2);

const osmAt = (item: PlanItem, i: number): string => (Array.isArray(item.osm) ? (item.osm[i] ?? `${item.id}#${i}`) : `${item.id}#${i}`);

/** Lamps' offsets from a pedestrian street's axis, and other things' distance from a facade. */
const FALLBACK: Partial<Record<StreetPropKind, number>> = { "lamp-pastoral": 5, "lamp-modern-pole": 4, "lamp-candelabra": 4, "lamp-road": 6, "lamp-park": 1.5, "trolley-pole": 6, "cafe-garden": 2.6, "a-frame-sign": 1 };

/** Line spacing for groups that give none (trees in a row, clipped shrubs). */
const ROW_SPACING: Partial<Record<StreetPropKind, number>> = { tree: 9, shrubs: 6 };

/** Least distance between two pieces of the same kind placed from lines or areas. */
const AREA_GAP: Partial<Record<StreetPropKind, number>> = { "market-stall": 3.6, "cafe-garden": 4.5, "fountain-jets": 2.2, "food-cart": 6, container: 7 };

/** Jets a fountain basin gets (the plan counts the fountain, not its jets). */
const JETS: Readonly<Record<string, number>> = { "fountain-multimedia": 16, fountain: 6 };

/** How pieces of a line find their place, from the plan's note. */
const lineMode = (item: PlanItem, prop: StreetPropKind): { mode: SideMode | "axis"; sides: 1 | 2 } => {
  const note = item.note ?? "";
  if (prop === "lamp-wall-lantern") return { mode: "facade", sides: 2 };
  if (prop === "lamp-park" || (prop === "lamp-candelabra" && item.spacing === undefined)) return { mode: "path", sides: prop === "lamp-park" ? 1 : 2 };
  if (prop.startsWith("lamp-") || prop === "trolley-pole") return { mode: "kerb", sides: note.includes("obu stronach") ? 2 : 1 };
  if (prop === "cafe-garden" || prop === "a-frame-sign") return { mode: "front", sides: 2 };
  return { mode: "axis", sides: 1 };
};

interface Slot {
  readonly st: Station;
  /** 1 left of the line's direction, -1 right. */
  readonly side: 1 | -1;
  readonly key: string;
}

/** Something placed before that a lamp keeps `r` metres from (a tree's crown, a bench). */
interface Obstacle {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

/** The obstacles placed so far in a grid: a spot is tried against those near it, not every one. */
type Obstacles = SpatialHash<Obstacle>;

const blocked = (obstacles: Obstacles, p: Pt, extra = 0): boolean => {
  const r = OBSTACLE_REACH + extra;
  return obstacles.some(p.x - r, p.z - r, p.x + r, p.z + r, (q) => Math.abs(q.x - p.x) < q.r + extra && Math.abs(q.z - p.z) < q.r + extra && Math.hypot(q.x - p.x, q.z - p.z) < q.r + extra);
};

/** Slides along the line, a few metres either way, to where nothing placed stands in the way. */
const SLIDES = [0, 2.5, -2.5, 5, -5];

/** How far a lamp set off an axis with no carriageway drawn keeps from a car street's axis (m): the widest lane's offset, a car's half and the lamp's own. */
const LAMP_TRAFFIC_REACH = 3.6;

/** How far a wall lantern keeps from a passage's axis (m): past half the widest passage. */
const PASSAGE_REACH = 2;

const besideLine = (site: Site, item: PlanItem, prop: StreetPropKind, slots: readonly Slot[], obstacles: Obstacles): Placed[] => {
  const { mode } = lineMode(item, prop);
  const out: Placed[] = [];
  const fallback = FALLBACK[prop] ?? 2;
  // Off a road the offset is a guess, not a measured kerb: on a paved square cars still drive the
  // axes of its streets (Plac Zamkowy's cobbles, G-004), so the guess keeps clear of their lanes.
  const lamp = prop.startsWith("lamp-") && mode !== "facade";
  // From an axis under a building (a gate, Ku Farze) a wall lantern finds the vault's wall or none
  // and would hang in the solid or the vault (G-173): it slides along the line or goes.
  const clear = (at: Pt, p: Pt, deck = false) =>
    mode === "facade" ? site.surfaceAt(p) !== "building" && !site.nearPassage(p, PASSAGE_REACH) : !blocked(obstacles, p) && (!lamp || site.surfaceAt(at) === "road" || !nearTraffic(site, p, LAMP_TRAFFIC_REACH)) && (item.keepOff === undefined || litSpot(site, p, item.keepOff, mode === "path", deck));
  for (const { st, side, key } of slots) {
    if (mode === "axis") {
      out.push({ prop, p: st.p, yaw: null, key });
      continue;
    }
    const own = { x: -st.dir.z * side, z: st.dir.x * side };
    const place = (toEdge: boolean, n = own): Placed | null => {
      for (const s of SLIDES) {
        const at = { x: st.p.x + st.dir.x * s, z: st.p.z + st.dir.z * s };
        const spot = sideSpot(site, at, n, mode, fallback, lamp, toEdge);
        if (spot === null) continue;
        const p = { x: at.x + n.x * spot.d, z: at.z + n.z * spot.d };
        // Lamps' arms, lanterns and café fronts face the street's axis.
        if (clear(at, p, spot.deck)) return { prop, p, yaw: yawOf(-n.x, -n.z), key, ...(spot.deck ? { deck: true } : {}) };
      }
      return null;
    };
    // A paving's edge nearer a car street's axis than a lamp keeps (Plac Zamkowy's cobbles, where
    // cars drive the paving's middle) leaves the lamp at the fallback, as before G-477, not without one.
    // The rule's lamp with no room on its side (a row of trees' crowns along it, Kołłątaja) crosses to the other.
    const other = { x: -own.x, z: -own.z };
    const placed = place(lamp) ?? (lamp ? place(false) : null) ?? (item.keepOff !== undefined ? place(lamp, other) : null);
    if (placed) out.push(placed);
  }
  return out;
};

const onLines = (site: Site, item: PlanItem, prop: StreetPropKind, obstacles: Obstacles): Placed[] => {
  const lines = linesOf(item);
  const spacing = item.spacing ?? ROW_SPACING[prop];
  const { sides, mode } = lineMode(item, prop);
  // Café gardens and boards take turns on the two sides; lamps stand on both at every station.
  const turns = mode === "front";
  if (spacing === undefined) {
    // A count spread over the lines, alternating sides for things on both.
    const sts = evenStations(lines, item.count ?? lines.length);
    return besideLine(site, item, prop, sts.map((st, k) => ({ st, side: sides === 2 && k % 2 === 1 ? -1 : 1, key: `${item.id}@${k}` })), obstacles);
  }
  const slots: Slot[] = [];
  lines.forEach((l, i) => {
    const step = turns ? spacing * 2 : spacing;
    stations(l, step).forEach((st, k) => slots.push({ st, side: 1, key: `${item.id}@${i}:${k}` }));
    // The far side's stations sit half a step on, so the two rows alternate.
    if (sides === 2) stations(l, step, step).forEach((st, k) => slots.push({ st, side: -1, key: `${item.id}@${i}:${k}:b` }));
  });
  return besideLine(site, item, prop, slots, obstacles);
};

/** One structure on its outline (kiosk, shelter): at the centroid, its front along the longest edge. */
const onOutline = (site: Site, item: PlanItem, prop: StreetPropKind, ring: readonly Pt[]): Placed => {
  let best = 0;
  let dir = { x: 0, z: 1 };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l > best) {
      best = l;
      dir = { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
    }
  }
  const c = centroid(ring);
  const towards = towardsStreet(site, c) ?? { x: -dir.z, z: dir.x };
  const n = -dir.z * towards.x + dir.x * towards.z >= 0 ? { x: -dir.z, z: dir.x } : { x: dir.z, z: -dir.x };
  return { prop, p: c, yaw: yawOf(n.x, n.z), key: typeof item.osm === "string" ? item.osm : item.id };
};

const SINGLE_OUTLINE: ReadonlySet<StreetPropKind> = new Set(["kiosk", "bus-shelter", "bus-stop", "vending-machine"]);

/** How far scattered pieces keep from a car street's axis (m): its two lanes, a car's half and the piece's own. */
const TRAFFIC_REACH = 4.5;

/** The long pieces placed so far as items with their solids, for the stalls to keep clear of. */
const bulkyItems = (placed: readonly Placed[]): StreetPropItem[] =>
  placed.filter((x) => BULKY.has(x.prop)).map((x) => ({ prop: x.prop, x: x.p.x, y: 0, z: x.p.z, yaw: x.yaw ?? 0, variant: 0 }));

/** Long pieces set on an outline by their whole footprint (ADR-0058 stage 2), not scattered. */
const BULKY: ReadonlySet<StreetPropKind> = new Set(["food-cart", "container"]);

const placeItem = (site: Site, item: PlanItem, prop: StreetPropKind, obstacles: Obstacles, placed: readonly Placed[], zones: EntranceZones): Placed[] => {
  if (item.position) return [{ prop, p: item.position, yaw: item.yaw === undefined ? null : (item.yaw * Math.PI) / 180, key: typeof item.osm === "string" ? item.osm : item.id }];
  // A group of points with a yaw faces that way, as a single position does (the benches of Alchemia's T0 towards their lawns).
  if (item.points) return item.points.map((q, i) => ({ prop, p: { x: q[0], z: q[1] }, yaw: item.yaw === undefined ? null : (item.yaw * Math.PI) / 180, key: osmAt(item, i) }));
  if (item.polygon) {
    const ring = flat(item.polygon);
    // A kiosk or a shelter whose outline the importer already raised as a building would stand inside its own double.
    if (SINGLE_OUTLINE.has(prop)) return site.surfaceAt(centroid(ring)) === "building" ? [] : [onOutline(site, item, prop, ring)];
    // A marketplace's count is the place, not its stalls: they fill it in rows.
    if (item.kind === "market") return marketStalls(site, ring, bulkyItems(placed), item.tents).map((s, k) => ({ prop, p: s.p, yaw: s.yaw, key: `${item.id}~${k}` }));
    if (BULKY.has(prop)) return bulkyPieces(site, ring, prop, item.count ?? 1, item.id, placed);
    const count = JETS[item.kind] ?? item.count ?? 1;
    // Off the lanes of the streets crossing the area (the car park of Plac Zamkowy under its flea market).
    // Off the doors' fronts too (ADR-0094 stage 1: a garden of the Rynek stood before the Trybunał's door).
    const clear = { surfaceAt: (p: Pt) => site.surfaceAt(p), standable: (p: Pt) => site.standable(p) && !nearTraffic(site, p, TRAFFIC_REACH) && zones.clear(p, prop) } as Site;
    return scatter(clear, ring, count, item.id, AREA_GAP[prop] ?? 2).map((p, k) => ({ prop, p, yaw: null, key: `${item.id}~${k}` }));
  }
  if (item.line || item.lines) return [...onLines(site, item, prop, obstacles), ...fillPlace(site, item, prop, obstacles)];
  return [];
};

/**
 * Squares whose lamps the plan asks to spread over the whole square, not only along the axes
 * ("po obrysie placu i wzdłuż alejek"): the extra lamps scattered on its paving.
 */
const PLACE_FILL: Readonly<Record<string, { readonly ring: readonly Pt[]; readonly count: number; readonly gap: number }>> = {
  // Plac Litewski, x -100..135, z -55..70 in the plan.
  "lamps.plac-litewski": {
    ring: [
      { x: -95, z: -50 },
      { x: 130, z: -50 },
      { x: 130, z: 66 },
      { x: -95, z: 66 },
    ],
    count: 18,
    gap: 17,
  },
};


const fillPlace = (site: Site, item: PlanItem, prop: StreetPropKind, obstacles: Obstacles): Placed[] => {
  const f = PLACE_FILL[item.id];
  if (!f) return [];
  const open = (p: Pt) => site.surfaceAt(p) === "walk" && !blocked(obstacles, p, 1);
  const paved = { surfaceAt: (p: Pt) => site.surfaceAt(p), standable: open } as Site;
  return scatter(paved, f.ring, f.count, `${item.id}#fill`, f.gap).map((p, k) => ({ prop, p, yaw: null, key: `${item.id}#fill${k}` }));
};

/** What a lamp beside a line keeps clear of, and how far (m): trees by their crowns. */
const OBSTACLE: Partial<Record<StreetPropKind, number>> = { tree: 3.4, bench: 1.8, "advertising-column": 1.8, kiosk: 2.5, "bus-shelter": 2.5, monument: 2.5, artwork: 1.8, "cafe-garden": 3, "fountain-jets": 1.8 };
const OBSTACLE_REACH = Math.max(...Object.values(OBSTACLE));

/**
 * Shapes pinned down: the tall mast, the yellow column, and every monument and artwork by its
 * OSM tags or the table of known ones (`artShape`, G-149); a monument left out gives the reason's
 * key in `SKIPPED_ART`.
 */
const shapeOf = (item: PlanItem, prop: StreetPropKind, key: string, tags: NodeTags): number | string | undefined => {
  if (prop === "flagpole") return item.kind === "flagpole-tall" ? 1 : 0;
  // The plan's plates and boards stand on posts; only the streets' name plates hang on walls (ADR-0094 stage 3).
  if (prop === "street-plate") return 0;
  if (prop === "advertising-column") return `${item.id} ${item.look ?? ""}`.toLowerCase().includes("żółty") ? 1 : 0;
  if (prop !== "monument" && prop !== "artwork") return undefined;
  const pick = artShape(key, tags.get(key), item.kind);
  return "shape" in pick ? ART_SHAPE[pick.shape] : pick.skip;
};

/** Who stands where it can be approached and faces open pavement (benches, machines, bins). */
const FACES_OPEN: ReadonlySet<StreetPropKind> = new Set(["bench", "vending-machine", "ticket-machine", "bike-rack", "bike-station", "waste-bin", "a-frame-sign", "advertising-column", "street-cabinet", "street-plate", "planter", "atm", "food-cart"]);
const FACES_STREET: ReadonlySet<StreetPropKind> = new Set(["bus-stop", "bus-shelter", "traffic-signal", "monument", "kiosk", "cctv", "floodlight"]);

/** The yaw of a piece the plan gives no direction for. */
export const facingOf = (site: Site, x: Placed): number => {
  // A wall lantern's arm stands out square from its wall, not along it over a board (G-158).
  const wall = x.prop === "lamp-wall-lantern" ? site.awayFromWall(x.p) : null;
  if (wall) return yawOf(wall.x, wall.z);
  if (x.yaw !== null) return x.yaw;
  // A Koziołek, a monument, an artwork: never towards a wall (ADR-0094 stage 4).
  if (x.prop === "monument" || x.prop === "artwork") {
    const s = sculptureFacing(site, x.p) ?? towardsStreet(site, x.p);
    if (s) return yawOf(s.x, s.z);
  }
  const open = FACES_OPEN.has(x.prop) ? openFacing(site, x.p) : null;
  const street = FACES_OPEN.has(x.prop) || FACES_STREET.has(x.prop) ? towardsStreet(site, x.p) : null;
  const f = open ?? street;
  return f ? yawOf(f.x, f.z) : unit(`${x.key}#yaw`) * Math.PI * 2 - Math.PI;
};

const r2 = (v: number): number => Math.round(v * 100) / 100 + 0;
const r1 = (v: number): number => Math.round(v * 10) / 10 + 0;

/** How far before a monument's front the middle of its viewing ground lies (m): with a door's zone round it, some 1 to 5 m out. */
const VIEWING = 3;

/** The rule's name in `perItem` for the venues' gardens (ADR-0094 stage 2). */
export const VENUE_GARDENS = "rule.venue-gardens";
/** The rule's name in `perItem` for the boards on the pavement by the venues' doors (ADR-0094 stage 2). */
export const VENUE_A_FRAMES = "rule.venue-a-frames";

/** Why a piece was left out in `skipped`: it stood in a door's clear zone (ADR-0094 stage 1). */
export const ENTRANCE_SKIP = "before an entrance";

/** The rule's name in `perItem` for the food booths, which no group of the plan asks for. */
export const FOOD_STALLS = "rule.food-stalls";
/** The `from` of the odds and ends by their venues (ADR-0096 stage 2). */
export const VENUE_CLUTTER = "rule.venue-clutter";

/** Kinds that belong on the carriageway: covers in it, bollards closing it. */
const ON_ROAD: ReadonlySet<StreetPropKind> = new Set(["manhole", "bollard"]);
/** Lamps set at a kerb, and how far before a car park one may stand on its asphalt (m, past `LOT_GAP` in `props-place`). */
const KERB_LAMPS: ReadonlySet<StreetPropKind> = new Set(["lamp-road", "lamp-modern-pole"]);
const LOT_REACH = 2;

/** Least distance between two pieces of one kind before the later one is dropped. */
const minGap = (prop: StreetPropKind, fromLine: boolean): number => (prop.startsWith("lamp-") && fromLine ? 7 : prop === "trolley-pole" ? 10 : 0.3);

/** The plan's groups placed (before the chunks): every piece with its prop, point, yaw and key. */
const placeAll = (site: Site, plan: PropsPlan, skipped: Record<string, number>, tags: NodeTags, boards: readonly BoardSpan[], market: MarketContext): { placed: Placed[]; fromLine: Set<Placed> } => {
  const placed: Placed[] = [];
  const clear = new Clearances(site.chunks, market);
  // The doors' clear zones (ADR-0094 stage 1): the map's entrances, the passages' mouths, the game's doors and the doors under the venues' boards.
  const gameDoorPoints = (market.doors ?? []).map((d) => ({ x: (d.a.x + d.b.x) / 2, z: (d.a.z + d.b.z) / 2 }));
  const zones = new EntranceZones([...(market.entrances ?? []), ...gameDoorPoints, ...boards.map(boardDoor)]);
  const fromLine = new Set<Placed>();
  const deferred: PlanItem[] = [];
  const gardenCaps = new Map<string, number>();
  const aFrameCaps = new Map<string, number>();
  // The obstacles of the pieces placed so far, each added as it is placed.
  const obstacles: Obstacles = new SpatialHash<Obstacle>(4);
  const push = (x: Placed) => {
    placed.push(x);
    const r = OBSTACLE[x.prop];
    if (r) obstacles.insertPoint({ x: x.p.x, z: x.p.z, r }, x.p.x, x.p.z);
  };
  for (const item of plan.items) {
    const prop = propOf(item.kind);
    if (!prop) {
      skipped[item.kind] = (skipped[item.kind] ?? 0) + (item.count ?? 0);
      continue;
    }
    // The plan's gardens over an area or along a line give way to the venues' own (ADR-0094 stage 2): their numbers are the districts' most.
    // So do the boards on the pavement, by the venues' doors.
    const venueCaps = prop === "cafe-garden" ? gardenCaps : prop === "a-frame-sign" ? aFrameCaps : null;
    if (venueCaps && !item.position && !item.points) {
      const at = item.polygon ? centroid(flat(item.polygon)) : linesOf(item)[0]?.[0];
      const d = at ? site.chunkAt(at)?.district : undefined;
      if (d) venueCaps.set(d, (venueCaps.get(d) ?? 0) + (item.count ?? 0));
      continue;
    }
    const noGeometry = !item.position && !item.points && !item.polygon && !item.line && !item.lines;
    if (noGeometry || prop === "hanging-basket") {
      deferred.push(item);
      continue;
    }
    // A piece the plan pins to a point of the map stays there; the rest keep off the doors' fronts.
    const pinned = item.position !== undefined || item.points !== undefined;
    for (const at of placeItem(site, item, prop, obstacles, placed, zones)) {
      if (!pinned && !zones.clear(at.p, at.prop)) {
        skipped[ENTRANCE_SKIP] = (skipped[ENTRANCE_SKIP] ?? 0) + 1;
        continue;
      }
      const x = { ...at, prop: oldTownLook(item.kind, at.prop, at.p) };
      const shape = shapeOf(item, prop, x.key, tags);
      if (typeof shape === "string") {
        skipped[shape] = (skipped[shape] ?? 0) + 1;
        continue;
      }
      const p = { ...x, ...(shape === undefined ? {} : { shape }), from: item.id, ...(item.baskets === false ? { bare: true as const } : {}) };
      push(p);
      if (item.line || item.lines) fromLine.add(p);
    }
    // The stock beside a market's stalls (ADR-0058 stage 3), within its outline.
    if (prop === "market-stall" && item.polygon) {
      const ring = flat(item.polygon);
      // A flea market's scattered stalls take their facing now, so their stock stands by their side.
      placed.forEach((x, k) => {
        if (x.from === item.id && x.yaw === null) placed[k] = { ...x, yaw: facingOf(site, x) };
      });
      const stalls = placed.filter((x) => x.from === item.id);
      for (const g of stallGoods(site, clear, stalls, ring, marketEntrances(site, ring), placed)) push({ ...g, from: item.id });
    }
  }
  // The cafés' gardens by their venues (ADR-0094 stage 2), before the street groups' bins and plates.
  // The ground before a monument's or an artwork's front, where it is seen from, stays clear of gardens and boards (ADR-0094 stage 4).
  const viewing = zones.with(placed.filter((x) => x.prop === "monument" || x.prop === "artwork").map((x) => {
    const yaw = facingOf(site, x);
    return { x: x.p.x + Math.sin(yaw) * VIEWING, z: x.p.z + Math.cos(yaw) * VIEWING };
  }));
  for (const x of venueGardens(site, clear, viewing, boards, placed, gardenCaps)) push({ ...x, from: VENUE_GARDENS });
  for (const x of venueAFrames(site, clear, viewing, boards, placed, aFrameCaps)) push({ ...x, from: VENUE_A_FRAMES });
  // Baskets hang on the lamps, the street groups follow the streets and the benches.
  // The streets' name plates at each street's start, on the corner walls (ADR-0094 stage 3).
  for (const item of deferred) {
    const group = item.kind === "street-plate" ? startPlates(site, item, market.addresses ?? []) : placeStreetGroup(site, item, placed, (q) => facingOf(site, q));
    for (const x of group) placed.push({ ...x, from: item.id });
  }
  // The food booths by the fast-food venues' boards (ADR-0058 stage 3), after everything the plan places.
  for (const x of foodStalls(site, clear, boards, placed)) placed.push({ ...x, from: FOOD_STALLS });
  // The odds and ends of ADR-0096 by their venues (`extra-props.glb`): the restaurants' backs, the banks' machines.
  for (const x of venueClutter(site, clear, viewing, boards)) placed.push({ ...x, from: VENUE_CLUTTER });
  return { placed, fromLine };
};

/** The rule's posts along the kerbs (G-820) into the table and the bollards to string, counted; its stats. */
const addKerbRows = (
  site: Site,
  chunks: readonly LublinChunkData[],
  byChunk: Map<string, StreetPropItem[]>,
  bollards: (BollardRef & { district: string; from: string })[],
  bands: ReturnType<typeof crossingBands>,
  ctx: KerbRuleContext,
  count: Pick<PropsStats, "perKind" | "perDistrict" | "perItem">,
): KerbRowStats => {
  const { posts, stats } = kerbBollards(site, chunks, [...byChunk.values()].flat(), bands, ctx);
  for (const post of posts) {
    // Its chunk where it is stored, at 0.1 m, as the plan's pieces (G-810): a post just short of z = -20 is stored at -20, on krakowskie-2-1.
    const chunk = ownerOf(site, { x: r1(post.p.x), z: r1(post.p.z) }, "a kerb row's post");
    const from = post.bare ? KERB_ROWS_BARE : KERB_ROWS;
    const list = byChunk.get(chunk.id)!;
    list.push({ prop: "bollard", x: r1(post.p.x), y: r2(site.heightAt(post.p)), z: r1(post.p.z), yaw: 0, variant: 0 });
    bollards.push({ chunk: chunk.id, index: list.length - 1, district: chunk.district, from });
    count.perKind.bollard = (count.perKind.bollard ?? 0) + 1;
    count.perDistrict[chunk.district] = (count.perDistrict[chunk.district] ?? 0) + 1;
    count.perItem[from] = [(count.perItem[from]?.[0] ?? 0) + 1, (count.perItem[from]?.[1] ?? 0) + 1];
  }
  return stats;
};

/**
 * Every group of the plan as street furniture per chunk, with the control numbers; the wall lanterns
 * keep off the venues' `boards`, the market's furniture off the carriageways and the game's doors (`market`).
 */
export const generateProps = (plan: PropsPlan, chunks: readonly LublinChunkData[], tags: NodeTags = new Map(), boards: readonly BoardSpan[] = [], market: MarketContext = {}, kerbRule?: KerbRuleContext): PropsOut =>
  placeProps(plan, chunks, tags, boards, market, kerbRule).finish();

/** `generateProps` up to its rows of bollards, the kerbs' (G-820) and the plan's, which `finish` lays and strings. */
export const placeProps = (
  plan: PropsPlan,
  chunks: readonly LublinChunkData[],
  tags: NodeTags = new Map(),
  boards: readonly BoardSpan[] = [],
  market: MarketContext = {},
  kerbRule?: KerbRuleContext,
  /** Pieces placed before the furniture (the building sites' fences and cabins): its solids step aside from them. */
  fixed: readonly StreetPropItem[] = [],
): PropsDraft => {
  const site = new Site(chunks);
  const skipped: Record<string, number> = {};
  const { placed, fromLine } = placeAll(site, plan, skipped, tags, boards, market);
  const styledBy = byStyledLamp(placed);
  const byChunk = new Map<string, StreetPropItem[]>(chunks.map((c) => [c.id, []]));
  const perKind: Record<string, number> = {};
  const perDistrict: Record<string, number> = {};
  // The pieces kept so far by kind, in grids: each next one is looked for near it, not in every one.
  const kept = new Map<StreetPropKind, SpatialHash<Pt>>();
  const solids = new PropSolidIndex();
  for (const f of fixed) solids.add(f);
  const perItem: Record<string, [number, number]> = {};
  for (const item of plan.items) if (propOf(item.kind)) perItem[item.id] = [item.count ?? 0, 0];
  // The plan's bollards (not the drinking fountains drawn as one), to string into rows.
  const bollardGroups = new Set(plan.items.filter((i) => i.kind === "bollard").map((i) => i.id));
  const bollards: (BollardRef & { district: string; from: string })[] = [];
  let outside = 0;
  let inBuilding = 0;
  let merged = 0;
  let crowded = 0;
  let moved = 0;
  let onRoad = 0;
  let offBoard = 0;
  let onBoard = 0;
  // Where each lamp ended up: its basket was picked before the lamps were merged or moved.
  const lampAt = new Map<string, Pt & { readonly deck?: boolean }>();
  // How far each stall moved from where it was placed: its stock moves with it (ADR-0058 stage 3).
  const stallShift = new Map<string, Pt>();
  for (const piece of placed) {
    const lamp = piece.prop === "hanging-basket" ? lampAt.get(piece.key.slice(0, -BASKET.length)) : undefined;
    const shift = piece.prop === "market-goods" ? stallShift.get(piece.key.slice(0, -GOODS_KEY.length)) : undefined;
    // A basket whose lamp, or stock whose stall, was left out goes with it.
    if ((piece.prop === "hanging-basket" && !lamp) || (piece.prop === "market-goods" && !shift)) {
      merged++;
      continue;
    }
    // A basket hangs on its lamp, on a bridge's deck with it.
    const placedAt = lamp ? { ...piece, p: { x: lamp.x, z: lamp.z }, deck: lamp.deck } : shift ? { ...piece, p: { x: piece.p.x + shift.x, z: piece.p.z + shift.z } } : piece;
    // A light, a machine or a tree from a node in the road stands on the nearest pavement.
    // Judged where it ends up, at the 0.1 m the chunks keep.
    const at = { x: r1(placedAt.p.x), z: r1(placedAt.p.z) };
    // A kerb lamp in front of a car park's cars, on asphalt with no kerb (T-172), stays there.
    const byLot = KERB_LAMPS.has(placedAt.prop) && site.byLot(at, LOT_REACH);
    // A lamp on a bridge's deck stands on its paving whatever road runs under it.
    const off = ON_ROAD.has(placedAt.prop) || byLot || placedAt.deck ? onKerb(site, at, placedAt.key) : offRoad(site, at);
    if (!off) {
      onRoad++;
      continue;
    }
    // A sculpture or a kiosk from a node on a facade stands clear of the wall.
    const room = ON_BUILDINGS.has(placedAt.prop) ? undefined : WALL_ROOM[placedAt.prop];
    const free = room === undefined ? off : offWall(site, off, room, WALL_REACH[placedAt.prop]);
    if (!free) {
      inBuilding++;
      continue;
    }
    // Out of a wall into the carriageway (a cash machine in a facade by the kerb): left out.
    if (KERB_SHY.has(placedAt.prop) && site.surfaceAt(free) === "road") {
      onRoad++;
      continue;
    }
    if (free !== at) moved++;
    const freed = free === at ? placedAt : { ...placedAt, p: { x: r1(free.x), z: r1(free.z) } };
    // A lantern in front of a venue's board (G-158) slides along the wall past its end, or goes.
    const lantern = freed.prop === "lamp-wall-lantern";
    const lit = lantern ? offBoards(boards, freed.p, site.heightAt(freed.p), (q) => site.awayFromWall(q), (q) => site.surfaceAt(q) === "building") : freed.p;
    if (!lit) {
      onBoard++;
      continue;
    }
    if (lit !== freed.p) offBoard++;
    const x = lit === freed.p ? freed : { ...freed, p: { x: r1(lit.x), z: r1(lit.z) } };
    // Its chunk where it is stored, at 0.1 m: a lamp at x = 2699.96 kept Nabrzeże's last chunk, stood
    // at 2700, past the half-open chunk and the map, and took the ground of 0 there (G-810).
    const chunk = site.chunkAt({ x: r1(x.p.x), z: r1(x.p.z) });
    if (!chunk) {
      outside++;
      continue;
    }
    if (!ON_BUILDINGS.has(x.prop) && site.surfaceAt(x.p) === "building") {
      inBuilding++;
      continue;
    }
    const same = kept.get(x.prop) ?? new SpatialHash<Pt>(4);
    // Asked of the piece as placed: moved off the road or a wall it is another object, and a line's lamp kept 0.3 m (G-817).
    const gap = minGap(x.prop, fromLine.has(piece));
    if (same.queryRadius(x.p.x, x.p.z, gap).some((q) => Math.hypot(q.x - x.p.x, q.z - x.p.z) < gap) || styledBy(x.prop, x.p)) {
      merged++;
      continue;
    }
    const hash = fnv(x.key) & 0xffff;
    // A bollard's variant is its chain (none until its row is strung), not a hash; a tree's holds its species from OSM (G-423) and measured height (G-422).
    const seed = x.shape === undefined ? hash : withShape(hash, x.prop, x.shape);
    const variant = x.prop === "bollard" ? 0 : x.prop === "tree" ? treeVariant(site, x.p, seed, treeSpeciesOf(tags.get(x.key)), measureCityTree(site, x.p, tags.get(x.key), plan.sizedBy)?.height ?? null) : seed;
    // Earlier groups win: a bin beside a bench steps aside from a tree's trunk, on the same ground.
    const surface = site.surfaceAt(x.p);
    // A lantern stepped aside from a solid keeps off the boards too.
    const clearOfBoards = (q: Pt) => !lantern || !boardBehind(boards, q, site.heightAt(q), site.awayFromWall(q));
    const steps = stepsRule(site, x.prop, surface, x.p);
    const fits = (q: Pt) => steps.ground(q) && site.chunkAt(q) === chunk && (room === undefined || offWall(site, q, room) === q) && clearOfBoards(q);
    const item = clearSpot(solids, { prop: x.prop, x: r1(x.p.x), y: 0, z: r1(x.p.z), yaw: r2(facingOf(site, x)), variant }, fits, steps.move(x.p));
    // A piece from an OSM node that may not wander off it (a hydrant on its water main).
    const reach = MAX_MOVE[x.prop];
    // A lamp stepped aside onto a flight of steps (G-203) goes, as one with no room; so does a shrub with none off it (G-1055).
    if (!item || (reach !== undefined && Math.hypot(item.x - placedAt.p.x, item.z - placedAt.p.z) > reach) || steps.bad(item)) {
      crowded++;
      continue;
    }
    if (BASKET_LAMPS.has(x.prop)) lampAt.set(x.key, { x: item.x, z: item.z, deck: x.deck });
    if (x.prop === "market-stall") stallShift.set(x.key, { x: item.x - piece.p.x, z: item.z - piece.p.z });
    same.insertPoint({ x: item.x, z: item.z }, item.x, item.z);
    kept.set(x.prop, same);
    solids.add(item);
    const list = byChunk.get(chunk.id)!;
    list.push({ ...item, y: r2((x.deck ? site.deckHeightAt(item) : null) ?? site.heightAt(item)) });
    if (bollardGroups.has(x.from ?? "")) bollards.push({ chunk: chunk.id, index: list.length - 1, district: chunk.district, from: x.from ?? "" });
    perKind[x.prop] = (perKind[x.prop] ?? 0) + 1;
    perDistrict[chunk.district] = (perDistrict[chunk.district] ?? 0) + 1;
    const from = x.from ?? "";
    perItem[from] = [perItem[from]?.[0] ?? 0, (perItem[from]?.[1] ?? 0) + 1];
  }
  const stats = { perKind, perDistrict, skipped, outside, inBuilding, offRoad: moved, onRoad, merged, crowded, offBoard, onBoard, perItem };
  let out: PropsOut | null = null;
  return { byChunk, finish: () => (out ??= finishProps(site, plan, chunks, byChunk, bollards, stats, kerbRule)) };
};

/** The rows, chains and the zebras' mouths of the placed bollards; a post with no room out of a mouth goes. */
const finishProps = (
  site: Site,
  plan: PropsPlan,
  chunks: readonly LublinChunkData[],
  byChunk: Map<string, StreetPropItem[]>,
  bollards: (BollardRef & { district: string; from: string })[],
  stats: Omit<PropsStats, "mapped">,
  kerbRule?: KerbRuleContext,
): PropsOut => {
  const { perKind, perDistrict, perItem } = stats;
  const bands = crossingBands(chunks);
  // The rows along the kerbs of the centre (G-820), round everything placed: its lamps hold their chains.
  const rows = kerbRule ? addKerbRows(site, chunks, byChunk, bollards, bands, kerbRule, { perKind, perDistrict, perItem }) : null;
  const table = byChunk as Map<string, (StreetPropItem | undefined)[]>;
  // The footways' legs (G-1034) and the sidewalks', crossings' and bridges' (G-1056): no chain across one.
  const walks = walkLegs(chunks, kerbRule?.walks);
  for (const r of stringBollards(site, table, bollards, bands, (b) => b.from === KERB_ROWS_BARE, walks)) {
    perKind.bollard = perKind.bollard! - 1;
    perDistrict[r.district] = perDistrict[r.district]! - 1;
    perItem[r.from] = [perItem[r.from]![0], perItem[r.from]![1] - 1];
  }
  for (const [id, list] of table) byChunk.set(id, list.filter((i): i is StreetPropItem => i !== undefined));
  const mapped: Record<string, string> = {};
  for (const item of plan.items) if (MAPPED[item.kind]) mapped[item.kind] = MAPPED[item.kind]!.prop;
  const { skipped, outside, inBuilding, offRoad, onRoad, merged, crowded, offBoard, onBoard } = stats;
  return { byChunk, stats: { perKind, perDistrict, skipped, mapped, outside, inBuilding, offRoad, onRoad, merged, crowded, offBoard, onBoard, perItem, ...(rows ? { kerbRows: rows } : {}) } };
};
