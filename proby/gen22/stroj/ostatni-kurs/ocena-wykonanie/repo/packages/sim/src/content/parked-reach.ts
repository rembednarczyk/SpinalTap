import { carParkBox, KERB_PARK_KINDS } from "./lublin/car-parks";
import type { Box } from "./lublin/chunk-reach";
import { JOIN } from "./lublin/road-chains";
import type { LublinChunkData } from "./lublin/types";
import { PLAC_ZAMKOWY, RING_REACH } from "./parked-cars";
import { KERB_NUDGE, KERB_SLIDE } from "./parked-fit";
import { BAY_REACH, KERB_LINE_REACH } from "./parked-kerb";
import { lotCarParks, lotsOf } from "./parked-lots";
import { ROAD_REACH, STOP_STREET_REACH } from "./parked-street-rules";

/**
 * How far past its lot the parked cars read the streets' chains (ADR-0115 B3c6d1e step 2, the curator's Z10), from the
 * map's data as `terrainReach` is for the terrain (Z1). A lot reads the pieces of the chains (`localChainsNear`) round
 * its box (its kerbs), round each kerb car park its chunks list (its bays), round a car it tries (the car roads beside
 * it, the street of a bus stop near it) and round Plac Zamkowy (the square's ring). The kerb car parks and the square
 * are read whole: one crossing the lot's edge takes the reads past the lot by as much as its box's side, as an item
 * across a chunk's edge does the terrain's. A pass over every chunk's content: for the tests, not the game.
 */

/**
 * The farthest from its lot a car `fits` tries stands (m): a kerb bay slid along the kerb and nudged across it from a point
 * in the lot (`KERB_SLIDE`, `KERB_NUDGE`); the strips' slides (0.6 m and 0.4 m) and a pull off a terrace's wall (1 m) are shorter.
 */
export const CAR_SLACK = Math.max(...KERB_SLIDE.map(Math.abs)) + Math.max(...KERB_NUDGE.map(Math.abs));

const side = (b: Box): number => Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
const within = (b: Box, of: Box): boolean => b.minX >= of.minX && b.maxX <= of.maxX && b.minZ >= of.minZ && b.maxZ <= of.maxZ;

/**
 * The longest side of a kerb car park's box crossing the edge of a lot that lists it (m; 0 with none): the chains round
 * it are read for the lot's bays (`bayStreets`), the whole box.
 */
export const crossingKerbPark = (chunks: readonly LublinChunkData[]): number =>
  Math.max(
    0,
    ...lotsOf(chunks).flatMap((lot) =>
      lotCarParks(lot)
        .filter((p) => KERB_PARK_KINDS.has(p.kind))
        .map(carParkBox)
        .filter((b) => !within(b, lot.box))
        .map(side),
    ),
  );

/**
 * How far past its lot's box, along either axis, lie the chunks whose chains a lot's cars read (m): the farthest a reader
 * asks for pieces past the lot (its kerbs `KERB_LINE_REACH` round it; a car tried `CAR_SLACK` off it and the roads
 * `ROAD_REACH` and a bus stop's street `STOP_STREET_REACH` round that car; the square's ring round the square; the bays
 * `BAY_REACH` round a kerb car park across its edge) and `JOIN`, by which `localChainsNear` grows every query.
 */
export const chainReach = (chunks: readonly LublinChunkData[]): number =>
  JOIN +
  Math.max(KERB_LINE_REACH, CAR_SLACK + ROAD_REACH, CAR_SLACK + STOP_STREET_REACH, RING_REACH + side(PLAC_ZAMKOWY), BAY_REACH + crossingKerbPark(chunks));
