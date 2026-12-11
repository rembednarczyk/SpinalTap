import { FIGURE_HOSTS, FIGURE_REACH, SITE_CABIN, SpatialHash, type StreetPropItem, type Vec3, figureLayout, siteCabinStacked, isSitting, seatAt, segmentDistance } from "@seki/core";
import { TERRITORY_ACTORS } from "./territory-groups";
import type { ActorDef, Rect, StaticProp } from "./builders";
import { DISTRICT_M0_ACTORS } from "./district-m0";
import { KANAL_ACTORS } from "./district-kanal";
import { ALCHEMIA_MARKET_ACTORS } from "./alchemia/market";
import { GAME_SCENES } from "./game-scenes";
import { SELLER_ACTORS } from "./alchemia/sellers";
import { CASTLE_ACT3_ACTORS } from "./castle-act3";
import { FAITHFUL_ACTORS } from "./faithful-hologram";
import { FRONT_FOOTPRINTS, L2_SLABS } from "./alchemia/front";
import { ARCADE_FRONT } from "./alchemia/arcade-front";
import { W3_ACTORS } from "./tessen-w3";
import { METRO_FOOTPRINTS } from "./metro";
import { CLEARED_BUILDINGS, HAND_PASSAGES, MAP_CHUNKS, PASSAGES, PASSAGE_OVERHANG, mapPassagesOf } from "./lublin/sites";
import type { PassageSite } from "./lublin/gate-passages";
import { MAP_REACH } from "./lublin/map-chunks";
import { chunksNearPoint, perChunk } from "./lublin/chunk-reach";
import type { LublinChunkData } from "./lublin/types";
import { inBuilding, spotAnchor } from "./lublin/places";
import { ACTOR_SPOT_SHIFT } from "./actor-reach.generated";
import { groundY } from "./lublin/terrain";
import { LUBLIN_STREET_PROPS } from "./lublin";
import { anchors, bollardChains, chainSegments, distanceToPiece, dropChains, furnitureRadius } from "./lublin/furniture";
import { DRINKER_SITES, drinkerWay } from "./contract-plans";
import { lazy, lazyArray, lazyRecord } from "./lazy";

/**
 * What stands on the game's streets besides the game's own content (ADR-0050): the map's
 * furniture that keeps clear of the set pieces, the game's blocks and characters and the ways
 * the content walks straight, and the test other street things (parked cars) use for the same.
 */

const distanceToRect = (x: number, z: number, r: Rect): number => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

/** What the game adds to the map, in the order its entity ids are reserved; on first use (ADR-0115 B3b3b), as its parts read the map. */
export const GAME_PROPS: readonly StaticProp[] = lazyArray(() => GAME_SCENES.flatMap((s) => s.props));
// The gangs' groups (ADR-0091 stage 4) last, so the ids of the actors before them stay; Alchemia's sellers (ADR-0101) after them.
// The side jobs' people (ADR-0108) before the sellers, who stay last (none of them shares a chunk with the sellers).
export const GAME_ACTORS: readonly ActorDef[] = [
  ...DISTRICT_M0_ACTORS,
  ...KANAL_ACTORS,
  ...ALCHEMIA_MARKET_ACTORS,
  ...W3_ACTORS,
  ...TERRITORY_ACTORS,
  ...CASTLE_ACT3_ACTORS,
  ...FAITHFUL_ACTORS,
  ...SELLER_ACTORS,
];

/** A set piece's or a game block's clearance from the map's furniture (m). */
const FURNITURE_CLEARANCE = 1.2;

/** A block whose top lies more than this under the ground is buried (W-3's culvert under the terrace): it clears nothing on the surface. */
const BURIED = 0.3;

/** A scene's blocks on the surface, by their footprints (in its site, `game-scenes.ts`). */
const blocksOf = (props: readonly StaticProp[]): Rect[] =>
  props.flatMap((p) =>
    p.view.kind === "block" && p.center.y + p.view.size.y / 2 >= groundY(p.center.x, p.center.z) - BURIED
      ? [{ minX: p.center.x - p.view.size.x / 2, maxX: p.center.x + p.view.size.x / 2, minZ: p.center.z - p.view.size.z / 2, maxZ: p.center.z + p.view.size.z / 2 }]
      : [],
  );
/** The footprints kept clear that stand on no scene's props: the metro's pavilions and Alchemia's front, known from the plan alone. */
const planBlocks = (): readonly Rect[] => [...METRO_FOOTPRINTS, ...FRONT_FOOTPRINTS];

type Pt = { readonly x: number; readonly z: number };

/** Plac Łokietka on foot: from the deptak across the square to the mouth of Brama Krakowska (ADR-0045). */
const GATE_WALK: readonly Pt[] = [
  { x: 400, z: -97 },
  { x: 440, z: -100 },
  { x: 447, z: -95 },
  { x: 457, z: -95.6 },
];

/** From Brama Grodzka down Zamkowa, across Plac Zamkowy's car park to aleja Tysiąclecia, where the market stood until ADR-0063 moved it to Alchemia (ADR-0045). */
const CASTLE_WALK: readonly Pt[] = [
  { x: 730, z: 155 },
  { x: 739, z: 174 },
  { x: 725, z: 193 },
  { x: 720, z: 203 },
  { x: 720, z: 267 },
  { x: 737, z: 286 },
  { x: 741, z: 327 },
];

type Way = readonly [Pt, Pt];
/** A passage's line as a way kept clear. */
const passageWay = (p: PassageSite): Way => [p.from, p.to];
/** The night drinker's ways to the bar, from the plan. */
const drinkerWays = (): Way[] =>
  DRINKER_SITES.flatMap((site) => {
    const way = drinkerWay(site) ?? [];
    return way.slice(1).map((p, k) => [way[k] as Pt, p] as const);
  });
/** The walks by hand: from the deptak across Plac Łokietka into Brama Krakowska, from Brama Grodzka to aleja Tysiąclecia. */
const handWalks = (): Way[] => [...GATE_WALK.slice(1).map((p, k) => [GATE_WALK[k] as Pt, p] as const), ...CASTLE_WALK.slice(1).map((p, k) => [CASTLE_WALK[k] as Pt, p] as const)];

/** Ways the content walks in straight lines (the night drinker's to the bar, the gates' passages): no furniture on them. The whole city's, for the tests. */
const keepClear = (): readonly Way[] => [...drinkerWays(), ...PASSAGES.map(passageWay), ...handWalks()];

/**
 * The chunks whose map passages may come within `r` of a point (ADR-0115 B3c2b): a passage's corridor lies within
 * `PASSAGE_OVERHANG` of its chunk's bounds (tested), so a place reads the passages of the chunks round it alone.
 */
const passageChunks = chunksNearPoint(MAP_REACH, PASSAGE_OVERHANG, 4);

/** Does a thing of radius `r` at (x, z) reach into the passage `p`: within half its width (and 0.3 m) of its axis, between its ends? */
const intoPassage = (p: PassageSite, x: number, z: number, r: number): boolean => {
  const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
  const [ux, uz] = [(p.to.x - p.from.x) / len, (p.to.z - p.from.z) / len];
  const s = (x - p.from.x) * ux + (z - p.from.z) * uz;
  const off = (x - p.from.x) * uz - (z - p.from.z) * ux;
  return s >= 0 && s <= len && Math.abs(off) < p.width / 2 + r + 0.3;
};

/**
 * Does a thing of radius `r` at (x, z), under a building, reach into a passage through it: within
 * half the passage's width (and 0.3 m) of its axis? The OSM way through a gate need not be the
 * passage's axis (Brama Grodzka, G-136), so the wall lanterns under the vault go by the passage.
 */
const inPassage = (x: number, z: number, r: number): boolean =>
  inBuilding(x, z) && (HAND_PASSAGES.some((p) => intoPassage(p, x, z, r)) || passageChunks(x, z, r).some((c) => mapPassagesOf(c).some((p) => intoPassage(p, x, z, r))));

/** Edge of a cell of `clearGrids` (m). */
const CLEAR_CELL = 16;

const rectGrid = (list: readonly Rect[]): SpatialHash<Rect> => {
  const grid = new SpatialHash<Rect>(CLEAR_CELL);
  for (const r of list) grid.insert(r, r.minX, r.minZ, r.maxX, r.maxZ);
  return grid;
};
const wayGrid = (list: readonly Way[]): SpatialHash<Way> => {
  const grid = new SpatialHash<Way>(CLEAR_CELL);
  for (const w of list) grid.insert(w, Math.min(w[0].x, w[1].x), Math.min(w[0].z, w[1].z), Math.max(w[0].x, w[1].x), Math.max(w[0].z, w[1].z));
  return grid;
};

/**
 * What `clearOfGame` keeps clear of that the plan knows without the map's chunks, by their boxes in 16 m cells: the
 * Spatial Partition of "Game Programming Patterns" (`SpatialHash`), built on first use (Lazy Load, ADR-0114 E1b). A
 * thing nearer than `d` to a box lies in its box grown by `d`, so the query of the square `d` round the point visits
 * every one the scan over all of them would find: the same answer from the few near it. The scenes' blocks and the
 * map's passages are kept by scene and by chunk (ADR-0115 B3c2b): `sceneBlocks`, `passageChunks`.
 */
const clearGrids = lazy(() => {
  // A character is filed by the point its place was asked for (`spotAnchor`, ADR-0115 B3c6d1b), which reads nothing of
  // the map: its place, off the walls and on the terrain, lies within `ACTOR_SPOT_SHIFT` of it along either axis
  // (baked), so a query grown by that finds each one the exact test keeps, and computes the places near the point alone.
  const actors = new SpatialHash<Vec3>(CLEAR_CELL);
  for (const a of GAME_ACTORS) {
    const at = spotAnchor(a.spawn.position);
    actors.insertPoint(a.spawn.position, at.x, at.z);
  }
  return { cleared: rectGrid(CLEARED_BUILDINGS), blocks: rectGrid(planBlocks()), actors, ways: wayGrid([...drinkerWays(), ...HAND_PASSAGES.map(passageWay), ...handWalks()]) };
});
/** A scene's blocks in a grid, made the first time a thing near its site asks (its props on their terrain). */
const sceneBlocks = GAME_SCENES.map((s) => lazy(() => rectGrid(blocksOf(s.props))));
/** A chunk's map passages' lines in a grid, made the first time a thing near it asks. */
const passageWays = perChunk((c: LublinChunkData) => wayGrid(mapPassagesOf(c).map(passageWay)));

/** What `nearGame` keeps clear of, as lists over the whole city: the full scan the tests hold its grids to. */
export const gameClearance = lazy(() => ({
  cleared: CLEARED_BUILDINGS as readonly Rect[],
  blocks: [...GAME_SCENES.flatMap((s) => blocksOf(s.props)), ...planBlocks()] as readonly Rect[],
  actors: GAME_ACTORS.map((a): Pt => a.spawn.position),
  ways: keepClear(),
}));

/** How near `nearGame` lets a thing of radius `r` come, `pad` more: to a cleared building, to a block or character, to a way. */
export const gameReach = (r: number, pad: number): { readonly cleared: number; readonly near: number; readonly way: number } => ({
  cleared: 2 + pad,
  near: FURNITURE_CLEARANCE + pad,
  way: r + 0.7,
});

/** Is a rectangle of `grid` nearer than `d` to (x, z)? */
const nearRect = (grid: SpatialHash<Rect>, x: number, z: number, d: number): boolean => grid.some(x - d, z - d, x + d, z + d, (b) => distanceToRect(x, z, b) < d);

/** Is a thing of radius `r` at (x, z) within `gameReach` of a cleared building, a game block or character, or a way kept clear? */
export const nearGame = (x: number, z: number, r: number, pad = 0): boolean => {
  const { cleared, blocks, actors, ways } = clearGrids();
  const { cleared: off, near, way } = gameReach(r, pad);
  const onWay = ([a, b]: Way): boolean => segmentDistance(x, z, a.x, a.z, b.x, b.z) < way;
  return (
    nearRect(cleared, x, z, off) ||
    nearRect(blocks, x, z, near) ||
    // A block nearer than `near` lies in its scene's site, so the site is nearer too.
    GAME_SCENES.some((s, i) => distanceToRect(x, z, s.site) < near && nearRect(sceneBlocks[i]!(), x, z, near)) ||
    actors.some(x - near - ACTOR_SPOT_SHIFT, z - near - ACTOR_SPOT_SHIFT, x + near + ACTOR_SPOT_SHIFT, z + near + ACTOR_SPOT_SHIFT, (a) => Math.hypot(a.x - x, a.z - z) < near) ||
    ways.some(x - way, z - way, x + way, z + way, onWay) ||
    passageChunks(x, z, way).some((c) => passageWays(c).some(x - way, z - way, x + way, z + way, onWay))
  );
};

/**
 * The game's characters' places that may lie within `d` of (x, z) along either axis (ADR-0115 B3c6d1c): those filed
 * within `ACTOR_SPOT_SHIFT` more of it (`clearGrids`), the places of the others not computed. More than these, never fewer.
 */
export const gameActorsNear = (x: number, z: number, d: number): readonly Vec3[] => {
  const r = d + ACTOR_SPOT_SHIFT;
  return clearGrids().actors.query(x - r, z - r, x + r, z + r);
};

/**
 * Does a thing of radius `r` at (x, z) stand clear of the ways the content walks straight, and
 * `pad` metres more than the furniture does of the game's set pieces, blocks and characters?
 */
export const clearOfGame = (x: number, z: number, r: number, pad = 0): boolean => !nearGame(x, z, r, pad) && !inPassage(x, z, r);

/** How far a stall's stock stands from it (ADR-0058 stage 3, `props-food.ts`: beside its canvas), at most. */
const STOCK_REACH = 2.6;

/** A lamp under Alchemia's L2 over the passage (B1): its head would touch the slab's underside, and the passage is lit from it. */
const underFront = (i: StreetPropItem): boolean => i.prop.startsWith("lamp") && [...L2_SLABS, ARCADE_FRONT].some((r) => i.x > r.minX && i.x < r.maxX && i.z > r.minZ && i.z < r.maxZ);

/** A chunk as the street's furniture reads it: its id and the rectangle its pieces stand in. */
export interface StreetChunk {
  readonly id: string;
  readonly bounds: Rect;
}

/** How far a chain's end looks for the post or pole holding it (m): `held`'s box. */
const HOLD_REACH = 1;

/** A street's pieces by chunk, each computed when first read, with what it reads of its neighbours. */
export interface ChunkStreetProps {
  /** The chunk's furniture, as `WORLD_STREET_PROPS` has it. */
  readonly propsOf: (id: string) => readonly StreetPropItem[];
  /** The chunks whose rectangle meets `box` grown by `reach`, in table order. */
  readonly chunksNear: (box: Rect, reach: number) => readonly string[];
  /** The chunks whose pieces have been tested against the game so far (for the tests: what one chunk costs). */
  readonly clearSoFar: () => readonly string[];
}

/**
 * The map's furniture by chunk (ADR-0115 point 7): a chunk's pieces from its own and the pieces of
 * the chunks within reach of its rectangle, to the bit what the pass over the whole map gives. Each
 * piece stands inside its chunk's rectangle (a test pins it), and each test across chunks is
 * bounded: a stall's stock within `STOCK_REACH`, a still figure's piece within `FIGURE_REACH`, a
 * chain's holder within `HOLD_REACH`. Pattern: Lazy Load (PoEAA) per chunk; the chunks by their
 * rectangles in core's `SpatialHash` (Spatial Partition), whose `query` keeps the table's order.
 */
export const chunkStreetProps = (chunks: readonly StreetChunk[], raw: Readonly<Record<string, readonly StreetPropItem[]>>): ChunkStreetProps => {
  const grid = new SpatialHash<string>(256);
  for (const c of chunks) grid.insert(c.id, c.bounds.minX, c.bounds.minZ, c.bounds.maxX, c.bounds.maxZ);
  const bounds = new Map(chunks.map((c) => [c.id, c.bounds]));
  const chunksNear = (b: Rect, reach: number): string[] => grid.query(b.minX - reach, b.minZ - reach, b.maxX + reach, b.maxZ + reach);
  const memo = <T>(compute: (id: string) => T): ((id: string) => T) => {
    const cache = new Map<string, T>();
    return (id) => {
      if (!cache.has(id)) cache.set(id, compute(id));
      return cache.get(id)!;
    };
  };
  const tested: string[] = [];
  /** The map's pieces clear of the game, before their stock is matched to the stalls kept. */
  const clearOf = memo((id) => {
    tested.push(id);
    return (raw[id] ?? []).filter((i) => clearOfGame(i.x, i.z, furnitureRadius(i)) && !underFront(i));
  });
  const keptOf = memo((id) => {
    const near = (reach: number) => chunksNear(bounds.get(id)!, reach).flatMap(clearOf);
    // A stall and its stock, a figure and its piece, may lie on two sides of a chunk's edge.
    const stalls = near(STOCK_REACH).filter((i) => i.prop === "market-stall");
    const hosts = near(FIGURE_REACH).filter((i) => FIGURE_HOSTS.has(i.prop));
    return clearOf(id)
      .filter((i) => withStall(stalls, i))
      .filter((i) => withHost(hosts, i))
      .map((i) => (i.prop === "door" || i.prop === "figure" ? i : { ...i, y: Math.round((groundY(i.x, i.z) + (i.prop === "site-cabin" && siteCabinStacked(i.variant) ? SITE_CABIN.height : 0)) * 100) / 100 }));
  });
  const propsOf = memo((id) => {
    // A chain's far end may lie past the chunk's edge: its holder is sought round the ends.
    const own = keptOf(id);
    const ends = own.flatMap((i) => chainSegments(i).map((c) => c.to));
    const b = bounds.get(id)!;
    const reach = { minX: Math.min(b.minX, ...ends.map((e) => e.x)), maxX: Math.max(b.maxX, ...ends.map((e) => e.x)), minZ: Math.min(b.minZ, ...ends.map((e) => e.z)), maxZ: Math.max(b.maxZ, ...ends.map((e) => e.z)) };
    const pieces = chunksNear(reach, HOLD_REACH).flatMap(keptOf);
    return own.map((i) => unhung(pieces, i));
  });
  return { propsOf, chunksNear, clearSoFar: () => [...tested] };
};

/** The stock whose stall gave way to the game goes with it: no pallet of a stall that is not there. */
const withStall = (stalls: readonly StreetPropItem[], i: StreetPropItem): boolean => i.prop !== "market-goods" || stalls.some((s) => Math.hypot(s.x - i.x, s.z - i.z) <= STOCK_REACH);

/**
 * A still figure goes with its furniture: a sitter with the piece whose seat it is on, one standing
 * with a piece it stands at within `FIGURE_REACH`. No one sits on a bench that is not there.
 */
const withHost = (hosts: readonly StreetPropItem[], i: StreetPropItem): boolean => {
  if (i.prop !== "figure") return true;
  const sitting = isSitting(figureLayout(i.variant).pose);
  return hosts.some((h) => Math.hypot(h.x - i.x, h.z - i.z) <= FIGURE_REACH && (!sitting || seatAt(h, i.x, i.z) !== null));
};

/** Is a chain ending at `to` held there by another post or a pole the game kept (G-032)? */
const held = (pieces: readonly StreetPropItem[], i: StreetPropItem, to: { x: number; z: number }): boolean =>
  pieces.some((o) => o !== i && Math.abs(o.x - to.x) < HOLD_REACH && Math.abs(o.z - to.z) < HOLD_REACH && (o.prop === "bollard" ? distanceToPiece(o, to.x, to.z) <= 0.2 : anchors(o, to)));

/** A bollard without the chains whose far end gave way to the game. */
const unhung = (pieces: readonly StreetPropItem[], i: StreetPropItem): StreetPropItem => {
  const loose = chainSegments(i).map((s) => !held(pieces, i, s.to));
  return loose.some(Boolean) ? dropChains(i, bollardChains(i).filter((_, k) => loose[k])) : i;
};

const STREET = lazy(() => chunkStreetProps(MAP_CHUNKS, LUBLIN_STREET_PROPS));

/**
 * The street furniture of the game's Lublin per chunk (ADR-0050): the map's pieces (ADR-0047)
 * that stand clear of the set pieces and the game's own blocks, on the shaped terrain. A door on a
 * facade (ADR-0058 stage 9) keeps the foot the import measured on the paving drawn under it: its
 * top was fitted to the facade's windows from there. So does a still figure (stage 8): a sitter
 * the foot of its seat's piece, one standing the paving at its feet, both measured on this terrain.
 * A building site's stacked container (ADR-0087) stands on the one under it. A bollard whose next
 * post of the row gave way to the game ends the row there, with no chain into the air. Each
 * chunk's computed when it is first read (ADR-0115, `chunkStreetProps`).
 */
export const WORLD_STREET_PROPS: Readonly<Record<string, readonly StreetPropItem[]>> = lazyRecord(
  MAP_CHUNKS.map((c) => c.id),
  (id) => STREET().propsOf(id),
);

/** The chunks whose rectangle meets `box` grown by `reach`, in table order (`streetPropsNear` chunk by chunk). */
export const streetChunksNear = (box: Rect, reach = 0): readonly string[] => STREET().chunksNear(box, reach);

/** The furniture by chunk a reader looks in: the game's (`GAME_STREET`), or a test's own chunks (`chunkStreetProps`). */
export type StreetSource = Pick<ChunkStreetProps, "propsOf" | "chunksNear">;

/** The game's: `WORLD_STREET_PROPS` and its chunks' lookup. */
export const GAME_STREET: StreetSource = { propsOf: (id) => WORLD_STREET_PROPS[id] ?? [], chunksNear: streetChunksNear };

/** The pieces of the chunks whose rectangle meets `box` grown by `reach`, chunk by chunk in table order. */
export const propsNear = (street: StreetSource, box: Rect, reach: number): StreetPropItem[] => street.chunksNear(box, reach).flatMap((id) => street.propsOf(id));

/**
 * The street furniture of the chunks whose rectangle meets `box` grown by `reach`, chunk by chunk in
 * table order: what a reader of one place takes instead of the whole city (ADR-0115). Filtered to
 * the place, it is what the whole city's pieces filtered to it give, in the same order.
 */
export const streetPropsNear = (box: Rect, reach = 0): StreetPropItem[] => propsNear(GAME_STREET, box, reach);
