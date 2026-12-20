import type { TurnSignal } from "@seki/core";
import type { OwnCar } from "@seki/engine";
import { type Simulation, drivenCar } from "@seki/sim";

/**
 * The lamps of the car she drives (ADR-0134 stage 4), read off the simulation as the car's sounds are (`car-audio.ts`):
 * her pedal and her gear, not the car's motion. Her foot on the brake past `BRAKE_LIT` lights the stops; the reverse
 * gear lights the reversing lamp. In reverse the pedals swap (`automatic`): the throttle pedal brakes.
 */

/** The brake pedal's share (0..1, as the car feels it, eased) past which the stops light: the switch at its first travel. */
export const BRAKE_LIT = 0.05;

/** The car she drives as its lamps read it, null on foot. */
export const ownCarOf = (sim: Pick<Simulation, "session" | "world">): OwnCar | null => {
  const id = sim.session.driving;
  const car = drivenCar(sim);
  if (id === null || !car) return null;
  const reversing = car.gear < 0;
  const pedal = reversing ? car.controls.throttle : car.controls.brake;
  return { id, braking: pedal > BRAKE_LIT, reversing };
};

/** What the app hands the lamps to: the renderer's `vehicles.own`. */
export interface OwnCarLampsSink {
  set(car: OwnCar | null, press: TurnSignal): void;
}

/** Each frame: the car she drives and the indicator stalk's press since the last one (`BrowserInput.stalk`). */
export const feedOwnCarLamps = (sink: OwnCarLampsSink, sim: Pick<Simulation, "session" | "world">, press: TurnSignal): void =>
  sink.set(ownCarOf(sim), press);
