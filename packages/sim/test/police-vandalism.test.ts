import { type DomainEvents, type DomainState, EMPTY_INPUT, type ItemInstance, VEHICLE_SIZE, type Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Simulation, ground } from "../src";
import { PARKED_CARS } from "../src/content/parked-cars";
import { BREAK_IN_PROMPT, DRIVE_OFF } from "../src/world/vehicle/break-in";
import { camera, patrol as guardAt } from "./takedown-scenes";
import { press, record } from "./strike-helpers";
import { armedSim, run, teleportPlayer } from "./helpers";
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
