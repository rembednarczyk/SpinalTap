import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation } from "../src";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { type Quat, add, qmul, v3 } from "../src/world/vehicle/frame";
import type { CarState } from "../src/world/vehicle/state";
import { sedanBeside, teleportPlayer } from "./helpers";

/*
 * An overturned car in the save (G-1158 round 3, v57): saved while it lies, or halfway through its
 * turn back onto its wheels, a loaded game goes on as the saved one does, not waiting the lying out
 * anew nor dropping back onto its side.
 */
type Car = Entity & { car: CarState };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
type Snap = ReturnType<Simulation["snapshot"]>;

/** A game with the player at the wheel of a parked sedan (broken into, as the ramp's tests do), her car then on its roof 1.5 m up. */
const onItsRoof = (): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, sedanBeside().stand, 0);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  sim.step(press({ interact: true }));
  for (let i = 0; i < 900 && (sim.session.driving === null || sim.session.carAct); i++) sim.step();
  const c = carOf(sim);
  const roof: Quat = { w: 0, x: 0, y: 0, z: 1 };
  c.q = qmul(c.q, roof);
  c.pos = add(c.pos, v3(0, 1.5, 0));
  return sim;
};

const carOf = (sim: Simulation): CarState => {
  const e = [...sim.world].find((x): x is Car => x.id === sim.session.driving && x.car !== undefined);
  if (!e) throw new Error("not at the wheel");
  return e.car;
};

const reloaded = (sim: Simulation): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as Snap, undefined, "off", "off");

/** Steps both games `steps` steps; the farthest their cars' centres and attitudes part at any step. */
const apart = (a: Simulation, b: Simulation, steps: number): number => {
  let most = 0;
  for (let i = 0; i < steps; i++) {
    a.step();
    b.step();
    const [p, q] = [carOf(a), carOf(b)];
    most = Math.max(most, Math.hypot(p.pos.x - q.pos.x, p.pos.y - q.pos.y, p.pos.z - q.pos.z), Math.abs(p.q.w - q.q.w), Math.abs(p.q.x - q.q.x), Math.abs(p.q.y - q.q.y), Math.abs(p.q.z - q.q.z));
  }
  return most;
};

describe("an overturned car in the save (G-1158 round 3, v57)", () => {
  it("saved while it lies, loaded it lies the rest of the wait out and turns back as the saved game does", () => {
    const sim = onItsRoof();
    for (let i = 0; i < 600 && (carOf(sim).overturned ?? 0) < 1.45; i++) sim.step();
    expect(carOf(sim).overturned).toBeGreaterThan(1.4);
    const loaded = reloaded(sim);
    expect(carOf(loaded).overturned).toBe(carOf(sim).overturned);
    expect(apart(sim, loaded, 300)).toBeLessThan(1e-6);
    expect(carOf(sim).righting ?? carOf(sim).overturned).toBeUndefined();
  });

  it("saved halfway through its turn back, loaded it turns on from there as the saved game does", () => {
    const sim = onItsRoof();
    for (let i = 0; i < 900 && (carOf(sim).righting?.t ?? 0) < 0.4; i++) sim.step();
    expect(carOf(sim).righting?.t).toBeGreaterThan(0.39);
    const loaded = reloaded(sim);
    expect(carOf(loaded).righting).toEqual(carOf(sim).righting);
    expect(apart(sim, loaded, 300)).toBeLessThan(1e-6);
  });
});
