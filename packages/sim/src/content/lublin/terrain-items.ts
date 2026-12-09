import { type GroundDeck, makeDeck } from "../../world/deck";
import { lazyArray } from "../lazy";
import { ALCHEMIA_RAMPS } from "../alchemia/terraces";
import { deckEndRamps, flightSegments, flightTopRampsOf } from "./abutments";
import { type Box, firstListing, perChunk } from "./chunk-reach";
import { MAP_CHUNKS, MAP_REACH, rawHeight } from "./map-chunks";
import { type Ramp, flightRampsOf, stepRamps } from "./shape";
import { type SteepWay, steepWays } from "./steep-ways";
import type { LublinChunkData } from "./types";

/**
 * The map's items the terrain is shaped by (ADR-0045), per chunk (ADR-0115 B3b): the steps'
 * ramps, the bridges' decks and the ramps at their abutments, the flights' ramps and the steep
 * ways, each taken from the chunk listing it first in the table, so a chunk's terrain gathers
 * them from the chunks near it alone, in the order of the lists over the whole map. Pattern:
 * memoisation by the inputs a result depends on, as a build system's targets (Make, Bazel): a
 * chunk's items read its own content and its neighbours' within `CONTEXT`, a grid's the items of
 * the chunks within `ITEM_REACH`, and nothing else.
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
/** How far round a chunk its items' own shaping reads the decks and the flights (m): an abutment's end the flights by its sides, a flight's top the deck under it. */
export const CONTEXT = 64;

/** A chunk's items it lists first in the table, each once (`seen` over the whole map's pass). */
const own = <T extends { readonly id: string }>(listed: (c: LublinChunkData) => readonly T[] | undefined) =>
  perChunk((c): readonly T[] => {
    const seen = new Set<string>();
    return (listed(c) ?? []).filter((item) => !seen.has(item.id) && seen.add(item.id) && firstListing(MAP_REACH, c, 2 * LISTED_OVERHANG, (k) => (listed(k) ?? []).some((o) => o.id === item.id)));
  });

/** A chunk's flights of steps, those it lists first. */
export const ownFlights = own((c) => c.flights);
/** A chunk's bridges' pieces, keyed by their outlines as `mapDecks` keys them. */
const ownDeckGround = own((c) => c.ground.filter((g) => g.deck).map((g) => ({ id: g.outline.join(","), g })));
/** A chunk's bridges' decks (`mapDecks`), those it lists first, each once, on the map's terrain. */
const ownDecks = perChunk((c): readonly GroundDeck[] => ownDeckGround(c).map(({ g }) => makeDeck(g.outline, g.deck!, rawHeight)));

/** The map's decks near a box, in the order `mapDecks` lists them over the whole map. */
export const decksNear = (box: Box, reach = CONTEXT): readonly GroundDeck[] => MAP_REACH.near(box, reach + LISTED_OVERHANG).flatMap(ownDecks);

const steps = perChunk((c) => stepRamps([c], 3, 1.5, rawHeight));
const abutments = perChunk((c) => deckEndRamps(ownDecks(c), decksNear(c.bounds), flightSegments(MAP_REACH.near(c.bounds, CONTEXT)), rawHeight));
const flightTops = perChunk((c) => flightTopRampsOf(ownFlights(c), decksNear(c.bounds), rawHeight));
/** A chunk's flights' ramps (`FLIGHT_RAMPS` in the table's order), of the flights it lists first: within `LISTED_OVERHANG` of its bounds. */
export const chunkFlightRamps = perChunk((c) => flightRampsOf(ownFlights(c), rawHeight));
const ways = perChunk((c): readonly SteepWay[] => steepWays([c]).filter((w) => firstListing(MAP_REACH, c, 2 * LISTED_OVERHANG, (k) => k !== c && (k.steepWays ?? []).some((o) => o.id === w.id))));

const byHeight = (ramps: readonly Ramp[]): Ramp[] => [...ramps].sort((p, q) => p.ya - q.ya);

/**
 * The ramps of the map's items that may reach a box, in the order of `RAMPS`: the steps', the
 * abutments' (by their height, as over the whole map), the flights' tops', then Alchemia's.
 */
export const rampsNear = (box: Box): Ramp[] => {
  const near = MAP_REACH.near(box, ITEM_REACH);
  return [...near.flatMap(steps), ...byHeight(near.flatMap(abutments)), ...near.flatMap(flightTops), ...ALCHEMIA_RAMPS];
};
/** The flights' ramps that may reach a box, in the order of `FLIGHT_RAMPS`. */
export const flightRampsNear = (box: Box): Ramp[] => MAP_REACH.near(box, ITEM_REACH).flatMap(chunkFlightRamps);
/** The steep ways that may lie in a box, in the order of `STEEP_WAYS`. */
export const waysNear = (box: Box): readonly SteepWay[] => MAP_REACH.near(box, LISTED_OVERHANG).flatMap(ways);

/**
 * Even ramps along the steps of the map (ADR-0045), then the level ground before the bridges'
 * abutments (G-349) and up the top of a flight onto one's end (G-686), then Alchemia's ramps
 * beside the food hall from T0 to T1 (ADR-0074, T-208) and its stairs from T1 down to T2 (T-219),
 * laid over the pads. The whole map's, for its readers; the terrain takes a chunk's (`rampsNear`).
 */
export const RAMPS: readonly Ramp[] = lazyArray(() => [...MAP_CHUNKS.flatMap(steps), ...byHeight(MAP_CHUNKS.flatMap(abutments)), ...MAP_CHUNKS.flatMap(flightTops), ...ALCHEMIA_RAMPS]);
/** Ramps along the flights the terrain climbs against their `incline` (G-236, T-131), laid last on a finer grid (`terrain.ts`). */
export const FLIGHT_RAMPS: readonly Ramp[] = lazyArray(() => MAP_CHUNKS.flatMap(chunkFlightRamps));
/** The stretches of the ways walked on foot too steep on the terrain (G-755), laid last at an even grade on the flights' finer grid (`terrain.ts`). */
export const STEEP_WAYS: readonly SteepWay[] = lazyArray(() => MAP_CHUNKS.flatMap(ways));

/**
 * How far from a chunk's bounds lie the chunks whose content its shaped terrain reads (m), the
 * map's tiles a chunk needs in memory (ADR-0115 B3b). The seams read the cells of the neighbours'
 * neighbours (`seams.ts`), a cell the grid shaped by the items within `ITEM_REACH`, their ramps the
 * decks within `CONTEXT` and the listings within twice `LISTED_OVERHANG`: on the map of 5.12 the
 * farthest is 693 m (two chunks across and the items' reach), with a margin. `terrain-tiles.test.ts`
 * checks it on the chunks reaching farthest.
 */
export const TERRAIN_RANGE = 720;
