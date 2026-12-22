import type { Rect } from "../builders";
import { HALL } from "./plan";

/*
 * P-1's outline and the openings the levels round it read (`parking.ts`), as numbers alone: P-2, the food hall and the
 * car lift take them from here, so their import reads none of the terrain the ramp and the stairs stand on (ADR-0115
 * B3b3b2a). `parking.ts` gives them on as before.
 */

/** P-1: its outline (outer faces), walls, floor and ceiling (its underside), the ceiling's slab. */
export const P1 = { minX: 394, maxX: 422, minZ: 2, maxZ: HALL.minZ, wall: 0.3, floor: HALL.floor, ceiling: HALL.floor + 2.7, slab: 0.3 } as const;

/** The door in the food hall's back wall onto P-1, by Sachiko's kiosk, at the foot of the hall's stairs. */
export const P1_HALL_DOOR = { x0: 410.5, x1: 412.2, top: 2.3 } as const;

/**
 * The car lift's shaft (ADR-0074 stage 5e) in the north cabin, down through P-1's deck to the north
 * end of P-2's lane, where the robots take the cars: inside the cabin's walls, north of the racks'
 * last uprights and beams and past the robots' runs, short of P-2's north wall.
 */
export const P1_CAR_LIFT: Rect = { minX: 399.2, maxX: 403.6, minZ: 30.0, maxZ: 31.35 };

/**
 * The hole in the apron's floor over the stairs down to P-2 (ADR-0074 §4, stage 5a, `p2.ts`): along
 * the hall's back wall from its door and the lift east, clear of the cars' turns at the ramp's foot
 * and of the walk from the passage from metro B's hall to the apron. North of it, under the hall's
 * back wall, a strip of floor 0.6 m wide over the wall between the flight and P-2's corridor.
 */
export const P1_STAIR_DOWN = { minX: 414.4, maxX: 418.6, minZ: 29.8, maxZ: P1.maxZ - 0.6 } as const;
