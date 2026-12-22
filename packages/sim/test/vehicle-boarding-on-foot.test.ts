import { EMPTY_INPUT, type InputFrame, type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BREAK_IN_PROMPT, type Entity, Simulation, TAKE_CAR_PROMPT, aabbFromCenter, ground, metroStation } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { driveHeightAt } from "../src/world/drive-surface";
import { lanePose } from "../src/world/traffic";
import { POLICE_CAR_PLACE, TAKE_POLICE_PROMPT } from "../src/world/vehicle/police-car";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { reload, roundTrip } from "./contract-save-helpers";
import { STREET_START, armedSim, carAt, collect, sedanBeside, teleportPlayer } from "./helpers";

/**
 * Getting into a car or a metro train ends whatever she was doing on her feet (G-1933, G-1934). The movement and the
 * player's control leave her be at the wheel, so a pull-up onto a ledge, a climb, a roll or a jump asked for waited
 * there for the whole drive and went on as she got out: the pull-up put her back where she had got in, the climb left
 * her unable to walk.
 */
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const INTERACT = press({ interact: true });
const away = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const quiet = (): Simulation => Simulation.create({ seed: 3, crowd: "off", traffic: "off" });

const untilPrompt = (sim: Simulation, prompt: string): Simulation => {
  for (let i = 0; i < 300 && sim.session.focusPrompt !== prompt; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(prompt);
  return sim;
};
/** Steps through the clip of getting in or out. */
const untilActDone = (sim: Simulation): void => {
  for (let i = 0; i < 900 && sim.session.carAct; i++) sim.step();
  expect(sim.session.carAct).toBeNull();
};

/** A car of her own standing at (x, z). */
const ownCar = (sim: Simulation, x: number, z: number, yaw: number): void => {
  const car = carAt(sim, "sedan", x, z, yaw);
  const id = PLAYER_CAR_ID_BASE;
  sim.world.add({ id, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity);
};

const byOwnCar = (): Simulation => {
  const sim = quiet();
  teleportPlayer(sim, STREET_START, 0);
  sim.step();
  // Facing south, where the square is clear for a drive.
  ownCar(sim, STREET_START.x + 2, STREET_START.z, Math.PI);
  return untilPrompt(sim, TAKE_CAR_PROMPT);
};

const byParkedCar = (): Simulation => {
  const sim = quiet();
  teleportPlayer(sim, sedanBeside().stand, 0);
  return untilPrompt(sim, BREAK_IN_PROMPT);
};

const byPoliceCar = (): Simulation => {
  const sim = quiet();
  const { x, z, yaw } = POLICE_CAR_PLACE;
  const door = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };
  teleportPlayer(sim, { ...door, y: driveHeightAt(sim.streamer.ground, door.x, door.z) + 0.05 }, yaw - Math.PI / 2);
  return untilPrompt(sim, TAKE_POLICE_PROMPT);
};

/** In the way of a car on Aleja Tysiąclecia, which stops for her (as `vehicle-carjack.test.ts`). */
const byStreetCar = (): Simulation => {
  const sim = armedSim({ seed: 3, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8, 8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(820, 352), 0);
  type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
  for (let i = 0; i < 200; i++) {
    sim.step();
    const car = [...sim.world].filter((e): e is Car => e.vehicle !== undefined && e.vehicle.v > 4 && e.view?.kind === "vehicle" && e.view.model !== "trolleybus").sort((a, b) => a.id - b.id)[0];
    if (!car) continue;
    const pose = lanePose(TRAFFIC_ROUTES[car.vehicle.route]!, car.vehicle.s + car.vehicle.half.l + 6);
    teleportPlayer(sim, { x: pose.x, y: car.position.y, z: pose.z }, car.yaw + Math.PI);
    return untilPrompt(sim, TAKE_CAR_PROMPT);
  }
  throw new Error("no car on the avenue");
};

/** Everything of hers on foot at once that can be: held on a ledge (which nothing but time ends), rolling, a jump asked for, aiming from a crouch. */
const busy = (sim: Simulation): void => {
  const p = sim.player()!;
  const at = { ...p.position };
  p.mantle = { from: at, to: at, duration: 60, t: 0 };
  p.roll = { t: 0.1, dir: { x: 1, z: 0 }, cooldown: 2 };
  p.dodge = { t: 0.1, dir: { x: 1, z: 0 }, cooldown: 2 };
  p.jump = { coyote: 0, buffer: 0.12 };
  p.landing = 1;
  p.airPeak = at.y + 3;
  p.fall = 0;
  p.perks!.dash = 0.15;
  Object.assign(p.posture!, { crouched: true, amount: 1, prevAmount: 1, sprinting: true, aiming: true, aim: 1, prevAim: 1 });
  Object.assign(p.melee!, { guard: true, parry: 0.1 });
};

/** What of her on foot is left on her, by name: nothing when she sits. */
const onFoot = (p: Entity): string[] => {
  const left = (["mantle", "climb", "ladderOff", "roll", "dodge", "landing", "airPeak", "fall"] as const).filter((k) => p[k] !== undefined) as string[];
  if ((p.jump?.buffer ?? 0) > 0) left.push("jump");
  if ((p.perks?.dash ?? 0) > 0) left.push("dash");
  const q = p.posture!;
  if (q.crouched || q.amount > 0) left.push("crouch");
  if (q.sprinting) left.push("sprint");
  if (q.aiming || q.aim > 0) left.push("aim");
  if (p.melee!.guard) left.push("guard");
  return left;
};

const CARS = [
  ["her own car", byOwnCar],
  ["a parked car broken into", byParkedCar],
  ["a car from the street", byStreetCar],
  ["Tessen's patrol car", byPoliceCar],
] as const;

describe("nothing of her on foot goes with her into a car (G-1933)", () => {
  it.each(CARS)("%s", (_name, beside) => {
    const sim = beside();
    busy(sim);
    sim.step(INTERACT);
    expect(sim.session.driving).not.toBeNull();
    // The crouch and the aim ease out as she walks to the door; the rest ends at once.
    expect(onFoot(sim.player()!).filter((k) => k !== "crouch" && k !== "aim")).toEqual([]);
    untilActDone(sim);
    expect(sim.player()!.seated).toBe(sim.session.driving);
    expect(onFoot(sim.player()!)).toEqual([]);
    const loaded = reload(sim);
    expect(loaded.session.driving).not.toBeNull();
    expect(onFoot(loaded.player()!)).toEqual([]);
  });

  it("the metro", () => {
    const sim = quiet();
    const a = metroStation("shinsekai").entrances[0];
    teleportPlayer(sim, a.ticket, a.ticketYaw);
    sim.step();
    sim.step();
    busy(sim);
    sim.enqueue({ type: "travel-metro", to: "doki" });
    sim.step();
    expect(sim.session.passenger).not.toBeNull();
    expect(onFoot(sim.session.passenger!)).toEqual([]);
    for (let i = 0; i < 3600 && sim.session.passenger; i++) sim.step();
    expect(away(sim.player()!.position, metroStation("doki").arrival)).toBeLessThan(0.05);
    expect(onFoot(sim.player()!)).toEqual([]);
  });

  it("not a body on her shoulder either: with one the key is the body's", () => {
    const sim = byParkedCar();
    const p = sim.player()!;
    const downed = { playerAt: { ...p.position }, fought: false, found: false, reported: false, finder: null, wake: 0, dead: false, lookedBy: [], carried: true, hidden: false, frame: null };
    sim.world.add({ id: 990001, position: { ...p.position }, prevPosition: { ...p.position }, yaw: 0, prevYaw: 0, pitch: 0, health: { current: 10, max: 10 }, body: { radius: 0.3, height: 1.8 }, unconscious: true, downed } as unknown as Entity);
    sim.session.carrying = 990001;
    sim.step();
    expect(sim.session.focusPrompt).not.toBe(BREAK_IN_PROMPT);
    sim.step(INTERACT);
    expect(sim.session.driving).toBeNull();
  });
});

describe("getting into a car in the middle of a pull-up (G-1933)", () => {
  it("leaves her by the car she drove off, not where she got in", () => {
    const sim = byOwnCar();
    // A wall of 1.6 m ahead of her, clear of the car at her side: she jumps at it and catches its edge.
    const at = { x: STREET_START.x, y: STREET_START.y + 0.8, z: STREET_START.z + 1.7 };
    sim.world.add({ id: 990003, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(at, { x: 1, y: 1.6, z: 2 }) } as Entity);
    sim.step(press({ jump: true, moveZ: 1 }));
    for (let i = 0; i < 30 && !sim.player()!.mantle; i++) sim.step(press({ moveZ: 1 }));
    expect(sim.player()!.mantle).toBeDefined();
    expect(sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
    const from = { ...sim.player()!.position };
    sim.step(INTERACT);
    untilActDone(sim);
    const car = [...sim.world].find((e) => e.id === sim.session.driving)!;
    for (let i = 0; i < 180; i++) sim.step(press({ moveZ: 1 }));
    for (let i = 0; i < 600 && Math.hypot(car.car!.vel.x, car.car!.vel.z) > 0.3; i++) sim.step(press({ jump: true }));
    expect(away(car.position, from)).toBeGreaterThan(10);
    sim.step(INTERACT);
    untilActDone(sim);
    expect(sim.session.driving).toBeNull();
    for (let i = 0; i < 60; i++) sim.step();
    expect(away(sim.player()!.position, car.position)).toBeLessThan(2.5);
  });
});

describe("getting into a car from a ladder (G-1934)", () => {
  const LADDER = 990002;
  const foot = STREET_START;
  /** A ladder of 4 m at the square, facing north, and her car standing 2.4 m south of it. */
  const scene = (): Simulation => {
    const sim = quiet();
    teleportPlayer(sim, { ...foot, z: foot.z - 0.3 }, 0);
    sim.step();
    const y = sim.player()!.position.y;
    const ladder = { key: "test-ladder", x: foot.x, z: foot.z, yaw: 0, bottom: y, top: y + 4, exit: { x: foot.x, y: y + 4, z: foot.z + 1 } };
    sim.world.add({ id: LADDER, position: { x: foot.x, y, z: foot.z }, prevPosition: { x: foot.x, y, z: foot.z }, yaw: 0, prevYaw: 0, pitch: 0, ladder } as Entity);
    ownCar(sim, foot.x + 0.5, foot.z - 2.4, Math.PI / 2);
    return sim;
  };
  const climbing = (): Simulation => {
    const sim = scene();
    for (let i = 0; i < 40; i++) sim.step(press({ moveZ: 1 }));
    expect(sim.player()!.climb).toBeDefined();
    return untilPrompt(sim, TAKE_CAR_PROMPT);
  };
  const removeLadder = (sim: Simulation): void => {
    sim.world.remove([...sim.world].find((e) => e.id === LADDER)!);
  };
  const getsOutAndWalks = (sim: Simulation): number => {
    for (let i = 0; i < 30; i++) sim.step();
    sim.step(INTERACT);
    untilActDone(sim);
    expect(sim.session.driving).toBeNull();
    const at = { ...sim.player()!.position };
    for (let i = 0; i < 60; i++) sim.step(press({ moveZ: -1 }));
    return away(sim.player()!.position, at);
  };

  it("lets go of the rungs, and she walks once out again, the ladder gone meanwhile or not", () => {
    for (const gone of [false, true]) {
      const sim = climbing();
      const letGo = collect<{ on: boolean }>(sim, "LadderClimb");
      sim.step(INTERACT);
      expect(sim.player()!.climb).toBeUndefined();
      expect(letGo.map((e) => e.on)).toEqual([false]);
      untilActDone(sim);
      if (gone) removeLadder(sim);
      expect(getsOutAndWalks(sim)).toBeGreaterThan(1);
    }
  });

  it("does not take hold of it on her walk to the door, forward held", () => {
    const sim = scene();
    untilPrompt(sim, TAKE_CAR_PROMPT);
    const climbs = collect(sim, "LadderClimb");
    sim.step(INTERACT);
    let closest = Infinity;
    for (let i = 0; i < 900 && sim.session.carAct; i++) {
      // Her way by the ladder's foot, facing it.
      if (i === 5) Object.assign(sim.player()!, { position: { ...sim.player()!.position, x: foot.x, z: foot.z - 0.3 }, yaw: 0 });
      closest = Math.min(closest, away(sim.player()!.position, foot));
      sim.step(press({ moveZ: 1 }));
    }
    expect(closest).toBeLessThan(0.6);
    expect(climbs).toEqual([]);
    expect(sim.player()!.climb).toBeUndefined();
  });

  it("a climber whose ladder has streamed out drops, with no other ladder in the world", () => {
    const sim = climbing();
    for (let i = 0; i < 30; i++) sim.step(press({ moveZ: 1 }));
    const high = sim.player()!.position.y;
    expect(high - foot.y).toBeGreaterThan(0.5);
    for (const l of [...sim.world.with("ladder")]) sim.world.remove(l);
    const events = collect<{ on: boolean }>(sim, "LadderClimb");
    sim.step();
    expect(sim.player()!.climb).toBeUndefined();
    expect(events.map((e) => e.on)).toEqual([false]);
    for (let i = 0; i < 120; i++) sim.step();
    expect(sim.player()!.position.y).toBeLessThan(high - 0.5);
  });
});

describe("a game saved at the wheel after such a boarding, before the fix (G-1933, G-1934)", () => {
  it("loads with nothing of her on foot left", () => {
    const sim = byParkedCar();
    sim.step(INTERACT);
    untilActDone(sim);
    const p = sim.player()!;
    busy(sim);
    delete p.mantle;
    p.climb = { ladder: "alchemia-pavilion", speed: 0, settle: { from: { ...p.position }, fromYaw: 0, y: p.position.y, over: false, duration: 0.3, t: 0.1 } };
    const save: SaveSnapshot = roundTrip(sim.snapshot(null, "t", ""));
    const loaded = Simulation.fromSnapshot(save);
    expect(loaded.session.driving).not.toBeNull();
    expect(onFoot(loaded.player()!).filter((k) => !["crouch", "sprint", "aim", "guard"].includes(k))).toEqual([]);
    for (let i = 0; i < 60; i++) loaded.step();
    expect(onFoot(loaded.player()!)).toEqual([]);
  });
});
