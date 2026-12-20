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
 * the save. Like a steering column's cam, it goes out after a turn toward its side, once her front wheels are straight:
 * her car's heading turned that way past `CANCEL_TURN` and the car gone `CANCEL_ASIDE` off the line it drove. The heading,
 * not the wheels: a tap of the keyboard's steer at 40 km/h turns the wheels 0.14..0.22 rad, as far as a turn at speed
 * does, while it turns the car no more than a lane change. The way aside, not the wheels' way back alone (G-1842): at
 * 10..22 km/h a lane change turns the heading up to 58°, as far as a turn's first half, and between its two taps the car
 * runs on straight wheels as after a turn; what tells it from a turn is that it takes the car one lane aside, no further.
 * A game's rule, not a real stalk's (which cancels on the wheel's way back), so that the keyboard's lane change keeps it.
 * The turn counted from the heading's far end the other way, frame by frame: the right signalled while circling a
 * roundabout to the left goes out after the exit, not never, nor at once past 326° of the ring (G-1843). Pure arithmetic.
 */

/**
 * rad: her car's heading turned this far toward the signalled side, from its far end the other way since the signal went
 * on, arms the self-cancel (about 34°). A lane change off the keyboard in the car's own model (`driveCar`, assist full)
 * turns it 10..24° at 40..80 km/h (a tap of 0.4..0.6 s each way, 3.5..4.5 m across), a turn at a crossing 90°.
 */
export const CANCEL_TURN = 0.6;
/** rad: armed and gone aside, the indicator goes out once her front wheels come back under this toward its side (about 2°). */
export const CANCEL_RELEASE = 0.04;
/**
 * m: how far the car has to go off the line it drove before the turn (at the heading's far end the other way), sideways
 * toward the signalled side, before the indicator goes out: more than a lane change's way across. What the tests check
 * (`app/test/own-car-signal-lanes.test.ts`, the car's own model): no lane change off the keyboard 3..5.5 m across puts it
 * out at 10..50 km/h every 2 km/h, taps of 0.3..0.9 s, 0.3..1.2 s between them, 15, 30 and 60 frames a second, either
 * side; a turn at a crossing at 10..30 km/h puts it out under 1.2 s after she lets go of the key, a roundabout's exit
 * at 15 and 25 km/h (37..69° right after circling left 90..450°) under 2.5 s.
 */
export const CANCEL_ASIDE = 7;

/** An angle (rad) brought into -π..π. */
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The car she drives as the app reads it each frame: its entity, her foot on the brake, the reverse gear in. */
export interface OwnCar {
  readonly id: EntityId;
  readonly braking: boolean;
  readonly reversing: boolean;
}

/** The indicator stalk: which side flashes, her car's turn since it went on, and its way aside since. */
export class HandSignal {
  side: TurnSignal = 0;
  /** rad: the heading's turn toward the signalled side since it went on (the other way negative), summed frame by frame. */
  private turned = 0;
  /** rad: the least `turned` since it went on: the far end of a turn the other way, as circling a roundabout. */
  private least = 0;
  private yaw: number | null = null;
  /** m: the car's way toward the signalled side off its line at `least`, the turn past a right angle counted as one. */
  private aside = 0;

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
   * `CANCEL_TURN` from its far end the other way, the car has gone `CANCEL_ASIDE` toward it and the wheels are back.
   */
  step(steer: number, yaw: number, moved: number): void {
    if (this.side === 0) return;
    if (this.yaw !== null) this.turned += this.side * wrap(yaw - this.yaw);
    this.yaw = yaw;
    if (this.turned < this.least) {
      this.least = this.turned;
      this.aside = 0;
    }
    const turn = this.turned - this.least;
    this.aside += moved * Math.sin(Math.min(turn, Math.PI / 2));
    const toward = this.side === -1 ? steer : -steer;
    if (turn > CANCEL_TURN && this.aside > CANCEL_ASIDE && toward < CANCEL_RELEASE) this.clear();
  }

  clear(): void {
    this.side = 0;
    this.turned = 0;
    this.least = 0;
    this.yaw = null;
    this.aside = 0;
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
  /**
   * Her car's ground position at the last frame: the metres driven between two frames for the cancel's way aside. A stalk
   * just cleared counts no metres before its next frame's heading, so the last car's position needs no forgetting.
   */
  private at: { readonly x: number; readonly z: number } | null = null;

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
