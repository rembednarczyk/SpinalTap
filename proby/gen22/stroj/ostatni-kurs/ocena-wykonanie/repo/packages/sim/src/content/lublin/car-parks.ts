import { type Box, type ListedOnce, boxOfPairs, listedOnce, perChunk } from "./chunk-reach";
import { MAP_REACH } from "./map-chunks";
import type { LublinCarParkData } from "./types";

/**
 * The map's car parks per chunk (ADR-0115 B3b2). The import lists a car park whole in every chunk
 * its outline crosses; the passes over the whole map kept each once, from its first listing
 * (`new Map(... [p.id, p])`), and so do these, from the chunks near a place.
 */

/** The kinds of car park along a kerb: the street's own parking strip (OSM's "Street parking" scheme). */
export const KERB_PARK_KINDS: ReadonlySet<string> = new Set(["street_side", "lane", "half_on_kerb"]);

/**
 * The longest side of a car park's box, of any kind and of a kerb's (m): 254.3 and 148.7 on the
 * map of 5.12 (tested). A car park near a place is first listed in a chunk within this of it.
 */
export const CAR_PARK_SIDE = 256;
export const KERB_PARK_SIDE = 150;

const BOXES = new WeakMap<LublinCarParkData, Box>();
/** A car park's box. */
export const carParkBox = (p: LublinCarParkData): Box => {
  let b = BOXES.get(p);
  if (!b) {
    b = boxOfPairs(p.outline);
    BOXES.set(p, b);
  }
  return b;
};

/** Every car park, each once. */
export const CAR_PARKS_LISTED: ListedOnce<LublinCarParkData> = listedOnce(MAP_REACH, (c) => c.carParks ?? [], (p) => p.id, carParkBox, CAR_PARK_SIDE);

const kerbParksOf = perChunk((c): readonly LublinCarParkData[] => (c.carParks ?? []).filter((p) => KERB_PARK_KINDS.has(p.kind)));
/** The kerb car parks, each once. */
export const KERB_PARKS_LISTED: ListedOnce<LublinCarParkData> = listedOnce(MAP_REACH, kerbParksOf, (p) => p.id, carParkBox, KERB_PARK_SIDE);
