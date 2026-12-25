import { type DomainEvents, type DomainState, EMPTY_INPUT, type ItemInstance, type SaveSnapshot, VEHICLE_SIZE, type Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { TAKE_CAR_PROMPT } from "../src/world/vehicle/car-boarding";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { PARKED_CARS } from "../src/content/parked-cars";
import { BREAK_IN_PROMPT, DRIVE_OFF } from "../src/world/vehicle/break-in";
import { camera, patrol as guardAt } from "./takedown-scenes";
import { press, record } from "./strike-helpers";
import { armedSim, carAt, run, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";

/*
 * Her deeds on foot by a parked car (ADR-0116 stage 8d2), at the row of cars parked across the kerb west of Aleja
 * Tysiąclecia (seed 3, some 120 m from any patrol car's beat, so no crew sees it): a blow or a shot that smashes the
 * car is `vandalism`, the window smashed to get in is `carBreakIn`, and only driving the car off is a theft (stage 8a).
 * Each is heat 1 once a guard of Tessen sees it; a guard already fighting her phones nothing in (the lesson of 8d1).
 */

const GUARD = 9001;
const CAR = PARKED_CARS.find((c) => Math.abs(c.x - 763.17) < 0.05 && Math.abs(c.z - 410.87) < 0.05)!;
const AHEAD = { x: Math.sin(CAR.yaw), z: Math.cos(CAR.yaw) };
/** Where she stands `gap` m off the car's front, facing it. */
const before = (gap: number): Vec3 => {
  const out = VEHICLE_SIZE[CAR.model].length / 2 + gap;
  return ground(CAR.x + AHEAD.x * out, CAR.z + AHEAD.z * out, CAR.y + 0.05);
};
const FACING_CAR = Math.atan2(-AHEAD.x, -AHEAD.z);
/** 6 m to her side, on her level (the row's kerb); and the way from there back to her. */
const aside = (at: Vec3): Vec3 => ({ x: at.x + AHEAD.z * 6, y: at.y, z: at.z - AHEAD.x * 6 });
const TO_HER = Math.atan2(-AHEAD.z, AHEAD.x);

const reported = (sim: Simulation): DomainEvents["CrimeReported"][] => record(sim, "CrimeReported");

/** The baton in the melee slot, drawn. */
const withBaton = (d: DomainState): DomainState => {
  const baton: ItemInstance = { uid: "i9", def: "baton", rarity: "common" };
  return { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: d.inventory.nextUid + 1 }, equipment: { ...d.equipment, melee: "i9", active: "melee" } };
};

/** Her `gap` m off the car's front, facing it, with Tessen at `tessen`; with `watched`, a guard of Tessen 6 m to her side, facing her. */
const byTheCar = (gap: number, watched: boolean, tessen = 0): Simulation => {
  const sim = armedSim({ seed: 3, crowd: "off", traffic: "off" });
  patchDomain(sim, (d) => ({ ...d, reputation: { ...d.reputation, tessen } }));
  const at = before(gap);
  teleportPlayer(sim, at, FACING_CAR);
  sim.step();
  if (watched) guardAt(sim, GUARD, aside(sim.player()!.position), TO_HER);
  return sim;
};

/** Breaks into the car from its front (the prompt up first). */
const breakIn = (sim: Simulation): void => {
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(BREAK_IN_PROMPT);
  sim.step({ ...EMPTY_INPUT, interact: true });
  expect(sim.session.driving).not.toBeNull();
};

/** Steps on till she is at the wheel (the act of getting in over). */
const atTheWheel = (sim: Simulation): void => {
  for (let i = 0; i < 600 && sim.session.carAct; i++) sim.step();
  expect(sim.session.carAct).toBeNull();
};

const brokenFlags = (sim: Simulation): string[] => sim.domain.flags.filter((f) => f.startsWith("car-broken:"));

/** Drives on (reverse with `back`) till the car is `DRIVE_OFF` from where it stood or `n` steps went by; the distance it made. */
const driveOff = (sim: Simulation, back: boolean, n = 600): number => {
  const car = (): Vec3 => [...sim.world].find((e) => e.id === sim.session.driving)!.position;
  const gone = (): number => Math.hypot(car().x - CAR.x, car().z - CAR.z);
  for (let i = 0; i < n && gone() < DRIVE_OFF + 0.5; i++) sim.step({ ...EMPTY_INPUT, drive: { throttle: back ? 0 : 1, brake: back ? 1 : 0, steer: 0, handbrake: false } });
  return gone();
};

describe("a car broken into before Tessen's eyes, but not driven off (ADR-0116 stage 8d2)", () => {
  it("a guard of Tessen sees the window smashed: carBreakIn, heat 1; no theft while the car stays where it stood", () => {
    const sim = byTheCar(0.8, true);
    const seen = reported(sim);
    breakIn(sim);
    expect(seen).toEqual([expect.objectContaining({ crime: "carBreakIn", channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    atTheWheel(sim);
    run(sim, 300);
    expect(seen.map((r) => r.crime)).toEqual(["carBreakIn"]);
    expect(brokenFlags(sim)).toHaveLength(1);
  });

  it("nobody sees the break-in; driven off past a guard of Tessen, the car is stolen: theft, heat 1", () => {
    const sim = byTheCar(0.8, false);
    const seen = reported(sim);
    breakIn(sim);
    atTheWheel(sim);
    expect(seen).toEqual([]);
    expect(brokenFlags(sim)).toHaveLength(1);
    const front = before(5);
    guardAt(sim, GUARD, { ...front, y: CAR.y }, FACING_CAR);
    const gone = driveOff(sim, true);
    expect(gone).toBeGreaterThanOrEqual(DRIVE_OFF);
    expect(brokenFlags(sim)).toEqual([]);
    expect(seen).toEqual([expect.objectContaining({ crime: "theft", channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });
});

describe("a parked car smashed before Tessen's eyes (ADR-0116 stage 8d2)", () => {
  it("a blow of the baton on the car with a guard of Tessen watching: vandalism, heat 1, once for the car", () => {
    const sim = byTheCar(0.6, true);
    patchDomain(sim, withBaton);
    run(sim, 30);
    const seen = reported(sim);
    for (let i = 0; i < 3; i++) run(sim, 50, press({ fire: true }));
    expect(seen).toEqual([expect.objectContaining({ crime: "vandalism", channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("the same blows with nobody about bring nothing", () => {
    const sim = byTheCar(0.6, false);
    patchDomain(sim, withBaton);
    run(sim, 30);
    const seen = reported(sim);
    for (let i = 0; i < 3; i++) run(sim, 50, press({ fire: true }));
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  // A control, not a proof: it holds before stage 8d2 as well (`patrolWitness` skips the alerted since 8a); it keeps the lesson of 8d1.
  it("a guard of Tessen already fighting her does not phone the blow in (he fights, he does not call)", () => {
    const sim = byTheCar(0.6, true);
    patchDomain(sim, withBaton);
    const guard = [...sim.world].find((e) => e.id === GUARD)!;
    guard.ai!.alerted = true;
    const seen = reported(sim);
    run(sim, 50, press({ fire: true }));
    expect(seen.filter((r) => r.crime === "vandalism")).toEqual([]);
  });

  it("a shot into the car before a camera of Tessen's: the gunfire and the car smashed, both reported, heat 1", () => {
    // A guard hears the shot and fights (`alertNearbyGangers`): he phones nothing in, so the camera is the witness.
    const sim = byTheCar(4, false);
    const p = sim.player()!;
    camera(sim, GUARD, aside(p.position), TO_HER);
    run(sim, 30);
    const seen = reported(sim);
    const shots = record(sim, "ShotFired");
    const dist = Math.hypot(CAR.x - p.position.x, CAR.z - p.position.z);
    p.pitch = Math.atan2(p.position.y + 1.4 - (CAR.y + 0.8), dist);
    sim.step(press({ fire: true }));
    expect(shots).toHaveLength(1);
    expect(seen.map((r) => r.crime).sort()).toEqual(["gunfire", "vandalism"]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });
});

/** A save of `sim` loaded (crowd and traffic off, as the scene). */
const load = (sim: Simulation): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot, undefined, "off", "off");

/** One of her cars (a sedan) under `id`, `dx` m along the row from the car, as one she drove and left there. */
const herCar = (sim: Simulation, id: number, dx: number): void => {
  const x = CAR.x + AHEAD.z * dx;
  const z = CAR.z - AHEAD.x * dx;
  const car = carAt(sim, "sedan", x, z, CAR.yaw, ground(x, z, CAR.y + 2).y + 1);
  sim.world.add({ id, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw: CAR.yaw, prevYaw: CAR.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity);
};

/** Her two cars left before (ids `PLAYER_CAR_ID_BASE` and +1), then the break-in unseen (the car gets +2); the oldest retired: a gap in the ids. */
const gapAfterBreakIn = (): Simulation => {
  const sim = armedSim({ seed: 3, crowd: "off", traffic: "off" });
  herCar(sim, PLAYER_CAR_ID_BASE, 30);
  herCar(sim, PLAYER_CAR_ID_BASE + 1, 40);
  teleportPlayer(sim, before(0.8), FACING_CAR);
  sim.step();
  breakIn(sim);
  atTheWheel(sim);
  expect(sim.session.driving).toBe(PLAYER_CAR_ID_BASE + 2);
  sim.world.remove([...sim.world].find((e) => e.id === PLAYER_CAR_ID_BASE)!);
  return sim;
};

describe("a break-in not driven off yet, through a save (ADR-0116 stage 8d2)", () => {
  it("a gap in her cars' ids: loaded, the car broken into keeps its break-in under its new id, and driven off it is a theft", () => {
    const sim = load(gapAfterBreakIn());
    expect(sim.session.driving).toBe(PLAYER_CAR_ID_BASE + 1);
    expect(brokenFlags(sim)).toEqual([expect.stringMatching(new RegExp(`^car-broken:${PLAYER_CAR_ID_BASE + 1}@`))]);
    guardAt(sim, GUARD, { ...before(5), y: CAR.y }, FACING_CAR);
    const seen = reported(sim);
    expect(driveOff(sim, true)).toBeGreaterThanOrEqual(DRIVE_OFF);
    expect(seen).toEqual([expect.objectContaining({ crime: "theft", witnessId: GUARD })]);
    expect(brokenFlags(sim)).toEqual([]);
  });

  it("a gap in the ids and a newer car of hers driven: loaded, that car is no theft, the break-in stays with the car broken into", () => {
    const sim = gapAfterBreakIn();
    herCar(sim, PLAYER_CAR_ID_BASE + 3, 60);
    sim.session.driving = PLAYER_CAR_ID_BASE + 3;
    sim.player()!.seated = PLAYER_CAR_ID_BASE + 3;
    const loaded = load(sim);
    expect(loaded.session.driving).toBe(PLAYER_CAR_ID_BASE + 2);
    const seen = reported(loaded);
    const crimes: string[] = [];
    loaded.bus.on("WitnessCalling", (e) => crimes.push(e.crime));
    guardAt(loaded, GUARD, { ...before(5), y: CAR.y }, FACING_CAR);
    run(loaded, 60);
    expect(seen.filter((r) => r.crime === "theft")).toEqual([]);
    expect(brokenFlags(loaded)).toEqual([expect.stringMatching(new RegExp(`^car-broken:${PLAYER_CAR_ID_BASE + 1}@`))]);
  });
});

describe("the theft of a car she broke into (ADR-0116 stage 8d2)", () => {
  it("both before a camera of Tessen's, the theft past the report's cooldown: heat stays 1, as a theft alone (stage 8a)", () => {
    const sim = byTheCar(0.8, false);
    const front = before(6);
    camera(sim, GUARD, { ...front, y: CAR.y }, FACING_CAR);
    const seen = reported(sim);
    breakIn(sim);
    expect(seen.map((r) => r.crime)).toEqual(["carBreakIn"]);
    atTheWheel(sim);
    run(sim, 9 * 60);
    expect(sim.domain.heat.level).toBe(1);
    expect(driveOff(sim, true)).toBeGreaterThanOrEqual(DRIVE_OFF);
    expect(seen.map((r) => r.crime)).toEqual(["carBreakIn", "theft"]);
    expect(sim.domain.heat.level).toBe(1);
  });

  it("pushed away while she was out of it, the car broken into is measured from where she sits down in it again: no theft at once", () => {
    const sim = byTheCar(0.8, false);
    breakIn(sim);
    atTheWheel(sim);
    const id = sim.session.driving!;
    // Out of the row's slot first (no door opens between its neighbours), short of `DRIVE_OFF`, then still.
    const e = [...sim.world].find((c) => c.id === id)!;
    const out = (): number => Math.hypot(e.position.x - CAR.x, e.position.z - CAR.z);
    for (let i = 0; i < 600 && out() < 2.5; i++) sim.step({ ...EMPTY_INPUT, drive: { throttle: 0.4, brake: 0, steer: 0, handbrake: false } });
    run(sim, 120, { ...EMPTY_INPUT, drive: { throttle: 0, brake: 0, steer: 0, handbrake: true } });
    expect(out()).toBeLessThan(DRIVE_OFF);
    expect(brokenFlags(sim)).toHaveLength(1);
    sim.step({ ...EMPTY_INPUT, interact: true });
    for (let i = 0; i < 600 && sim.session.driving !== null; i++) sim.step();
    expect(sim.session.driving).toBeNull();
    e.car!.pos = { ...e.car!.pos, x: e.car!.pos.x + AHEAD.x * 6, z: e.car!.pos.z + AHEAD.z * 6 };
    run(sim, 30);
    teleportPlayer(sim, ground(e.position.x + AHEAD.z * 1.6, e.position.z - AHEAD.x * 1.6, CAR.y + 0.05), FACING_CAR);
    for (let i = 0; i < 120 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
    expect(sim.session.focusPrompt).toBe(TAKE_CAR_PROMPT);
    sim.step({ ...EMPTY_INPUT, interact: true });
    atTheWheel(sim);
    run(sim, 60);
    expect(sim.session.driving).toBe(id);
    expect(brokenFlags(sim)).toHaveLength(1);
  });

  it("driven off in short legs, out of it and back in between: the legs add up, past `DRIVE_OFF` it is a theft", () => {
    const sim = byTheCar(0.8, false);
    breakIn(sim);
    atTheWheel(sim);
    const id = sim.session.driving!;
    const e = [...sim.world].find((c) => c.id === id)!;
    const out = (): number => Math.hypot(e.position.x - CAR.x, e.position.z - CAR.z);
    const leg = (to: number): void => {
      for (let i = 0; i < 600 && out() < to; i++) sim.step({ ...EMPTY_INPUT, drive: { throttle: 0.4, brake: 0, steer: 0, handbrake: false } });
      run(sim, 120, { ...EMPTY_INPUT, drive: { throttle: 0, brake: 0, steer: 0, handbrake: true } });
    };
    const outAndIn = (): void => {
      sim.step({ ...EMPTY_INPUT, interact: true });
      for (let i = 0; i < 600 && sim.session.driving !== null; i++) sim.step();
      expect(sim.session.driving).toBeNull();
      for (let i = 0; i < 120 && sim.session.focusPrompt !== TAKE_CAR_PROMPT; i++) sim.step();
      sim.step({ ...EMPTY_INPUT, interact: true });
      atTheWheel(sim);
      expect(sim.session.driving).toBe(id);
    };
    leg(2.5);
    outAndIn();
    leg(4);
    expect(brokenFlags(sim)).toHaveLength(1);
    outAndIn();
    leg(6);
    expect(out()).toBeGreaterThanOrEqual(DRIVE_OFF);
    expect(brokenFlags(sim)).toEqual([]);
  });

  it("the break-in unseen, the heat 1 of another deed: the theft seen past the report's cooldown raises it to 2, as in stage 8a", () => {
    const sim = byTheCar(0.8, false);
    breakIn(sim);
    atTheWheel(sim);
    camera(sim, GUARD, { ...before(6), y: CAR.y }, FACING_CAR);
    const at = sim.player()!.position;
    patchDomain(sim, (d) => ({ ...d, heat: { level: 1, faction: "tessen", searching: false, lastKnown: { ...at }, searchLeft: 20, cooldown: 0 } }));
    const seen = reported(sim);
    expect(driveOff(sim, true)).toBeGreaterThanOrEqual(DRIVE_OFF);
    expect(seen.map((r) => r.crime)).toEqual(["theft"]);
    expect(sim.domain.heat.level).toBe(2);
  });
});

describe("a shot at a man by a parked car (ADR-0116 stage 8d2)", () => {
  it("the shot ends on him, not on the car: no vandalism", () => {
    const sim = byTheCar(4, false);
    run(sim, 30);
    // Pressed against the car's front: the shot ends on him within a hand of the car's body.
    const out = VEHICLE_SIZE[CAR.model].length / 2;
    const at = { x: CAR.x + AHEAD.x * out, y: sim.player()!.position.y, z: CAR.z + AHEAD.z * out };
    const man = sim.world.add({ id: 4700, position: at, prevPosition: at, yaw: FACING_CAR + Math.PI, prevYaw: FACING_CAR + Math.PI, pitch: 0, body: { radius: 0.38, height: 1.8 }, health: { current: 10_000, max: 10_000 } });
    const p = sim.player()!;
    const shots = record(sim, "ShotFired");
    p.pitch = Math.atan2(p.position.y + 1.4 - (at.y + 1.3), Math.hypot(at.x - p.position.x, at.z - p.position.z));
    sim.step(press({ fire: true }));
    expect(shots.map((s) => s.hitEntity)).toEqual([man.id]);
    expect([...sim.session.street.smashed]).toEqual([]);
  });
});
