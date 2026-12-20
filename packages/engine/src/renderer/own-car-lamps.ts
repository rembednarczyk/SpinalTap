import type { EntityId, Transform, TurnSignal } from "@seki/core";
import type { RearLamps } from "./tail-lamps";
import { POSITION_LEVEL } from "./tail-lights";
import type { CarLamps } from "./vehicle-headlights";

/**
 * The lamps of the car she drives (ADR-0134 stage 4), the street cars' lamps on her own controls. Her stops and her
 * reversing lamp come off her pedal and her gear, which the app reads off the simulation (`OwnCar`), not off the car's
 * motion as the street's (`tail-lights.ts`): a car standing on its brake at the lights holds its stops, one rolling back
 * in first lights no reversing lamp, and the motor's braking off the throttle lights no stop. Her indicators are a stalk
 * the keys move (`SignalStalk`), kept here, in the picture only: no field of the contract, nothing in the simulation or
 * the save. Like a steering column's cam, her car's heading turned toward the signalled side past `CANCEL_TURN` since
 * the signal went on arms it, and her front wheels' way back under `CANCEL_RELEASE` puts it out; a lane change leaves
 * it on. The heading, not the wheels: a tap of the keyboard's steer at 40 km/h turns the wheels 0.14..0.22 rad, as far as
 * a turn at speed does, while it turns the car no more than a lane change. Pure arithmetic.
 */

/**
 * rad: her car's heading turned this far toward the signalled side since the signal went on arms the self-cancel (about
 * 34°). A lane change off the keyboard in the car's own model (`driveCar`, assist full) turns it 10..24° at 40..80 km/h
 * (a tap of 0.4..0.6 s each way, 3.5..4.5 m across), a turn at a crossing 90°.
 */
export const CANCEL_TURN = 0.6;
/** rad: armed, the indicator goes out once her front wheels come back under this toward its side (about 2°). */
export const CANCEL_RELEASE = 0.04;

/** An angle (rad) brought into -π..π. */
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The car she drives as the app reads it each frame: its entity, her foot on the brake, the reverse gear in. */
export interface OwnCar {
  readonly id: EntityId;
  readonly braking: boolean;
  readonly reversing: boolean;
}

/** The indicator stalk: which side flashes, the car's heading when it went on, and whether a turn has armed the cancel. */
export class HandSignal {
  side: TurnSignal = 0;
  private armed = false;
  private from: number | null = null;

  /** A press of a side: the same side again puts it out, the other side switches to it. */
  press(side: TurnSignal): void {
    if (side === 0) return;
    this.side = this.side === side ? 0 : side;
    this.armed = false;
    this.from = null;
  }

  /**
   * Her front wheels' steer now (rad, positive left, as `CarWheelPose.steer`) and her car's heading (`Transform.yaw`,
   * falling as she turns left): the heading's turn since the signal went on arms the cancel, the wheels' way back cancels.
   */
  step(steer: number, yaw: number): void {
    if (this.side === 0) return;
    this.from ??= yaw;
    if (this.side * wrap(yaw - this.from) > CANCEL_TURN) this.armed = true;
    const toward = this.side === -1 ? steer : -steer;
    if (this.armed && toward < CANCEL_RELEASE) this.clear();
  }

  clear(): void {
    this.side = 0;
    this.armed = false;
    this.from = null;
  }
}

/** The mean steer of a car's front wheels (rad, positive left), null for a car without wheels (on repulsors, the street's). */
export const frontSteer = (t: Transform): number | null => {
  const [left, right] = t.wheels ?? [];
  return left && right ? (left.steer + right.steer) / 2 : null;
};

/** Her rear lamps with her dipped beam at `beam` (0..1): the stops full on her brake, else the position lamps' share. */
export const ownRear = (car: OwnCar, beam: number): RearLamps => ({
  tail: car.braking ? 1 : POSITION_LEVEL * Math.max(0, Math.min(1, beam)),
  backwards: car.reversing,
});

/** The car she drives and its stalk: the app sets them each frame, the street's lamps read them. */
export class OwnCarLamps {
  private car: OwnCar | null = null;
  readonly hand = new HandSignal();

  /** The car she drives now (null on foot) and the stalk's press since the last frame; another car starts with it off. */
  set(car: OwnCar | null, press: TurnSignal): void {
    if (car?.id !== this.car?.id) this.hand.clear();
    this.car = car;
    if (car) this.hand.press(press);
  }

  /** A new game or a load (`RenderPort.clear`): no car, the stalk off, though the game after it seats her in a car of the same id. */
  clear(): void {
    this.car = null;
    this.hand.clear();
  }

  /** Her car's rear lamps with its dipped beam at `beam`; null for any other car. */
  rear(id: EntityId, beam: number): RearLamps | null {
    return this.car?.id === id ? ownRear(this.car, beam) : null;
  }

  /** The cars' lamps with her car's indicator off the stalk, its cancel stepped on her front wheels' steer. */
  *signalled(cars: Iterable<CarLamps>): IterableIterator<CarLamps> {
    for (const car of cars) {
      if (car.id !== this.car?.id) {
        yield car;
        continue;
      }
      const steer = frontSteer(car.transform);
      if (steer !== null) this.hand.step(steer, car.transform.yaw);
      yield { ...car, transform: { ...car.transform, signal: this.hand.side } };
    }
  }
}
