import type { CrowdSpot } from "../crowd-spot";
import { FRONT_SHOP_BUILDS, shopCustomers } from "./shops";
import { FRONT_ROOM_CROWD } from "./front-rooms";
import { L3_CROWD } from "./front-l3";

/**
 * The front's still crowd (O5): its units' customers, the arcades' and the café's people, L3's. In a module of its own
 * (Extract Module, ADR-0115 B3b3b2b): the crowd takes it from here, not from Alchemia's index, whose pieces stand on the
 * terrain when it loads.
 */
export const FRONT_CROWD: readonly CrowdSpot[] = [...shopCustomers(FRONT_SHOP_BUILDS), ...FRONT_ROOM_CROWD, ...L3_CROWD];
