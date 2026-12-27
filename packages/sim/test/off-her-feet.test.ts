import { type CyberwareLoadout, EMPTY_INPUT, type InputFrame } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DASH_COOLDOWN, DASH_IFRAMES, type Entity, SIM_DT, Simulation, TAKE_CAR_PROMPT } from "../src";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { STREET_START, arm, carAt, collect, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";

/**
 * Off her feet (`offHerFeet`): from the press of getting into a car to the end of getting out, and in the cinema's
 * lounger, she does nothing she does on her feet, and a button held there does nothing as she stands again.
 */
const press = (over: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...over });
const INTERACT = press({ interact: true });

const TENDONS: CyberwareLoadout = { skeleton: "kitsune_tendons" };

/** Her own car standing 2 m east of her on the open square, its prompt in focus; the dash's tendons in her legs. */
const byOwnCar = (): Simulation => {
  const sim = arm(Simulation.create({ seed: 3, crowd: "off", traffic: "off" }));
  patchDomain(sim, (d) => ({ ...d, character: { ...d.character, cyberware: TENDONS } }));
  for (const e of [...sim.world.with("ai")]) sim.world.remove(e);
  teleportPlayer(sim, STREET_START, 0);
  sim.step();
  const yaw = Math.PI;
  const car = carAt(sim, "sedan", STREET_START.x + 2, STREET_START.z, yaw);
  sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity);
  for (let i = 0; i < 10; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
  return sim;
};

/** Steps with `frame` until the act of getting in or out is over. */
const actWith = (sim: Simulation, frame: InputFrame): number => {
  let steps = 0;
  for (; steps < 900 && sim.session.carAct; steps++) sim.step(frame);
  expect(sim.session.carAct).toBeNull();
  return steps;
};

describe("the dash off her feet (G-1973)", () => {
  it("does nothing and costs nothing from the press of getting in to the end of getting out", () => {
    const sim = byOwnCar();
    const dashes = collect(sim, "Dashed");
    const perks = () => sim.player()!.perks!;
    const idle = () => expect(perks()).toMatchObject({ dash: 0, dashCooldown: 0, iframes: 0 });
    const DASH = press({ dash: true });
    sim.step(INTERACT);
    expect(sim.session.driving).not.toBeNull();
    expect(actWith(sim, DASH)).toBeGreaterThan(30);
    idle();
    for (let i = 0; i < 60; i++) sim.step(DASH);
    idle();
    sim.step(INTERACT);
    expect(sim.session.carAct?.kind).toBe("exit");
    expect(actWith(sim, DASH)).toBeGreaterThan(30);
    expect(sim.session.driving).toBeNull();
    idle();
    // Pressed at the wheel, it does not go off once she is out either; pressed on her feet it does.
    for (let i = 0; i < 30; i++) sim.step();
    idle();
    expect(dashes).toEqual([]);
    sim.step(DASH);
    expect(dashes).toHaveLength(1);
    expect(perks().iframes).toBeCloseTo(DASH_IFRAMES);
  });

  it("begun before the press ends with it, its moment of bullets passing by too; its wait runs on", () => {
    const sim = byOwnCar();
    sim.step(press({ dash: true, moveZ: 1 }));
    sim.step();
    expect(sim.player()!.perks!.iframes).toBeGreaterThan(0);
    sim.step(INTERACT);
    expect(sim.session.driving).not.toBeNull();
    expect(sim.player()!.perks).toMatchObject({ dash: 0, iframes: 0 });
    expect(sim.player()!.perks!.dashCooldown).toBeCloseTo(DASH_COOLDOWN - 2 * SIM_DT);
  });
});
