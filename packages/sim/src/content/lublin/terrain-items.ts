import { type GroundDeck, deckOf } from "../../world/deck";
import { lazyArray } from "../lazy";
import { ALCHEMIA_RAMPS } from "../alchemia/terraces";
import { flightTopRampsOf } from "./abutments";
import { type Box, boxOfPairs, boxesMeet, firstToList, perChunk } from "./chunk-reach";
import { TileMemo, ownChunk } from "./tile-memo";
import { MAP_CHUNKS, MAP_REACH, rawHeight } from "./map-chunks";
import { type Ramp, flightRampsOf, stepRampsOf } from "./shape";
import type { StepBand } from "./step-bands";
import { type SteepWay, steepWayOf } from "./steep-ways";
import { TERRAIN_BAKE } from "./terrain-bake.generated";
import type { LublinChunkData, LublinStreetData } from "./types";

/**
 * The map's items the terrain is shaped by (ADR-0045), per chunk (ADR-0115 B3b): the steps'
 * ramps, the bridges' decks and the ramps at their abutments, the flights' ramps and the steep
 * ways, each taken from the chunk listing it first in the table, so a chunk's terrain gathers
 * them from the chunks near it alone, in the order of the lists over the whole map. Pattern:
 * memoisation by the inputs a result depends on, as a build system's targets (Make, Bazel): a
 * grid reads the items near it of the chunks within `ITEM_REACH`, each item the map round its own
 * box, and nothing else. What an item would read farther, the decks with their heights and the
 * ramps at their abutments, is baked with the chunk listing it first (`terrain-bake.generated.ts`,
 * ADR-0115 B3c6d1e).
 */

/**
 * How far past a chunk's bounds the items listed in it may lie (m): the import lists a flight of
 * steps whole in every chunk it reaches (4 m past one at most), the decks, streets and steep
 * ways inside the chunk's bounds (tested on the map). Two chunks listing one item lie within twice
 * this of each other.
 */
export const LISTED_OVERHANG = 6;
/**
 * How far past its chunk's bounds a ramp of its items may change the terrain (m): its band and
 * blend past the item (a flight's top ramp 4 m, an abutment's to the deck's width and 2.5 m
 * past its end), with a margin. Only the grids it reaches need it, so the margin only has to be enough.
 */
export const ITEM_REACH = 32;
/** How far round a chunk its decks' abutments were read the decks and the flights by, when they were baked (m): an abutment's end the flights by its sides, a flight's top the deck under it. */
export const CONTEXT = 64;

/** An item the import lists in each chunk it reaches. */
interface Listed {
  readonly id: string;
  readonly line: readonly number[];
}

/**
 * Something of an item listed in a chunk, computed once, the first time it is asked for; nothing kept when it fails.
 * Made of the chunk, whose `CONTENT_REACH` row holds the chunks round the item it reads: gone with the chunk's content
 * (ADR-0115 B3c8b), computed afresh once it is back.
 */
const perItem = <T extends object, R>(compute: (c: LublinChunkData, t: T) => R): ((c: LublinChunkData, t: T) => R) => {
  const cache = new TileMemo<T, { readonly value: R }>();
  return (c, t) => {
    let known = cache.get(t);
    if (!known) {
      known = { value: compute(c, t) };
      cache.set(t, known, ownChunk(c.id));
    }
    return known.value;
  };
};

/**
 * A chunk's items it lists first in the table, each once (`seen` over the whole map's pass): all of
 * them, or those whose boxes come within `r` of a box. Whether a chunk before it lists an item is
 * asked of the chunks round the item (`firstToList`), so the items near a chunk read the chunks near it.
 */
const owned = <T extends Listed>(listed: (c: LublinChunkData) => readonly T[] | undefined) => {
  const first = perItem((c: LublinChunkData, t: T) => firstToList(MAP_REACH, c, boxOfPairs(t.line), LISTED_OVERHANG, (k) => (listed(k) ?? []).some((o) => o.id === t.id)));
  const pick = (c: LublinChunkData, keep: (t: T) => boolean): readonly T[] => {
    const seen = new Set<string>();
    return (listed(c) ?? []).filter((t) => !seen.has(t.id) && seen.add(t.id) && keep(t) && first(c, t));
  };
  return { all: perChunk((c) => pick(c, () => true)), near: (c: LublinChunkData, box: Box, r: number) => pick(c, (t) => boxesMeet(boxOfPairs(t.line), box, r)) };
};

const flights = owned((c) => c.flights);
/** A chunk's flights of steps, those it lists first. */
export const ownFlights = flights.all;
/** A chunk's flights of steps it lists first whose lines come within `r` of a box. */
export const ownFlightsNear = flights.near;
/** A chunk's bridges' decks (`mapDecks`), those it lists first, each once, on the map's terrain: baked with it (B3c6d1e). */
const ownDecks = perChunk((c): readonly GroundDeck[] => (TERRAIN_BAKE.decks[c.id] ?? []).map(([outline, axis, ya, yb]) => deckOf(outline, axis, ya, yb)));

/** The baked decks' heights by their outlines, as `mapDecks` keys them. */
let heightsByOutline: Map<string, readonly [number, number]> | undefined;
/**
 * The map's terrain at the ends of a bridge's piece's axis (`makeDeck` with `rawHeight`), baked with the chunk listing
 * it first (B3c6d1e): what every chunk listing the piece takes, not the terrain of the chunks the axis ends in. A piece
 * the table does not hold fails naming the fix.
 */
export const deckHeights = (outline: readonly number[]): readonly [number, number] => {
  heightsByOutline ??= new Map(Object.values(TERRAIN_BAKE.decks).flatMap((ds) => ds.map(([o, , ya, yb]) => [o.join(","), [ya, yb] as const])));
  const at = heightsByOutline.get(outline.join(","));
  if (!at) throw new Error(`a bridge's piece at ${outline[0]}, ${outline[1]} is not in the baked terrain: \`pnpm map:bake\` writes it again`);
  return at;
};

/** The map's decks near a box, in the order `mapDecks` lists them over the whole map. */
export const decksNear = (box: Box, reach = CONTEXT): readonly GroundDeck[] => MAP_REACH.near(box, reach + LISTED_OVERHANG).flatMap(ownDecks);

/** A named flight's ramps (a chunk's `streets` of the kind `steps`, `stepRamps`). */
const stepsOf = perItem((_c, s: LublinStreetData) => stepRampsOf(s.line, 3, 1.5, rawHeight));
const isSteps = (s: LublinStreetData): boolean => s.kind === "steps";
const steps = perChunk((c) => c.streets.filter(isSteps).flatMap((s) => stepsOf(c, s)));
/** The abutments' ramps of a chunk's decks (`deckEndRamps` among the decks and flights near them), baked with it (B3c6d1e). */
const abutments = perChunk((c): readonly Ramp[] =>
  (TERRAIN_BAKE.abutments[c.id] ?? []).map(([ax, az, bx, bz, ya, yb, width, blend]) => ({ a: { x: ax, z: az }, b: { x: bx, z: bz }, ya, yb, width, blend, square: true })),
);
const flightTopOf = perItem((c, f: Listed) => flightTopRampsOf([f], decksNear(c.bounds), rawHeight));
const flightRampOf = perItem((_c, f: Listed) => flightRampsOf([f], rawHeight));
/** A chunk's flights' ramps (`FLIGHT_RAMPS` in the table's order), of the flights it lists first: within `LISTED_OVERHANG` of its bounds. */
export const chunkFlightRamps = perChunk((c) => ownFlights(c).flatMap((f) => flightRampOf(c, f)));
const steep = owned((c) => c.steepWays);
const wayOf = perItem((_c, w: Listed) => steepWayOf(w));
const ways = perChunk((c): readonly SteepWay[] => steep.all(c).flatMap((w) => wayOf(c, w)));

const byHeight = (ramps: readonly Ramp[]): Ramp[] => [...ramps].sort((p, q) => p.ya - q.ya);

/**
 * The ramps of the map's items that may reach a box, in the order of `RAMPS`: the steps', the
 * abutments' (by their height, as over the whole map), the flights' tops', then Alchemia's. Of the
 * chunks within `ITEM_REACH` the items whose boxes come within it too (ADR-0115 B3c6d1e): the rest
 * change no point of the box, and their heights would read the map round them.
 */
export const rampsNear = (box: Box): Ramp[] => {
  const near = MAP_REACH.near(box, ITEM_REACH);
  const close = (s: LublinStreetData) => isSteps(s) && boxesMeet(boxOfPairs(s.line), box, ITEM_REACH);
  return [
    ...near.flatMap((c) => c.streets.filter(close).flatMap((s) => stepsOf(c, s))),
    ...byHeight(near.flatMap(abutments)),
    ...near.flatMap((c) => flights.near(c, box, ITEM_REACH).flatMap((f) => flightTopOf(c, f))),
    ...ALCHEMIA_RAMPS,
  ];
};
/** The flights' ramps that may reach a box, in the order of `FLIGHT_RAMPS`: of the flights near it, as `rampsNear`. */
export const flightRampsNear = (box: Box): Ramp[] => MAP_REACH.near(box, ITEM_REACH).flatMap((c) => flights.near(c, box, ITEM_REACH).flatMap((f) => flightRampOf(c, f)));
const pairs = (flat: readonly number[]) => Array.from({ length: flat.length >> 1 }, (_, i) => ({ x: flat[2 * i]!, z: flat[2 * i + 1]! }));
/** The flights the ground of a chunk is level across (G-2278), baked with it: their runs' ground reads the chunks they cross. */
export const stepBandsOf = (id: string): StepBand[] =>
  (TERRAIN_BAKE.steps[id] ?? []).map(([[ax, az, bx, bz], ys, rings, open]) => ({ a: { x: ax, z: az }, b: { x: bx, z: bz }, ys, rings: rings.map(pairs), open }));
/** The steep ways that meet a box, in the order of `STEEP_WAYS`. */
export const waysNear = (box: Box): readonly SteepWay[] => MAP_REACH.near(box, LISTED_OVERHANG).flatMap((c) => steep.near(c, box, 0).flatMap((w) => wayOf(c, w)));

/**
 * Even ramps along the steps of the map (ADR-0045), then the level ground before the bridges'
 * abutments (G-349) and up the top of a flight onto one's end (G-686), then Alchemia's ramps
 * beside the food hall from T0 to T1 (ADR-0074, T-208) and its stairs from T1 down to T2 (T-219),
 * laid over the pads. The whole map's, for its readers; the terrain takes a chunk's (`rampsNear`).
 */
export const RAMPS: readonly Ramp[] = lazyArray(() => [
  ...MAP_CHUNKS.flatMap(steps),
  ...byHeight(MAP_CHUNKS.flatMap(abutments)),
  ...MAP_CHUNKS.flatMap((c) => ownFlights(c).flatMap((f) => flightTopOf(c, f))),
  ...ALCHEMIA_RAMPS,
]);
/** Ramps along the flights the terrain climbs against their `incline` (G-236, T-131), laid last on a finer grid (`terrain.ts`). */
export const FLIGHT_RAMPS: readonly Ramp[] = lazyArray(() => MAP_CHUNKS.flatMap(chunkFlightRamps));
/** The stretches of the ways walked on foot too steep on the terrain (G-755), laid last at an even grade on the flights' finer grid (`terrain.ts`). */
export const STEEP_WAYS: readonly SteepWay[] = lazyArray(() => MAP_CHUNKS.flatMap(ways));

const side = (b: Box): number => Math.max(b.maxX - b.minX, b.maxZ - b.minZ);

/**
 * How far from a chunk's bounds lie the chunks whose content its shaped terrain reads, along either axis (m; ADR-0115
 * B3c6d1e, the curator's Z1), from the map's items: the chunks within `ITEM_REACH` list the items near it, and each item
 * whose box comes within `ITEM_REACH` reads the chunks round its box, its owner within `LISTED_OVERHANG` and the terrain
 * at its points; the steep ways within `WAY_REACH` (`chunk-terrain.ts`, less) likewise. So `ITEM_REACH` + the longest
 * side of an item's box (a flight, a named flight's street, a steep way) + `LISTED_OVERHANG`. The decks and their
 * abutments, the steep ways' heights and the points the decks and the seams move are baked with their chunks, so they
 * add nothing. A pass over every chunk's content: for the tests, not the game.
 */
export const terrainReach = (chunks: readonly LublinChunkData[]): number =>
  ITEM_REACH + LISTED_OVERHANG + Math.max(0, ...chunks.flatMap((c) => [...(c.flights ?? []), ...(c.steepWays ?? []), ...c.streets.filter(isSteps)].map((t) => side(boxOfPairs(t.line)))));
