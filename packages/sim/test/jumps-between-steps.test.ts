import { EMPTY_INPUT, type EntityId, type RenderPort, type Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, RenderSync, Simulation, metroStation } from "../src";
import { STREET_START, carAt, teleportPlayer } from "./helpers";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { type Slow, slowed } from "./car-pace-scene";
import { reload } from "./contract-save-helpers";
import { called, crewOf, stage, tenOClock, until, unitOf } from "./police-crew-scene";

/*
 * Whoever the simulation puts elsewhere at once (into the seat of a car, off a train, onto a lounger) is drawn there at
 * once: between two steps the renderer goes half way from one to the other, and half way through such a jump she lay
 * half a metre aside, turned a quarter, for a frame (G-2119). The mark of a jump is the simulation's own: who moves an
 * entity at once sets its last step's place and heading too; a fast move (a sprint, a throw, a car) leaves them.
 */
const INTERACT = { ...EMPTY_INPUT, interact: true };

/** Everyone as drawn `alpha` of the way between the last two steps. */
const picture = () => {
  const drawn = new Map<EntityId, Transform>();
  const calls: Record<string, unknown> = { spawn: (id: EntityId, _v: unknown, t: Transform) => drawn.set(id, t), updateTransform: (id: EntityId, t: Transform) => drawn.set(id, t) };
  const sync = new RenderSync(new Proxy(calls, { get: (o, k: string) => o[k] ?? (() => undefined) }) as unknown as RenderPort);
  return (sim: Simulation, id: EntityId, alpha: number): Transform => (sync.sync(sim.world, alpha), drawn.get(id)!);
};
const turned = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const apart = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Draws `id` half way through each step and at its end: how far apart and how much turned, at the most, where she is and where her pose at the car has her. */
const watch = (sim: Simulation, id: () => EntityId | undefined) => {
  const draw = picture();
  const most = { place: 0, turn: 0, seat: 0, poseTurn: 0 };
  return {
    most,
    look: (): void => {
      const who = id();
      if (who === undefined || ![...sim.world].some((e) => e.id === who)) return;
      const [mid, end] = [draw(sim, who, 0.5), draw(sim, who, 1)];
      most.place = Math.max(most.place, apart(mid.position, end.position));
      most.turn = Math.max(most.turn, turned(mid.yaw, end.yaw));
      if (!mid.car || !end.car) return;
      most.seat = Math.max(most.seat, apart(mid.car.seat, end.car.seat));
      most.poseTurn = Math.max(most.poseTurn, turned(mid.car.yaw, end.car.yaw));
    },
  };
};
/** Half a step at a walk and at the turn on the spot; a jump is a metre and a half and a radian and a half. */
const SMOOTH = { place: 0.06, turn: 0.12, seat: 0.06, poseTurn: 0.06 };
const smooth = (most: typeof SMOOTH): void => {
  for (const k of Object.keys(SMOOTH) as (keyof typeof SMOOTH)[]) expect(most[k], k).toBeLessThan(SMOOTH[k]);
};

const stepLook = (sim: Simulation, look: () => void): void => {
  sim.step();
  look();
};

/** She by a car of hers, its driver's door on her side or the other. */
const byCar = (yaw: number): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, STREET_START, 0);
  sim.step();
  const [x, z] = [STREET_START.x + 2, STREET_START.z];
  const car = carAt(sim, "sedan", x, z, yaw);
  sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity);
  sim.step();
  sim.step();
  return sim;
};

describe("a jump is drawn at once (G-2119)", () => {
  it.each([["door", Math.PI, "none"], ["far door", 0, "none"], ["door", Math.PI, "overdrive"]] as const)("into a car by the %s (facing %s) and out of it, the world slowed: %s", (_side, yaw, slow: Slow) => {
    const sim = byCar(yaw);
    slowed(sim, slow);
    const { most, look } = watch(sim, () => sim.player()!.id);
    const act = (): void => {
      sim.step(INTERACT);
      look();
      for (let i = 0; i < 900 && sim.session.carAct; i++) {
        sim.step();
        look();
      }
    };
    act();
    expect(sim.player()!.seated).toBeDefined();
    for (let i = 0; i < 5; i++) stepLook(sim, look);
    act();
    expect(sim.player()!.seated).toBeUndefined();
    for (let i = 0; i < 5; i++) stepLook(sim, look);

    smooth(most);
  });

  it("loaded at the wheel and in the clip of getting in", () => {
    const sim = byCar(Math.PI);
    sim.step(INTERACT);
    for (let i = 0; i < 900 && sim.player()!.seated === undefined; i++) sim.step();
    for (const steps of [10, 300]) {
      for (let i = 0; i < steps; i++) sim.step();
      const loaded = reload(sim);
      const { most, look } = watch(loaded, () => loaded.player()!.id);
      look();
      for (let i = 0; i < 5; i++) stepLook(loaded, look);
      smooth(most);
    }
  });

  it("off the metro at the other station", () => {
    const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
    const a = metroStation("shinsekai").entrances[0];
    teleportPlayer(sim, a.ticket, a.ticketYaw);
    for (let i = 0; i < 2; i++) sim.step();
    const { most, look } = watch(sim, () => sim.player()?.id);
    sim.enqueue({ type: "travel-metro", to: "doki" });
    sim.step();
    for (let i = 0; i < 3600 && sim.session.passenger; i++) sim.step();
    look();
    for (let i = 0; i < 5; i++) stepLook(sim, look);
    smooth(most);
  });

  it("a patrol car's crew out by its doors and back in", () => {
    tenOClock();
    const sim = called(9);
    const both = [0, 1].map((i) => watch(sim, () => crewOf(sim)[i]?.id));
    until(sim, () => (both.forEach((w) => w.look()), stage(sim) === "engage" && unitOf(sim)!.acts.length === 0));
    until(sim, () => (both.forEach((w) => w.look()), stage(sim) !== "engage" && unitOf(sim)!.crew.length === 0));
    for (const { most } of both) smooth(most);
  });
});

it("a fast move is drawn between the steps still: at a run, and at the wheel at 40 m/s", () => {
  const sim = byCar(Math.PI);
  const draw = picture();
  /** The step's way (m), and the share of it done in the picture a quarter into it. */
  const step = (moves: Partial<typeof EMPTY_INPUT>): { way: number; share: number } => {
    const from = { ...sim.player()!.position };
    sim.step({ ...EMPTY_INPUT, ...moves });
    const p = sim.player()!;
    return { way: apart(from, p.position), share: apart(from, draw(sim, p.id, 0.25).position) / apart(from, p.position) };
  };
  for (let i = 0; i < 20; i++) step({ moveZ: -1, sprint: true });
  const run = step({ moveZ: -1, sprint: true });
  expect(run.way).toBeGreaterThan(0.05);
  expect(run.share).toBeCloseTo(0.25, 3);
  teleportPlayer(sim, STREET_START, 0);
  sim.step();
  sim.step(INTERACT);
  for (let i = 0; i < 900 && (sim.session.carAct || i === 0); i++) sim.step();
  const car = [...sim.world].find((e) => e.id === sim.session.driving)!;
  car.car!.vel = { x: 0, y: 0, z: -40 };
  step({ moveZ: 1 });
  const drive = step({ moveZ: 1 });
  expect(drive.way).toBeGreaterThan(0.5);
  expect(drive.share).toBeCloseTo(0.25, 2);
});
