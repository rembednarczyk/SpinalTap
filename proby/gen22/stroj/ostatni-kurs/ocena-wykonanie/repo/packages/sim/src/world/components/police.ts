import type { CrewSeat, DriveInput, DrivingAssist, EntityId, PoliceStageName, Vec3 } from "@seki/core";
import type { CarActState } from "../vehicle/car-act";

/*
 * The component of a patrol car of Tessen's on a call (ADR-0116 §4, stages 5a and 5b) and the way it drives:
 * types only, with no import of the lane graph or the content, so `entity.ts` takes it with no cycle
 * (`pnpm depcheck`). The rules are in `police-unit.ts`, the graph in `police-lanes.ts`.
 */

/** The way along the lane graph: its line, its length (m) and the speed of its route at each of its points (m/s). */
export interface LanePath {
  readonly points: readonly (readonly [number, number])[];
  readonly speeds: readonly number[];
  /** The arc length at each point (m). */
  readonly cum: readonly number[];
  readonly length: number;
  /** Seconds to drive it at its routes' speeds, links at a turn's. */
  readonly cost: number;
}

/** The stages of a unit on a call, in their order (the save's names, v59). */
export type PoliceStage = PoliceStageName;

/** A call to Tessen (ADR-0116 §4): where, what for (a crime of the board foiled: the place to secure) and for how long (s). */
export interface PoliceCall {
  readonly at: Vec3;
  readonly kind: "secure";
  readonly seconds: number;
}

/** A unit on a call: its beat, the call, its stage and its way. Saved (stage 5b, v59: `police-save.ts`). */
export interface PoliceUnit {
  /** The beat it left (`patrolBeats`), its id the patrol's (`patrolId`). */
  readonly unit: number;
  readonly id: EntityId;
  /** Its call; on the hunt a new one, where she was last seen (stage 6b). */
  call: PoliceCall;
  stage: PoliceStage;
  /** The way it drives now (to the call, or back to its beat), and how far along it it is (m). */
  path: LanePath;
  along: number;
  /** Seconds left of a timed stage; seconds it has not got on while driving. */
  left: number;
  stuck: number;
  /** Seconds it keeps off the physics after it gave up stuck (it drives on unseen meanwhile), and seconds out of her sight so far (it gives up the physics only after a while of them). */
  ghost: number;
  unseen: number;
  /** Going round a body on its way: its way's offset to the side (m) and how long a body has held it up (s), as the traffic's `aside` and `blocked`. */
  aside: number;
  blocked: number;
  /** Its driver's controls this step (the car's physics reads them, `vehicle-system`). */
  input: DriveInput;
  /** Its driver's assists this step, absent all of them (`full`): none in a PIT's turn (stage 6e, `police-pit.ts`). Not saved: the PIT's flag gives it. */
  assist?: DrivingAssist;
  /** The keys of its crew out of the car (`security:<n>@<since>`, G-202), the heat's reinforcements while out. */
  crew: string[];
  /** Its seats, the driver's first: whose man is in the car, out of it or gone (`police-seats.ts`, v70). */
  seats: CrewSeat[];
  /** Its crew at the car's doors, getting out or in (stage 5b2, v60). */
  acts: CrewAct[];
}

/**
 * A crew member at its car's door (ADR-0116 stage 5b2): its key, its side (`right` the other seat's
 * door, the driver's the left) and the clip of getting out or in played as hers is (`car-act.ts`).
 */
export interface CrewAct {
  readonly key: string;
  readonly right: boolean;
  readonly act: CarActState;
}

/** Tessen's scout drone (ADR-0116 stage 7b): its place in the pair, the hits it took, and its fall or its way off. */
export interface ScoutDrone {
  /** 0 or 1: which side of her it hangs on. */
  readonly rank: number;
  /** Her shots that went through it. */
  hits: number;
  /** Seconds it has been falling, shot down or shorted; 0 while it flies. */
  falling: number;
  /** Going away: the top of the hunt is over. */
  leaving: boolean;
}
