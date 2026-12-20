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
 * the save. Like a steering column's cam, a turn of her front wheels toward the signalled side past `CANCEL_ARM` arms
 * it, and their way back under `CANCEL_RELEASE` puts it out; a lane change's small steer leaves it on. Pure arithmetic.
 */

/** rad: her front wheels steered this far toward the signalled side arm the self-cancel (about 7°: a turn, not a lane change). */
export const CANCEL_ARM = 0.12;
/** rad: armed, the indicator goes out once her front wheels come back under this toward its side (about 2°). */
export const CANCEL_RELEASE = 0.04;

/** The car she drives as the app reads it each frame: its entity, her foot on the brake, the reverse gear in. */
export interface OwnCar {
  readonly id: EntityId;
  readonly braking: boolean;
  readonly reversing: boolean;
}

/** The indicator stalk: which side flashes, and whether a turn toward it has armed the cancel. */
export class HandSignal {
  side: TurnSignal = 0;
  private armed = false;

  /** A press of a side: the same side again puts it out, the other side switches to it. */
  press(side: TurnSignal): void {
    if (side === 0) return;
    this.side = this.side === side ? 0 : side;
    this.armed = false;
  }

  /** Her front wheels' steer now (rad, positive left, as `CarWheelPose.steer`): arms the cancel, or cancels. */
  step(steer: number): void {
    if (this.side === 0) return;
    const toward = this.side === -1 ? steer : -steer;
    if (toward > CANCEL_ARM) this.armed = true;
    else if (this.armed && toward < CANCEL_RELEASE) this.clear();
  }

  clear(): void {
    this.side = 0;
    this.armed = false;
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
      if (steer !== null) this.hand.step(steer);
      yield { ...car, transform: { ...car.transform, signal: this.hand.side } };
    }
  }
}
