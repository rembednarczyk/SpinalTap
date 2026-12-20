import type { EntityId, Transform, TurnSignal } from "@seki/core";
import type { HeadLamp } from "./vehicle-lamps";

/**
 * The street cars' indicators (ADR-0134 stage 3): the simulation's `Transform.signal` flashed at `BLINK_HZ` (the
 * homologation's 60-120 flashes a minute), lit for the first half of each period from the moment the signal came on (a
 * real flasher's first flash is at once). The role `indicator` is the engine's, not the bake's: an amber lamp at either
 * corner of the signalled side, the front one just outside the car's headlight on that side (`headlampsOf`), the rear one
 * at the back's corner as high, each drawn as a glow (`vehicle-indicators.ts`) on every level of detail, the far one too.
 * Pure arithmetic, no Babylon.
 */

/** Flashes a second (1.5 Hz: 90 a minute). */
export const BLINK_HZ = 1.5;
/** The lit share of a period. */
const LIT_SHARE = 0.5;
/** m: the front lamp this far outside the headlight's middle, the rear one this far in from the body's side. */
const FRONT_OUT = 0.16;
const REAR_IN = 0.12;
/** m: in from the body's side at the front, at least. */
const SIDE_IN = 0.04;
/** m: the lamps stand this far out of the body's face, so their glow is in front of it. */
const PROUD = 0.03;
/** m: the rear lamp this much higher than the headlight (a rear cluster sits higher). */
const REAR_UP = 0.05;

/** Whether a flasher on for `elapsed` s is lit: the first half of each period, from its start. */
export const blinkLit = (elapsed: number): boolean => elapsed >= 0 && ((elapsed * BLINK_HZ) % 1) < LIT_SHARE;

/** A point in a car's own frame (front +z, wheels on y = 0, centred; right +x). */
export interface LampSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * The indicators of side `side` (1 right, −1 left) of a car `width` wide with its headlights `lamps`: the front one just
 * outside the headlight on that side (a lone headlight mirrored), the rear one as far back as the front one is forward.
 */
export const indicatorSpots = (lamps: readonly HeadLamp[], width: number, side: 1 | -1): readonly [LampSpot, LampSpot] => {
  const own = lamps.find((l) => Math.sign(l.x) === side) ?? lamps[0] ?? { x: side * width * 0.36, y: 0.6, z: 2 };
  const edge = width / 2 - SIDE_IN;
  const x = side * Math.min(edge, Math.abs(own.x) + FRONT_OUT);
  return [
    { x, y: own.y, z: own.z + PROUD },
    { x: side * (width / 2 - REAR_IN), y: own.y + REAR_UP, z: -own.z - PROUD },
  ];
};

/** A car's lamps as the fleet gives them (`Fleet.lamps`): enough to place its indicators. */
export interface SignalCar {
  readonly id: EntityId;
  readonly transform: Transform;
  readonly lamps: readonly HeadLamp[];
  readonly width: number;
}

/** A car whose indicators are lit this frame, and where in its own frame. */
export interface LitIndicators {
  readonly transform: Transform;
  readonly spots: readonly [LampSpot, LampSpot];
}

/** A point of a car's own frame in the world: turned by its yaw (as `placeTemplate`), moved to its place. */
export const spotInWorld = (t: Transform, p: LampSpot): LampSpot => {
  const c = Math.cos(t.yaw);
  const s = Math.sin(t.yaw);
  return { x: t.position.x + p.x * c + p.z * s, y: t.position.y + p.y, z: t.position.z - p.x * s + p.z * c };
};

/**
 * The cars' flashers: the clock of the frames' seconds and when each car's signal came on, which side. A car whose
 * signal changed starts its flasher again; one gone or out forgets it.
 */
export class TurnSignals {
  private clock = 0;
  private readonly on = new Map<EntityId, { side: TurnSignal; since: number; seen: boolean }>();

  /**
   * Steps the flashers `dt` s on (null in the reference frame: the still shows them dark, a moment of their period that
   * no frame's length decides) and returns the cars lit now.
   */
  step(cars: Iterable<SignalCar>, dt: number | null): LitIndicators[] {
    if (dt !== null) this.clock += Math.max(0, dt);
    for (const f of this.on.values()) f.seen = false;
    const lit: LitIndicators[] = [];
    for (const car of cars) {
      const side = car.transform.signal ?? 0;
      if (side === 0) continue;
      let f = this.on.get(car.id);
      if (!f || f.side !== side) {
        f = { side, since: this.clock, seen: true };
        this.on.set(car.id, f);
      }
      f.seen = true;
      if (dt !== null && blinkLit(this.clock - f.since)) lit.push({ transform: car.transform, spots: indicatorSpots(car.lamps, car.width, side) });
    }
    for (const [id, f] of this.on) if (!f.seen) this.on.delete(id);
    return lit;
  }

  /** The cars with a signal on, lit or not (tests). */
  get signalling(): number {
    return this.on.size;
  }
}
