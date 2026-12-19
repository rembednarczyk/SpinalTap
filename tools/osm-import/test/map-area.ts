/**
 * Whole-city limits of the scan per km² of the map (the user's decision of 19.12): a limit set on
 * the map before Chopina (ADR-0114) keeps that density as the map grows, never more. The map's
 * area is its chunks' rectangles.
 */
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites.ts";

/** The map's km² when the absolute limits were set: 39 chunks, Nabrzeże's included (origin/main of 19.12). */
export const MAP_KM2_BEFORE_CHOPINA = 1.5474;

/** The map's km²: its chunks' rectangles. */
export const mapKm2 = (): number => MAP_CHUNKS.reduce((s, { bounds: b }) => s + (b.maxX - b.minX) * (b.maxZ - b.minZ), 0) / 1e6;

/** A limit set on the map before Chopina, at the same density over today's map. */
export const perKm2 = (limit: number): number => (limit / MAP_KM2_BEFORE_CHOPINA) * mapKm2();
