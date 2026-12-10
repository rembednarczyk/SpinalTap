import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation } from "../src";
import { P1, p1RampY } from "../src/content/alchemia/parking";
import { groundY } from "../src/content/lublin/terrain";
import { driveHeightAt } from "../src/world/drive-surface";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { attitude } from "../src/world/vehicle/frame";
import { carOn } from "../src/world/vehicle/spawn";
import type { CarState } from "../src/world/vehicle/state";
import { driveGround, placeEntity } from "../src/world/vehicle/world-car";
import { sedanBeside, teleportPlayer } from "./helpers";

/**
 * A car put down stands still on the floor it drives on (G-1168): neither thrown up by its springs
 * nor pitched over. Put on the terrain under the paving or a set piece's carriageway, level on a slope,
 * or with its springs at no compression, it jumped (v.y up to 2 m/s, pitch 0.3 rad on the street up
 * from Alchemia's ramp; 0.6 m/s breaking into a parked car), and tests that started so hung on the jump.
 */
type Car = Entity & { car: CarState };
const HOLD: InputFrame = { ...EMPTY_INPUT, drive: { throttle: 0, brake: 0, steer: 0, handbrake: true } };
/** At most this much up or down (m/s), and turned this far from how it was put (rad), standing. */
const STILL_VY = 0.05;
const STILL_TURN = 0.02;

/** The steps after it is put down: the worst vertical speed and turn from its pitch and roll then. */
const settle = (sim: Simulation, car: Car, steps: number, input: InputFrame | null = HOLD): { vy: number; turn: number } => {
  const a0 = attitude(car.car.q);
  let vy = 0;
  let turn = 0;
  for (let i = 0; i < steps; i++) {
    sim.step(input ?? undefined);
    const a = attitude(car.car.q);
    vy = Math.max(vy, Math.abs(car.car.vel.y));
    turn = Math.max(turn, Math.abs(a.pitch - a0.pitch), Math.abs(a.roll - a0.roll));
  }
  return { vy, turn };
};

/** A game with the player at the wheel of a parked car she broke into, and how it stood while she got in. */
const brokenInto = (): { sim: Simulation; car: Car; getIn: { vy: number; turn: number } } => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, sedanBeside().stand, 0);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  sim.step({ ...EMPTY_INPUT, interact: true });
  const car = [...sim.world].find((e): e is Car => e.id === sim.session.driving && e.car !== undefined);
  if (!car) throw new Error("no car broken into");
  const getIn = settle(sim, car, 900, null);
  if (sim.session.carAct) throw new Error("still getting in");
  return { sim, car, getIn };
};

describe("a car put down stands still on the floor it drives on (G-1168)", () => {
  it("a parked car she breaks into stands on its springs while she gets in, not thrown up", () => {
    const { getIn } = brokenInto();
    expect(getIn.vy).toBeLessThan(STILL_VY);
    expect(getIn.turn).toBeLessThan(STILL_TURN);
  });

  it("put down on the street, Alchemia's ramp and P-1's floor under the terrace, it neither jumps nor pitches", () => {
    const { sim, car } = brokenInto();
    const g = sim.streamer.ground;
    const spots = [
      // The street sloping down to the ramp, given the terrain under it (the paving lies over it).
      { name: "street", x: 412, z: -20, yaw: 0, from: groundY(412, -20) },
      { name: "level street", x: 70, z: -50, yaw: 1, from: groundY(70, -50) },
      // The ramp's open part (the ground dug under it) and its covered part, up and down it.
      { name: "ramp", x: 416, z: 2, yaw: 0, from: p1RampY(2) },
      { name: "covered ramp", x: 412, z: 16, yaw: Math.PI, from: p1RampY(16) },
      { name: "P-1", x: 404, z: 20, yaw: 0.4, from: P1.floor },
    ];
    for (const s of spots) {
      teleportPlayer(sim, { x: s.x, y: s.from, z: s.z }, s.yaw);
      car.car = carOn("sedan", driveGround(g), s.x, s.z, s.yaw, s.from);
      placeEntity(car, car.car);
      const floor = driveHeightAt(g, s.x, s.z, s.from);
      expect(Math.abs(car.position.y - floor), `${s.name}: put on its floor`).toBeLessThan(0.05);
      const run = settle(sim, car, 30);
      expect(run.vy, `${s.name}: v.y`).toBeLessThan(STILL_VY);
      expect(run.turn, `${s.name}: pitch and roll`).toBeLessThan(STILL_TURN);
      expect(car.car.wheels.every((w) => w.contact !== null), `${s.name}: on all four wheels`).toBe(true);
      expect(Math.abs(car.position.y - floor), `${s.name}: still on it`).toBeLessThan(0.05);
    }
  });
});
