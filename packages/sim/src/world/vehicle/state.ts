import { type DrivingAssist, type EntityId, type VehicleModel, type VehicleSpec, hoverRest, hoverSpec, vehicleSpec } from "@seki/core";
import { restHeight, staticSag } from "./body";
import { type Quat, type V3, fromYaw, toWorld, v3 } from "./frame";
import { type HoverState, newHoverState } from "./hover-state";

export { restHeight };

/** The wheels in order: front left, front right, rear left, rear right. */
export const WHEELS = 4;
export const isFront = (i: number): boolean => i < 2;
export const isLeft = (i: number): boolean => i % 2 === 0;

/** One wheel's state (ADR-0097 §2): spin, suspension, the tyre's relaxed slip, and what the last substep measured (telemetry). */
export interface WheelState {
  /** Spin (rad/s), positive rolling forward. */
  omega: number;
  /** Spring compression (m), 0 with the wheel in the air. */
  compression: number;
  /** The slip angle the tyre carries (rad), relaxed towards the kinematic one. */
  alpha: number;
  /** Measured each substep. */
  load: number;
  /** Where it stands; kept from the last substep while its disc still reaches it (`keptContact`, G-1233); not saved. */
  contact: V3 | null;
  normal: V3;
  slipRatio: number;
  slipAngle: number;
  fx: number;
  fy: number;
  /** The assist that eased this wheel in the last substep (ABS its brake, traction control its drive), for the HUD's lamps. */
  eased: "abs" | "tc" | null;
  /** How far its tread has rolled (m, forward positive), for the picture's wheels; not saved. */
  rolled: number;
}

/**
 * An overturned car's turn back onto its wheels (`righting.ts`): from its rotation and height when it
 * began, onto the ground's plane where its box fits (its height `ground` and normal `n` there, `shift`
 * level from where its centre began), `t` seconds in.
 */
export interface Righting {
  from: Quat;
  to: Quat;
  y0: number;
  /** How far its box's lowest corner lay under the ground's plane when it began (m, 0 clear of it): let out as it turns. */
  sunk: number;
  ground: number;
  n: V3;
  /** The level shift (m, `y` 0) to where its box fits on one level; 0 where it lies. */
  shift: V3;
  t: number;
}

/** The driver's controls as the car feels them (eased from the input, ADR-0097 §1). */
export interface Controls {
  throttle: number;
  brake: number;
  /** -1..1, positive to the left. */
  steer: number;
  handbrake: boolean;
}

/**
 * A drivable car (ADR-0097): a rigid body, four wheels, the engine and the box. A car on repulsors
 * (ADR-0116, `tessen-hover`) has the repulsors' component `hover` instead: no wheels, the engine at 0
 * and in neutral, as its save will have them (v55).
 */
export interface CarState {
  readonly model: VehicleModel;
  /** The centre of mass in the world. */
  pos: V3;
  q: Quat;
  vel: V3;
  /** Angular velocity in the world (rad/s). */
  ang: V3;
  wheels: WheelState[];
  rpm: number;
  /** Gear: 1.. forward, -1 reverse, 0 neutral. */
  gear: number;
  /** Seconds left of a gear change (no drive meanwhile). */
  shift: number;
  controls: Controls;
  /** Settled and alone: no substeps until something wakes it (ADR-0097 §2). */
  asleep: boolean;
  /** Seconds it has stood still. */
  still: number;
  /** Where a braked, all but stopped car is held (static friction the tyres' slip model lacks at a standstill), or null. */
  hold: V3 | null;
  /** The driver's assists (ADR-0097 §4): her setting while she drives, all of them otherwise. */
  assist: DrivingAssist;
  /** 0 whole .. 1 a wreck (`damage.ts`). */
  damage: number;
  /** A body in its trunk (ADR-0119 E4): taken for good. Saved (`CarSnapshot.trunk`). */
  trunk?: true;
  /** The driver's door, 0 shut .. 1 up (`car-act.ts`, the picture only). Not saved: a loaded car stands shut. */
  door: number;
  /** The other seat's door (the right), as `door`: a patrol car's crew gets in and out by it (ADR-0116 stage 5b2). Not saved. */
  doorR: number;
  /**
   * How fast the body slides along a wall it touches this step (m/s, 0 off it; `collideSolids`): the
   * scrape and the sparks heard (user's request of 22.11). Not saved: a loaded car touches nothing yet.
   */
  scrape: number;
  /**
   * Where it last stood on all four wheels (`catchFallen`, G-1016): put back there if it ever ends up
   * under the map. Not saved: a loaded car stands on its floor.
   */
  stood: { pos: V3; q: Quat } | null;
  /** Seconds it has lain overturned and all but still, less those its steps since took back (`righting.ts`, G-1236); absent off. Saved (v57). */
  overturned?: number;
  /** Its turn back onto its wheels under way (`righting.ts`); absent off. Saved (v57). */
  righting?: Righting;
  /**
   * Its turns back onto its wheels since it last stood on them a while (`righting.ts`): how many, and
   * the seconds it has stood since the last; absent none. Saved (v57).
   */
  rightings?: { n: number; stood: number };
  /** The repulsors of a car on them (`hover.ts`); absent on wheels. */
  hover?: HoverState;
  /** Seconds its locator still reports it to Tessen (a patrol car she took, ADR-0116 §6, `police-car.ts`); absent off. */
  locator?: number;
  /** What it is in the middle of with others; absent with none. Not saved. */
  marks?: CarMarks;
}

/** A car's marks of what it is in the middle of with others; each absent off. */
export interface CarMarks {
  /**
   * The lying bodies in its reach, by id, with a bit for each wheel on one now (`run-over.ts`, ADR-0118):
   * a wheel strikes once a pass, rolling onto one it has seen. A loaded car is on nobody.
   */
  under?: Map<EntityId, number>;
  /** Its pace as her car's crash threw it in the slowed world (`rammed.ts`, ADR-0136 stage 4b). A save has its motion settled. */
  rammed?: number;
}

const wheel = (compression: number): WheelState => ({ omega: 0, compression, alpha: 0, load: 0, contact: null, normal: v3(0, 1, 0), slipRatio: 0, slipAngle: 0, fx: 0, fy: 0, eased: null, rolled: 0 });

/**
 * A car standing on its wheels at ground height `groundY` under (x, z), heading `yaw`, still; a car on
 * repulsors hovering there. Its springs at the sag it rests on (G-1168, G-1195): from none, the first
 * step reads the whole sag as a compression at once and the dampers throw it up (0.4 m/s even on a
 * level floor). A car put down on the game's floors stands on them with `carOn` (`spawn.ts`).
 */
export const newCar = (model: VehicleModel, x: number, groundY: number, z: number, yaw: number): CarState => {
  const spec = vehicleSpec(model);
  const hover = hoverSpec(model);
  return {
    model,
    pos: v3(x, groundY + (hover ? hoverRest(hover) : restHeight(spec)), z),
    q: fromYaw(yaw),
    vel: v3(0, 0, 0),
    ang: v3(0, 0, 0),
    wheels: hover ? [] : Array.from({ length: WHEELS }, () => wheel(staticSag(spec))),
    rpm: hover ? 0 : spec.engine.idle,
    gear: hover ? 0 : 1,
    shift: 0,
    controls: { throttle: 0, brake: 0, steer: 0, handbrake: false },
    asleep: false,
    still: 0,
    hold: null,
    assist: "full",
    damage: 0,
    door: 0,
    doorR: 0,
    scrape: 0,
    stood: null,
    ...(hover ? { hover: newHoverState(hover) } : {}),
  };
};

/** The mount of wheel `i` in the body's frame: at the height of the centre of mass, over the wheel. */
export const mountOf = (spec: VehicleSpec, i: number): V3 => {
  const a = spec.wheelbase * spec.frontShare;
  const b = spec.wheelbase - a;
  return v3((isLeft(i) ? -1 : 1) * (spec.track / 2), 0, isFront(i) ? a : -b);
};

/** The car's speed along its heading (m/s, negative backwards). */
export const forwardSpeed = (car: CarState): number => {
  const f = toWorld(car.q, v3(0, 0, 1));
  return car.vel.x * f.x + car.vel.y * f.y + car.vel.z * f.z;
};
