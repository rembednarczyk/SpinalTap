import { FIGURE_HOSTS, FIGURE_REACH, SITE_CABIN, SpatialHash, type StreetPropItem, figureLayout, siteCabinStacked, isSitting, seatAt, segmentDistance } from "@seki/core";
import { TERRITORY_ACTORS } from "./territory-groups";
import type { ActorDef, Rect, StaticProp } from "./builders";
import { DISTRICT_M0_ACTORS, DISTRICT_M0_PROPS } from "./district-m0";
import { KANAL_ACTORS, KANAL_PROPS } from "./district-kanal";
import { ALCHEMIA_MARKET_ACTORS, ALCHEMIA_MARKET_PROPS } from "./alchemia/market";
import { SELLER_ACTORS } from "./alchemia/sellers";
import { CASTLE_ACT3_ACTORS } from "./castle-act3";
import { FAITHFUL_ACTORS } from "./faithful-hologram";
import { FRONT_FOOTPRINTS, L2_SLABS } from "./alchemia/front";
import { ARCADE_FRONT } from "./alchemia/arcade-front";
import { W3_ACTORS, W3_PROPS } from "./tessen-w3";
import { METRO_FOOTPRINTS } from "./metro";
import { CLEARED_BUILDINGS, MAP_CHUNKS, PASSAGES } from "./lublin/sites";
import { inBuilding } from "./lublin/places";
import { groundY } from "./lublin/terrain";
import { LUBLIN_STREET_PROPS } from "./lublin";
import { anchors, bollardChains, chainSegments, distanceToPiece, dropChains, furnitureRadius } from "./lublin/furniture";
import { DRINKER_SITES, drinkerWay } from "./contract-plans";
import { lazy } from "./lazy";

/**
 * What stands on the game's streets besides the game's own content (ADR-0050): the map's
 * furniture that keeps clear of the set pieces, the game's blocks and characters and the ways
 * the content walks straight, and the test other street things (parked cars) use for the same.
 */

const distanceToRect = (x: number, z: number, r: Rect): number => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

/** What the game adds to the map, in the order its entity ids are reserved. */
export const GAME_PROPS: readonly StaticProp[] = [...DISTRICT_M0_PROPS, ...KANAL_PROPS, ...ALCHEMIA_MARKET_PROPS, ...W3_PROPS];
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

const gameBlocks = (): readonly Rect[] =>
  GAME_PROPS.flatMap((p) =>
    p.view.kind === "block" && p.center.y + p.view.size.y / 2 >= groundY(p.center.x, p.center.z) - BURIED
      ? [{ minX: p.center.x - p.view.size.x / 2, maxX: p.center.x + p.view.size.x / 2, minZ: p.center.z - p.view.size.z / 2, maxZ: p.center.z + p.view.size.z / 2 }]
      : [],
  ).concat(METRO_FOOTPRINTS, FRONT_FOOTPRINTS);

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

/** Ways the content walks in straight lines (the night drinker's to the bar, the gates' passages): no furniture on them. */
const keepClear = (): readonly (readonly [Pt, Pt])[] => [
  ...DRINKER_SITES.flatMap((site) => {
    const way = drinkerWay(site) ?? [];
    return way.slice(1).map((p, k) => [way[k] as Pt, p] as const);
  }),
  ...PASSAGES.map((p) => [p.from, p.to] as const),
  // The way from the deptak across Plac Łokietka into Brama Krakowska.
  ...GATE_WALK.slice(1).map((p, k) => [GATE_WALK[k] as Pt, p] as const),
  ...CASTLE_WALK.slice(1).map((p, k) => [CASTLE_WALK[k] as Pt, p] as const),
];

/**
 * Does a thing of radius `r` at (x, z), under a building, reach into a passage through it: within
 * half the passage's width (and 0.3 m) of its axis? The OSM way through a gate need not be the
 * passage's axis (Brama Grodzka, G-136), so the wall lanterns under the vault go by the passage.
 */
const inPassage = (x: number, z: number, r: number): boolean =>
  inBuilding(x, z) &&
  PASSAGES.some((p) => {
    const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
    const [ux, uz] = [(p.to.x - p.from.x) / len, (p.to.z - p.from.z) / len];
    const s = (x - p.from.x) * ux + (z - p.from.z) * uz;
    const off = (x - p.from.x) * uz - (z - p.from.z) * ux;
    return s >= 0 && s <= len && Math.abs(off) < p.width / 2 + r + 0.3;
  });

/** Edge of a cell of `clearGrids` (m). */
const CLEAR_CELL = 16;

/**
 * What `clearOfGame` keeps clear of, by their boxes in 16 m cells: the Spatial Partition of "Game
 * Programming Patterns" (`SpatialHash`), built on first use (Lazy Load, ADR-0114 E1b). A thing
 * nearer than `d` to a box lies in its box grown by `d`, so the query of the square `d` round the
 * point visits every one the scan over all of them would find: the same answer from the few near it.
 */
const clearGrids = lazy(() => {
  const parts = gameClearance();
  const rects = (list: readonly Rect[]) => {
    const grid = new SpatialHash<Rect>(CLEAR_CELL);
    for (const r of list) grid.insert(r, r.minX, r.minZ, r.maxX, r.maxZ);
    return grid;
  };
  const actors = new SpatialHash<Pt>(CLEAR_CELL);
  for (const a of parts.actors) actors.insertPoint(a, a.x, a.z);
  const ways = new SpatialHash<readonly [Pt, Pt]>(CLEAR_CELL);
  for (const w of parts.ways) ways.insert(w, Math.min(w[0].x, w[1].x), Math.min(w[0].z, w[1].z), Math.max(w[0].x, w[1].x), Math.max(w[0].z, w[1].z));
  return { cleared: rects(parts.cleared), blocks: rects(parts.blocks), actors, ways };
});

/** What `nearGame` keeps clear of, as lists: the source of its grids, and the full scan the tests hold them to. */
export const gameClearance = lazy(() => ({
  cleared: CLEARED_BUILDINGS as readonly Rect[],
  blocks: gameBlocks(),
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
  return (
    nearRect(cleared, x, z, off) ||
    nearRect(blocks, x, z, near) ||
    actors.some(x - near, z - near, x + near, z + near, (a) => Math.hypot(a.x - x, a.z - z) < near) ||
    ways.some(x - way, z - way, x + way, z + way, ([a, b]) => segmentDistance(x, z, a.x, a.z, b.x, b.z) < way)
  );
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

/** The map's pieces clear of the game, before their stock is matched to the stalls kept. */
const clear: Readonly<Record<string, readonly StreetPropItem[]>> = Object.fromEntries(
  MAP_CHUNKS.map((c) => [c.id, (LUBLIN_STREET_PROPS[c.id] ?? []).filter((i) => clearOfGame(i.x, i.z, furnitureRadius(i)) && !underFront(i))]),
);

/** Every stall the game kept, of all chunks: a stall and its stock may lie on two sides of a chunk's edge. */
const keptStalls = Object.values(clear)
  .flat()
  .filter((i) => i.prop === "market-stall");

/** The stock whose stall gave way to the game goes with it: no pallet of a stall that is not there. */
const withStall = (i: StreetPropItem): boolean => i.prop !== "market-goods" || keptStalls.some((s) => Math.hypot(s.x - i.x, s.z - i.z) <= STOCK_REACH);

/** Every piece the still crowd keeps to that the game kept (ADR-0058 stage 8), of all chunks. */
const keptHosts = Object.values(clear)
  .flat()
  .filter((i) => FIGURE_HOSTS.has(i.prop));

/**
 * A still figure goes with its furniture: a sitter with the piece whose seat it is on, one standing
 * with a piece it stands at within `FIGURE_REACH`. No one sits on a bench that is not there.
 */
const withHost = (i: StreetPropItem): boolean => {
  if (i.prop !== "figure") return true;
  const sitting = isSitting(figureLayout(i.variant).pose);
  return keptHosts.some((h) => Math.hypot(h.x - i.x, h.z - i.z) <= FIGURE_REACH && (!sitting || seatAt(h, i.x, i.z) !== null));
};

/**
 * The map's pieces clear of the game, on the shaped terrain. A door on a facade (ADR-0058 stage 9)
 * keeps the foot the import measured on the paving drawn under it: its top was fitted to the
 * facade's windows from there. So does a still figure (stage 8): a sitter the foot of its seat's
 * piece, one standing the paving at its feet, both measured on this terrain. A building site's stacked
 * container (ADR-0087) stands on the one under it.
 */
const kept: Readonly<Record<string, readonly StreetPropItem[]>> = Object.fromEntries(
  Object.entries(clear).map(([id, items]) => [
    id,
    items
      .filter(withStall)
      .filter(withHost)
      .map((i) => (i.prop === "door" || i.prop === "figure" ? i : { ...i, y: Math.round((groundY(i.x, i.z) + (i.prop === "site-cabin" && siteCabinStacked(i.variant) ? SITE_CABIN.height : 0)) * 100) / 100 })),
  ]),
);

const keptPieces = Object.values(kept).flat();

/** Is a chain ending at `to` held there by another post or a pole the game kept (G-032)? */
const held = (i: StreetPropItem, to: { x: number; z: number }): boolean =>
  keptPieces.some((o) => o !== i && Math.abs(o.x - to.x) < 1 && Math.abs(o.z - to.z) < 1 && (o.prop === "bollard" ? distanceToPiece(o, to.x, to.z) <= 0.2 : anchors(o, to)));

/** A bollard without the chains whose far end gave way to the game. */
const unhung = (i: StreetPropItem): StreetPropItem => {
  const loose = chainSegments(i).map((s) => !held(i, s.to));
  return loose.some(Boolean) ? dropChains(i, bollardChains(i).filter((_, k) => loose[k])) : i;
};

/**
 * The street furniture of the game's Lublin per chunk (ADR-0050): the map's pieces (ADR-0047)
 * that stand clear of the set pieces and the game's own blocks, on the shaped terrain. A bollard
 * whose next post of the row gave way to the game ends the row there, with no chain into the air.
 */
export const WORLD_STREET_PROPS: Readonly<Record<string, readonly StreetPropItem[]>> = Object.fromEntries(
  Object.entries(kept).map(([id, items]) => [id, items.map(unhung)]),
);

