import type { EntityId, StrikeHit, Vec3 } from "@seki/core";
import type { StrikePlan } from "./strike-track";

/*
 * The state of someone a car throws down and of a taken car's driver (ADR-0097), kept apart from
 * the code that plays them so the entity's components need no import from the systems' side
 * (dependency-cruiser's no-circular).
 */

/** On the road after a blow: the phase, its clip time, the figure's facing and where it lies (`struck.ts`). */
export interface Struck {
  phase: "thrown" | "down" | "getup";
  t: number;
  /** The figure's facing: the throw goes to its right. */
  readonly yaw: number;
  /** Where it was hit, then where it lies. */
  spot: Vec3;
  /** Hit by a car with physics (ADR-0118): the planned throw the figure follows; absent, the old clip's throw (a taken car's driver). */
  run?: StrikeRun;
}

/** A pedestrian's throw by a car (ADR-0118, `strike.ts`): the plan, the time from the contact and the outcome. */
export interface StrikeRun {
  readonly plan: StrikePlan;
  /** Seconds from the contact. */
  t: number;
  /** The roll (or the harm) killed: it dies where it comes to rest and stays down. */
  fatal: boolean;
  /** The death dealt at the rest already. */
  dealt: boolean;
  /** When it starts to get up (s from the contact); null while it stays down. */
  up: number | null;
  /** The plan's blows and the wheels' since. */
  readonly hits: StrikeHit[];
  /** Whom the blows count to (the driver, or the car with nobody at the wheel). */
  readonly by: EntityId;
  /** The driver when it is the player (her assault and her kill), else undefined. */
  readonly driver?: EntityId;
  /** The contact's speed (m/s). */
  readonly speed: number;
}

/** A driver out of a taken car, the clip time of its phase and the car it came from (`ejected-driver.ts`). */
export interface EjectedDriver {
  /** Pulled out, then on the road (`struck`), then off at a run. */
  phase: "pulled" | "down" | "run";
  /** Seconds into the pull's clip, or into the run. */
  t: number;
  /** The car's heading when taken. */
  readonly yaw: number;
  /** The driver's hips in the seat. */
  spot: Vec3;
  readonly floor: number;
  /** The way he runs (a unit vector on the ground), once up. */
  away?: { x: number; z: number };
  /** Sat at the wheel till she is at the door to pull him out. */
  waiting?: boolean;
}
