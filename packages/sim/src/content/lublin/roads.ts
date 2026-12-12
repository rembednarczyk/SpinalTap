import { lazy, lazyArray } from "../lazy";
import { type Box, chunkReach, perChunk } from "./chunk-reach";
import { TileMemo } from "./tile-memo";
import { MAP_CHUNKS } from "./map-chunks";
import { LUBLIN_MAP_CHUNKS } from "./map-table";
import { JOIN, type Placed, type Pt, type RoadChain, type StreetUse, byPlace, chainsOfGroups, groupsOf, piecesOf, placedChains } from "./road-chains";
import type { LublinChunkData, LublinMapChunkData } from "./types";

export { type Pt, type Reach, type RoadChain, type StreetUse, chainRefs, polylineLength } from "./road-chains";

/**
 * The map's streets as whole ways for the traffic (ADR-0050): the clipped OSM pieces of each
 * chunk joined back into polylines by name (`road-chains.ts`), and the paved surfaces under them,
 * so a lane can keep to the carriageway and a parked car to the kerb. Pure functions of the generated data.
 */

/** A chunk's pieces of the streets that carry traffic, in its streets' order. */
const ownPieces = perChunk(piecesOf);
/** A chunk's pieces of the streets that carry traffic, what the chains are joined from: the scan checks each lies on one (`chain-piece-uncovered`). */
export const trafficPiecesOf = (c: LublinChunkData): readonly { readonly name: string; readonly use: StreetUse; readonly pts: readonly Pt[] }[] => ownPieces(c);

/** The streets of a city of chunks, street by street (ADR-0115 B3b2). */
export interface StreetChains {
  /** Every chain, in the order of their first pieces (the table's, then each chunk's). */
  all(): RoadChain[];
  /** The chains of the streets a chunk lists, whole, in that order: the same objects for every chunk. */
  of(c: LublinChunkData): readonly RoadChain[];
  /** The chains of the streets any of the chunks lists (a map tile's, ADR-0115 B3c4), whole, each once, in that order. */
  among(cs: readonly LublinChunkData[]): RoadChain[];
  /** The chains of the streets listed by the chunks whose bounds come within `reach` of the box, in that order. */
  near(box: Box, reach: number): RoadChain[];
  /** The chunks a street named `name` is made of, in the table's order: the content its chains read. */
  reach(name: string): readonly LublinChunkData[];
  /**
   * The chunks `near` reads (ADR-0115 B3c8b): those it looks at round the box and the chunks of every street they list,
   * a street without a chain too (v1669), what a value made of its chains is made of.
   */
  reads(box: Box, reach: number): LublinChunkData[];
}

/**
 * The streets of `chunks` (the table, in its order), street by street, each made when first asked
 * for from the chunks listing its name in the tiles' `map` layer (`layer`, which the game holds
 * for the whole city, ADR-0115 B3a): the whole street, so a chain takes the lanes of most of its
 * length and joins across every seam, and a city with only some tiles in memory gives the points,
 * ends, lanes and way of the whole map's, or fails out loud. The layer names no street without a
 * name, so such a street reads every chunk (none today, tested).
 *
 * A chain's points lie in the bounds of chunks listing its street, or within `JOIN` of them where
 * two pieces join, so `near` with a box and a reach finds every chain with a point that close.
 */
export const streetChainsOf = (chunks: readonly LublinChunkData[], layer: readonly LublinMapChunkData[]): StreetChains => {
  const order = new Map(chunks.map((c, i) => [c.id, i]));
  const named = lazy(() => {
    const out = new Map<string, number[]>();
    for (const m of layer) {
      const at = order.get(m.id);
      if (at === undefined) throw new Error(`map layer: chunk ${m.id} names streets, but the city's table has no such chunk`);
      for (const s of m.streets) {
        const list = out.get(s.name) ?? [];
        if (!list.includes(at)) list.push(at);
        out.set(s.name, list);
      }
    }
    for (const list of out.values()) list.sort((a, b) => a - b);
    return out;
  });
  const reachOf = (name: string): readonly (readonly [LublinChunkData, number])[] =>
    (name ? (named().get(name) ?? []) : chunks.map((_, i) => i)).map((i) => [chunks[i]!, i] as const);
  /**
   * Each street, made of the chunks listing its name: gone once one of them is no longer held (ADR-0115 B3c8b), joined
   * afresh once they are back. A chunk's chains likewise, made of its streets' chunks.
   */
  const streets = new TileMemo<string, readonly Placed[]>();
  const street = (name: string): readonly Placed[] => {
    let found = streets.get(name);
    if (!found) {
      const reach = reachOf(name);
      found = chainsOfGroups(groupsOf(reach, ownPieces, name));
      streets.set(name, found, reach.map(([c]) => c));
    }
    return found;
  };
  /**
   * The names of a chunk's streets, each checked to have the chunk in its reach: a piece the layer does not name in its
   * chunk (an entry missing or out of date) would leave the street's chains cut short without a word (the reviews of #1406).
   */
  const namesOf = (c: LublinChunkData): string[] =>
    ownPieces(c).map((p) => {
      if (p.name && !(named().get(p.name) ?? []).includes(order.get(c.id)!)) throw new Error(`street ${p.name}: chunk ${c.id} has a piece of it, but the map layer does not name it there`);
      return p.name;
    });
  const ofChunks = (cs: readonly LublinChunkData[]): RoadChain[] =>
    [...new Set(cs.flatMap(namesOf))]
      .flatMap(street)
      .sort(byPlace)
      .map((p) => p.chain);
  const own = new TileMemo<LublinChunkData, readonly RoadChain[]>();
  const index = chunkReach(chunks);
  /** The chunks of the streets the chunks list, each street's whole (one without a chain too, v1669). */
  const streetsOf = (cs: readonly LublinChunkData[]): LublinChunkData[] => [...new Set(cs.flatMap(namesOf))].flatMap((n) => reachOf(n).map(([c]) => c));
  return {
    all: () => ofChunks(chunks),
    of: (c) => {
      let found = own.get(c);
      if (!found) {
        found = ofChunks([c]);
        own.set(c, found, [...new Set([c, ...streetsOf([c])])]);
      }
      return found;
    },
    among: ofChunks,
    near: (box, reach) => ofChunks(index.near(box, reach + JOIN)),
    reach: (name) => reachOf(name).map(([c]) => c),
    reads: (box, reach) => {
      const near = index.near(box, reach + JOIN);
      return [...new Set([...near, ...streetsOf(near)])];
    },
  };
};

/**
 * The pass over the whole map at once, as before the chains per street (ADR-0115 B3b2): the chains
 * of all the streets of `chunks` in the order of their first pieces. What `ROAD_CHAINS` and the
 * chains per chunk are tested against.
 */
export const wholeMapChains = (chunks: readonly LublinChunkData[] = MAP_CHUNKS): RoadChain[] => placedChains(chunks).map((p) => p.chain);

/** The map's streets, street by street. */
export const STREET_CHAINS: StreetChains = streetChainsOf(MAP_CHUNKS, LUBLIN_MAP_CHUNKS);

/** Every street of the map that carries traffic, as whole polylines, in the order of their first pieces; computed on first use. */
export const ROAD_CHAINS: readonly RoadChain[] = lazyArray(() => STREET_CHAINS.all());

/** The chains of the streets a chunk lists, whole, in `ROAD_CHAINS`' order. */
export const chainsOf = (c: LublinChunkData): readonly RoadChain[] => STREET_CHAINS.of(c);

/** The chains of the streets any of the chunks lists, whole, each once, in `ROAD_CHAINS`' order. */
export const chainsAmong = (cs: readonly LublinChunkData[]): RoadChain[] => STREET_CHAINS.among(cs);

/** The chains with a point within `reach` of the box (and maybe a few more), in `ROAD_CHAINS`' order. */
export const chainsNear = (box: Box, reach: number): RoadChain[] => STREET_CHAINS.near(box, reach);

/**
 * The chunks `chainsNear` reads (ADR-0115 B3c8b): those whose streets it looks at round the box, and the chunks of each
 * street they list, one without a chain too (v1669), what a value made of its chains is made of.
 */
export const chainsNearReads = (box: Box, reach: number): LublinChunkData[] => STREET_CHAINS.reads(box, reach);

export { CARRIAGEWAY, onRoad, surfaceLiftAt, surfaceLiftIn, surfacesAt, waterSurfaceAt } from "./surfaces";
