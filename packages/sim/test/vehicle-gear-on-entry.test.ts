import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, TAKE_CAR_PROMPT, carGear, drivenCar } from "../src";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { sedanBeside, teleportPlayer } from "./helpers";

/**
 * The gear she finds in a car she gets into (G-1841): the clip of getting in holds the car on its brake and its
 * handbrake (`HELD`), which is no driver asking the box for reverse; the box keeps its forward gear, so no reversing
 * lamp lights and the HUD reads no "R" before she touches a key, nor in a car she left in reverse. Holding the brake at a
 * stop still takes reverse.
 */
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });

const seated = (): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, sedanBeside().stand, 0);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  sim.step(press({ interact: true }));
  for (let i = 0; i < 900 && sim.session.carAct; i++) sim.step();
  expect(sim.session.driving).not.toBeNull();
  expect(sim.session.carAct).toBeNull();
  return sim;
};

describe("the gear of a car she gets into (G-1841)", () => {
  it("is a forward one after the break-in, and stays so standing with no key", () => {
    const sim = seated();
    expect(drivenCar(sim)!.gear).toBeGreaterThan(0);
    expect(carGear(drivenCar(sim)!)).toBe("1");
    for (let i = 0; i < 60; i++) sim.step();
    expect(drivenCar(sim)!.gear).toBeGreaterThan(0);
  });

  it("still takes reverse when she holds the brake at a stop, and first back on the throttle", () => {
    const sim = seated();
    for (let i = 0; i < 30; i++) sim.step(press({ moveZ: -1 }));
    expect(drivenCar(sim)!.gear).toBeLessThan(0);
    for (let i = 0; i < 30; i++) sim.step(press({ moveZ: 1 }));
    expect(drivenCar(sim)!.gear).toBeGreaterThan(0);
  });

  it("is first again in a car she left in reverse, getting back in", () => {
    const sim = seated();
    const car = drivenCar(sim)!;
    for (let i = 0; i < 30; i++) sim.step(press({ moveZ: -1 }));
    expect(car.gear).toBeLessThan(0);
    for (let i = 0; i < 30; i++) sim.step();
    sim.step(press({ interact: true }));
    for (let i = 0; i < 900 && sim.session.carAct; i++) sim.step();
    expect(sim.session.driving).toBeNull();
    expect(car.gear).toBeLessThan(0);
    for (let i = 0; i < 60 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    expect(sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
    sim.step(press({ interact: true }));
    for (let i = 0; i < 900 && sim.session.carAct; i++) sim.step();
    expect(drivenCar(sim)).toBe(car);
    expect(carGear(car)).toBe("1");
  });

  it("holds the brake with the handbrake pulled: no reverse until the handbrake goes", () => {
    const sim = seated();
    for (let i = 0; i < 30; i++) sim.step(press({ moveZ: -1, jump: true }));
    expect(drivenCar(sim)!.gear).toBeGreaterThan(0);
    for (let i = 0; i < 30; i++) sim.step(press({ moveZ: -1 }));
    expect(drivenCar(sim)!.gear).toBeLessThan(0);
  });
});
