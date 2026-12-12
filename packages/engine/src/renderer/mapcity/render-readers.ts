import { MEMORIAL_CLEAR } from "@seki/sim";
import { BUILDING_OVERHANG } from "@seki/sim/lublin";
import { SPAN_MAX } from "./canyon-plan";
import { LANDMARK_CONTEXT } from "./landmarks/match";
import { AT_SLACK } from "./map-reach";
import { RUN_REACH } from "./steps-osm";
import { STREET_REACH } from "./utility-poles";

/**
 * The renderer's readers of the map data round a chunk it draws (ADR-0115 B3c6d1e steps 4 to 6, the curator's Z12 and
 * Z12'): how far off the chunk's bounds each reads, along either axis (m). The one source of these reaches: the test of
 * `CONTENT_REACH` round the chunks drawn (`map-reach-readers.test.ts`) and `pnpm ring:edge` (`tools/review-probes`) both
 * take them from here, so neither counts a reach its own way (U2 of k1639 and v1639: the tool once counted the places of
 * remembrance 54 m, the test 94 m). A place a reader asks about (a lamp, a band of steps, a view) lies within `AT_SLACK`
 * of its chunk's bounds (tested), and its lookup takes the chunks within its reach and `AT_SLACK` more of the place.
 */
export const RENDER_READERS = {
  /** The landmarks' recipes, matched round the chunk's box (`landmarks/match.ts`, `chunksNearBox`). */
  landmarks: LANDMARK_CONTEXT,
  /** The canyons' spans over a street from a building (`map-city.ts`: a building's bounds grown by `SPAN_MAX`). */
  spans: SPAN_MAX + AT_SLACK,
  /** A view keyed at its place (`map-reach.ts`, `keyedAt`): the chunks within `AT_SLACK` of it. */
  views: 2 * AT_SLACK,
  /** The street by a lamp (`utility-poles.ts`, `streetKindAt`). */
  poles: STREET_REACH + 2 * AT_SLACK,
  /** The run of steps by a band (`steps-osm.ts`, `runsNear`). */
  steps: RUN_REACH + 2 * AT_SLACK,
  /** The places of remembrance by a building (`map-building.ts`, `remembranceNear`), which reaches `BUILDING_OVERHANG` past its chunk. */
  remembrance: BUILDING_OVERHANG + MEMORIAL_CLEAR + SPAN_MAX,
} as const;

/** The renderer's farthest read of the map data round a chunk it draws (m): the farthest of its readers'. */
export const RENDER_CONTEXT = Math.max(...Object.values(RENDER_READERS));
