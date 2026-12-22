import { metroPlatforms } from "@seki/sim";
import type { PlatformEntrance } from "./platform-plan";

/**
 * Whether a platform's ceiling is over (x, y, z): its rooms under the street, where no rain falls (as G-331). Asked per
 * drop and frame, so it reads the plain array, not `METRO_PLATFORMS`' Proxy (ADR-0115 B3b3b2b). A module of its own,
 * as `pavilion-roof.ts`, that loads nothing of the platform's meshes (G-1165: `metro-roof-plain.test.ts`).
 */
export const platformRoofOver = (x: number, y: number, z: number, entrances: readonly PlatformEntrance[] = metroPlatforms()): boolean =>
  entrances.some((e) => y < e.street - 0.2 && e.platform.vaults.some((v) => x >= v.bounds.minX && x <= v.bounds.maxX && z >= v.bounds.minZ && z <= v.bounds.maxZ));
