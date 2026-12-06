import type { Vec3 } from "@seki/core";
import type { Rect } from "../builders";

/**
 * The air-raid shelter's room under T2 (`shelter.ts`) as numbers alone: what the devices and the contracts read of it
 * (Hebi's stash, a point on its floor), in a module that imports none of Alchemia's scenes (ADR-0115 B3b3b2a). The
 * shelter's flights and the car park's levels stand on the terrain; importing this reads none of it.
 */

/** The room (outer faces), its walls' thickness, its floor, ceiling (its underside) and its slab's top. */
export const SHELTER = { minX: 420.4, maxX: 435.0, minZ: 84.0, maxZ: 97.0, wall: 0.2, floor: -12.2, ceiling: -12.2 + 2.3, slab: -12.2 + 2.3 + 0.3 } as const;

/** The Hebi stash: the shelter's room under T2 (stage 5d2; the retrieval's no-go zone, `devices.ts`). */
export const HEBI_STASH_ZONE: Rect = { minX: SHELTER.minX + SHELTER.wall, maxX: SHELTER.maxX - SHELTER.wall, minZ: SHELTER.minZ + SHELTER.wall, maxZ: SHELTER.maxZ - SHELTER.wall };

/** A point on the shelter's floor, `up` over it. */
export const inShelter = (x: number, z: number, up = 0): Vec3 => ({ x, y: SHELTER.floor + up, z });
