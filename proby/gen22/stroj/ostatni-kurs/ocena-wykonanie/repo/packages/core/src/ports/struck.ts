import type { Vec3 } from "../math/vec3";

/*
 * Someone on foot hit by a car with physics (ADR-0118): what the simulation settles and the
 * picture follows. The simulation decides the kind of the throw, the track of the body's centre,
 * the blows on the way and where it comes to rest; the renderer only draws it (stage 2: a ragdoll
 * whose root follows the track, ADR-0075 §4). Till then the renderer plays the old clip, `Transform.car`.
 */

/**
 * The pedestrian's trajectory class (Ravani, Brougham and Mason 1981): `wrap` onto the bonnet and
 * the windscreen, then off ahead; `forward` projection ahead of a high front; `fender` vault off a
 * front corner or the side; `roof` vault over a car that does not brake; `somersault` high over a
 * car braking at speed.
 */
export type StrikeKind = "wrap" | "forward" | "fender" | "roof" | "somersault";

/** Where the struck body is: on the car, in the air, sliding on the road, lying still, getting up. */
export type StrikePhase = "carried" | "flight" | "slide" | "down" | "getup";

/** What the body met: a part of the car, the road, a wall, a wheel running over it. */
export type StrikePart = "bumper" | "bonnet" | "windscreen" | "roof" | "wing" | "ground" | "wall" | "wheel";

/** One blow on the struck body: when (seconds from the contact), what, where, which way it pushed (unit) and how hard (m/s). */
export interface StrikeHit {
  readonly t: number;
  readonly part: StrikePart;
  readonly at: Vec3;
  readonly dir: Vec3;
  readonly speed: number;
}

/** A point of the track of the body's centre (its hips), `t` seconds from the contact. */
export interface StrikeTrackPoint {
  readonly t: number;
  readonly at: Vec3;
}

/**
 * The struck body for the picture (`Transform.struck`). `track` runs from the contact to the rest,
 * every 1/30 s and at each phase's start; `hits` lists the planned blows (the car's parts, the road,
 * a wall) and the wheels' as they happen. `rest` is where and when it stops, `yaw` the way its head
 * points there; `up` when it starts to get up (absent: it stays down, `fatal`). `spin` is its turn
 * about its own left-right axis in the air (rad/s), `t` the time now from the contact.
 */
export interface StruckPose {
  readonly kind: StrikeKind;
  readonly phase: StrikePhase;
  readonly t: number;
  readonly track: readonly StrikeTrackPoint[];
  readonly hits: readonly StrikeHit[];
  readonly rest: { readonly at: Vec3; readonly yaw: number; readonly t: number };
  readonly up?: number;
  readonly spin: number;
  readonly fatal: boolean;
}
