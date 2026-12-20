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
 * the save. Like a steering column's cam, it goes out after a turn toward its side: her car's heading turned that way past
 * `CANCEL_TURN` and held so while she drives `CANCEL_RUN` on straight front wheels. The heading, not the wheels: a tap of
 * the keyboard's steer at 40 km/h turns the wheels 0.14..0.22 rad, as far as a turn at speed does, while it turns the car
 * no more than a lane change. The run, not the wheels' way back alone: at 10..20 km/h a lane change turns the heading
 * 39..58°, as far as a turn's first half, and only its way back tells it from a turn (G-1842). The turn counted from the
 * heading's far end the other way, frame by frame: the right signalled while circling a roundabout to the left goes out
 * after the exit, not never, nor at once past 326° of the ring (G-1843). Pure arithmetic.
 */

/**
 * rad: her car's heading turned this far toward the signalled side, from its far end the other way since the signal went
 * on, arms the self-cancel (about 34°). A lane change off the keyboard in the car's own model (`driveCar`, assist full)
 * turns it 10..24° at 40..80 km/h (a tap of 0.4..0.6 s each way, 3.5..4.5 m across), a turn at a crossing 90°.
 */
export const CANCEL_TURN = 0.6;
/** rad: her front wheels within this of straight drive the run that puts it out; past it toward its side they reset the run. */
export const CANCEL_RELEASE = 0.04;
/**
 * m: the run on straight wheels with the heading turned past `CANCEL_TURN` that puts it out. A lane change off the keyboard
 * at 10..50 km/h (3..5 m across, 0.3..0.7 s between its two taps) turns the wheels back before it runs this far, and its
 * heading comes back under `CANCEL_TURN` while they do (at 2 m two of 29 put it out); past a turn at a crossing at 30..10
 * km/h the indicator goes out 0.5..1.25 s after she lets go of the key.
 */
export const CANCEL_RUN = 3;

/** An angle (rad) brought into -π..π. */
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The car she drives as the app reads it each frame: its entity, her foot on the brake, the reverse gear in. */
export interface OwnCar {
  readonly id: EntityId;
  readonly braking: boolean;
  readonly reversing: boolean;
}

/** The indicator stalk: which side flashes, her car's turn since it went on, and the run on straight wheels since. */
export class HandSignal {
  side: TurnSignal = 0;
  /** rad: the heading's turn toward the signalled side since it went on (the other way negative), summed frame by frame. */
  private turned = 0;
  /** rad: the least `turned` since it went on: the far end of a turn the other way, as circling a roundabout. */
  private least = 0;
  private yaw: number | null = null;
  /** m: driven since her front wheels last turned toward its side, on straight wheels (held, not reset, against it). */
  private run = 0;

  /** A press of a side: the same side again puts it out, the other side switches to it. */
  press(side: TurnSignal): void {
    if (side === 0) return;
    const next = this.side === side ? 0 : side;
    this.clear();
    this.side = next;
  }

  /**
   * Her front wheels' steer now (rad, positive left, as `CarWheelPose.steer`), her car's heading (`Transform.yaw`, falling
   * as she turns left) and the metres driven since the last step: out once the heading has turned toward its side past
   * `CANCEL_TURN` from its far end the other way and held there over `CANCEL_RUN` on straight wheels.
   */
  step(steer: number, yaw: number, moved: number): void {
    if (this.side === 0) return;
    if (this.yaw !== null) this.turned += this.side * wrap(yaw - this.yaw);
    this.yaw = yaw;
    this.least = Math.min(this.least, this.turned);
    const toward = this.side === -1 ? steer : -steer;
    if (toward >= CANCEL_RELEASE) this.run = 0;
    else if (toward > -CANCEL_RELEASE) this.run += moved;
    if (this.turned - this.least > CANCEL_TURN && this.run > CANCEL_RUN) this.clear();
  }

  clear(): void {
    this.side = 0;
    this.turned = 0;
    this.least = 0;
    this.yaw = null;
    this.run = 0;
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
  /** Her car's ground position at the last frame: the metres driven between two frames for the cancel's run. */
  private at: { readonly x: number; readonly z: number } | null = null;

  /** The car she drives now (null on foot) and the stalk's press since the last frame; another car starts with it off. */
  set(car: OwnCar | null, press: TurnSignal): void {
    if (car?.id !== this.car?.id) {
      this.hand.clear();
      this.at = null;
    }
    this.car = car;
    if (car) this.hand.press(press);
  }

  /** A new game or a load (`RenderPort.clear`): no car, the stalk off, though the game after it seats her in a car of the same id. */
  clear(): void {
    this.car = null;
    this.hand.clear();
    this.at = null;
  }

  /** Her car's rear lamps with its dipped beam at `beam`; null for any other car. */
  rear(id: EntityId, beam: number): RearLamps | null {
    return this.car?.id === id ? ownRear(this.car, beam) : null;
  }

  /** The cars' lamps with her car's indicator off the stalk, its cancel stepped on her front wheels' steer and her car's way. */
  *signalled(cars: Iterable<CarLamps>): IterableIterator<CarLamps> {
    for (const car of cars) {
      if (car.id !== this.car?.id) {
        yield car;
        continue;
      }
      const steer = frontSteer(car.transform);
      const { x, z } = car.transform.position;
      const moved = this.at ? Math.hypot(x - this.at.x, z - this.at.z) : 0;
      this.at = { x, z };
      if (steer !== null) this.hand.step(steer, car.transform.yaw, moved);
      yield { ...car, transform: { ...car.transform, signal: this.hand.side } };
    }
  }
}
