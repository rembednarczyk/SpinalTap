import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SIM_DT, type SimContext, Simulation } from "../src";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { TAKE_CAR_PROMPT, carToTake, ownCarToEnter, useCar } from "../src/world/vehicle/car-boarding";
import { type Car, EXIT_CAR_PROMPT, exitPrompt, freshWheel, stepWheel } from "../src/world/vehicle/car-seat";
import { POLICE_CAR_ID, TAKE_POLICE_PROMPT } from "../src/world/vehicle/police-car";
import { STREET_START, carAt, sedanBeside, teleportPlayer } from "./helpers";

/**
 * The limits of getting into and out of a car, each from both sides (moved out of `vehicle-system`, ADR-0136 stage 3):
 * the reach and the speed of a car she can take, how many she leaves in the world, the speed she gets out at, how fast
 * the free look comes back and how far up she looks; and what the key takes and the wheel starts anew with.
 */
const ctxOf = (sim: Simulation, over: Partial<InputFrame> = {}): SimContext => (sim as unknown as { context(i: InputFrame): SimContext }).context({ ...EMPTY_INPUT, ...over });

const square = () => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  const player = sim.player()!;
  player.position = { ...STREET_START };
  return { sim, player };
};

/** A sedan of her own heading north, its middle `dx` metres east of her, rolling at `v` m/s. */
const own = (sim: Simulation, id: number, dx: number, v = 0): Car => {
  const car = carAt(sim, "sedan", STREET_START.x + dx, STREET_START.z, 0);
  car.vel = { x: 0, y: 0, z: v };
  const position = { x: car.pos.x, y: STREET_START.y, z: car.pos.z };
  return sim.world.add({ id, position, prevPosition: position, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity) as Car;
};

/** A sedan of the street, its side `gap` metres east of her, driving at `v` m/s. */
const street = (sim: Simulation, gap: number, v = 0): Entity => {
  const half = { w: 0.9, l: 2.2 };
  const position = { x: STREET_START.x + half.w + gap, y: STREET_START.y, z: STREET_START.z };
  return sim.world.add({ id: 880_001, position, prevPosition: position, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "vehicle", model: "sedan", tint: 0 }, vehicle: { half, v } } as Entity);
};

describe("the car she can get into", () => {
  it("stands within 2.4 m of its side", () => {
    for (const [gap, taken] of [[2.3, true], [2.5, false]] as const) {
      const { sim, player } = square();
      const car = street(sim, gap);
      expect(carToTake(ctxOf(sim), player), `${gap} m`).toBe(taken ? car : null);
    }
  });

  it("drives by at 6 m/s at most, the street's and her own", () => {
    for (const [v, taken] of [[5.9, true], [6.1, false]] as const) {
      const a = square();
      const car = street(a.sim, 1, v);
      expect(carToTake(ctxOf(a.sim), a.player), `street ${v} m/s`).toBe(taken ? car : null);
      const b = square();
      const mine = own(b.sim, 900_001, 1.5, v);
      expect(ownCarToEnter(ctxOf(b.sim), b.player), `own ${v} m/s`).toBe(taken ? mine : null);
    }
  });

  it("is one of three she has in the world: the oldest go when she takes another", () => {
    const { sim, player } = square();
    const left = [30, 40, 50, 60].map((dx, i) => own(sim, 900_001 + i, dx));
    street(sim, 1);
    sim.session.focusPrompt = TAKE_CAR_PROMPT;
    useCar(ctxOf(sim), player, null, freshWheel());
    expect(sim.session.driving).not.toBeNull();
    expect(left.map((c) => sim.world.has(c))).toEqual([false, false, true, true]);
  });
});

describe("at the wheel", () => {
  it("she gets out below 3 m/s", () => {
    for (const [v, out] of [[2.9, true], [3.1, false]] as const) {
      const { sim } = square();
      sim.session.driving = own(sim, 900_001, 10, v).id;
      expect(exitPrompt(ctxOf(sim)), `${v} m/s`).toBe(out ? EXIT_CAR_PROMPT : null);
    }
  });

  it("her free look comes back behind the car: 22% of it left a second after she lets go", () => {
    const { sim, player } = square();
    const car = own(sim, 900_001, 10);
    const wheel = freshWheel();
    stepWheel(ctxOf(sim, { lookYaw: 1 }), player, car, wheel);
    expect(player.yaw).toBeCloseTo(1, 5);
    for (let i = 0; i < 60; i++) stepWheel(ctxOf(sim), player, car, wheel);
    expect(player.yaw).toBeGreaterThan(0.2);
    expect(player.yaw).toBeLessThan(0.24);
  });

  it("she looks up and down as far as on foot, 1.25 rad", () => {
    const { sim, player } = square();
    const car = own(sim, 900_001, 10);
    for (const sign of [1, -1]) {
      stepWheel(ctxOf(sim, { lookPitch: sign * 10 }), player, car, freshWheel());
      expect(player.pitch).toBeCloseTo(sign * 1.25, 5);
    }
  });

  it("the horn's clip starts anew each press, the hand on it held", () => {
    const { sim, player } = square();
    const car = own(sim, 900_001, 10);
    const wheel = freshWheel();
    player.seated = car.id;
    const honk = (horn: boolean, steps: number): number => {
      for (let i = 0; i < steps; i++) stepWheel(ctxOf(sim, { horn }), player, car, wheel);
      return player.carPose!.t;
    };
    honk(false, 30);
    expect(honk(true, 12)).toBeCloseTo(12 * SIM_DT, 9);
    honk(false, 30);
    expect(honk(true, 1)).toBeCloseTo(SIM_DT, 9);
    expect(player.carPose!.act).toBe("horn");
  });
});

describe("the car the key takes", () => {
  it("is her own before the street's, both in reach", () => {
    const { sim, player } = square();
    const mine = own(sim, 900_001, -1.5);
    const theirs = street(sim, 1);
    expect(carToTake(ctxOf(sim), player)).toBe(theirs);
    sim.session.focusPrompt = TAKE_CAR_PROMPT;
    useCar(ctxOf(sim), player, null, freshWheel());
    expect(sim.session.driving).toBe(mine.id);
    expect(sim.world.has(theirs)).toBe(true);
  });

  it("has her look along it, whatever she looked round the last one: her own, the street's, Tessen's empty one, a parked one", () => {
    const cars: Readonly<Record<string, readonly [prompt: string, add: (sim: Simulation) => unknown]>> = {
      own: [TAKE_CAR_PROMPT, (sim) => own(sim, 900_001, 1.5)],
      street: [TAKE_CAR_PROMPT, (sim) => street(sim, 1)],
      police: [TAKE_POLICE_PROMPT, (sim) => own(sim, POLICE_CAR_ID, 1.5)],
      parked: [BREAK_IN_PROMPT, (sim) => teleportPlayer(sim, sedanBeside().stand)],
    };
    for (const [name, [prompt, add]] of Object.entries(cars)) {
      const { sim, player } = square();
      add(sim);
      if (name === "parked") sim.step();
      sim.session.focusPrompt = prompt;
      const wheel = { ...freshWheel(), look: 0.7 };
      useCar(ctxOf(sim), player, null, wheel);
      expect(sim.session.driving, name).not.toBeNull();
      expect(wheel.look, name).toBe(0);
    }
  });
});
