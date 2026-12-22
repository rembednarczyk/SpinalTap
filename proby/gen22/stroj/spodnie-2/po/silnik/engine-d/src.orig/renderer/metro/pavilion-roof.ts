import { PAVILION, metroEntrances } from "@seki/sim";
import type { Entrance } from "./pavilion-frame";

/**
 * Whether a metro pavilion's roof is over (x, y, z) (G-331): under its eaves, on its stairs or in
 * its hall. The rain ends its drops there, as under a map building's roof (`MapCity.roofOver`). Asked per drop and
 * frame, so it reads the plain array, not `METRO_ENTRANCES`' Proxy (ADR-0115 B3b3b2b).
 */
export const pavilionRoofOver = (x: number, y: number, z: number, entrances: readonly Entrance[] = metroEntrances()): boolean =>
  entrances.some((e) => {
    const r = e.roof;
    return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ && y < e.street + PAVILION.height && y > e.floor - 1;
  });
