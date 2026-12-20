import type { TurnSignal } from "@seki/core";
import type { OwnCar } from "@seki/engine";
import type { Simulation } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { feedOwnCarLamps, ownCarOf } from "../src/presenters/car-lamps";

/** A simulation as her car's lamps read it: the car she drives, its pedals as the car feels them, its gear. */
const fakeSim = () => {
  const car = { model: "sedan" as const, gear: 1, controls: { throttle: 0, brake: 0, steer: 0, handbrake: false } };
  const session: { driving: number | null } = { driving: null };
  const world = { with: () => ({ entities: session.driving === null ? [] : [{ id: session.driving, car }] }) };
  return { sim: { session, world } as unknown as Pick<Simulation, "session" | "world">, session, car };
};

describe("the lamps of the car she drives, off her pedal and gear (ADR-0134 stage 4)", () => {
  it("has no car on foot", () => {
    const { sim } = fakeSim();
    expect(ownCarOf(sim)).toBeNull();
  });

  // The threshold (BRAKE_LIT) written out, so a moved constant moves no side of the test.
  it("lights the stops past 0.05 of the brake pedal, not under it", () => {
    const { sim, session, car } = fakeSim();
    session.driving = 7;
    car.controls.brake = 0.04;
    expect(ownCarOf(sim)).toEqual({ id: 7, braking: false, reversing: false });
    car.controls.brake = 0.06;
    expect(ownCarOf(sim)).toEqual({ id: 7, braking: true, reversing: false });
    // The handbrake is no stop lamp; the throttle in a forward gear neither.
    car.controls = { throttle: 1, brake: 0, steer: 0, handbrake: true };
    expect(ownCarOf(sim)?.braking).toBe(false);
  });

  it("in reverse lights the reversing lamp, and the throttle pedal brakes", () => {
    const { sim, session, car } = fakeSim();
    session.driving = 7;
    car.gear = -1;
    car.controls.brake = 1;
    expect(ownCarOf(sim)).toEqual({ id: 7, braking: false, reversing: true });
    car.controls.throttle = 0.06;
    expect(ownCarOf(sim)?.braking).toBe(true);
    car.controls.throttle = 0.04;
    expect(ownCarOf(sim)?.braking).toBe(false);
    car.gear = 0;
    expect(ownCarOf(sim)?.reversing).toBe(false);
  });

  it("hands the renderer her car and the stalk's press each frame", () => {
    const { sim, session } = fakeSim();
    const seen: [OwnCar | null, TurnSignal][] = [];
    const sink = { set: (car: OwnCar | null, press: TurnSignal) => seen.push([car, press]) };
    feedOwnCarLamps(sink, sim, 1);
    session.driving = 7;
    feedOwnCarLamps(sink, sim, -1);
    expect(seen).toEqual([
      [null, 1],
      [{ id: 7, braking: false, reversing: false }, -1],
    ]);
  });
});
