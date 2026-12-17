import { type DomainEvents, type DomainState, NO_HEAT, POLICE_CAR_TAKEN_COST, QUICKHACKS, type SaveSnapshot, hacksFor, reportCrime } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, stateHash } from "../src";
import { driveHeightAt } from "../src/world/drive-surface";
import { POLICE_CAR_PLACE, TAKE_POLICE_PROMPT, policeCarOf } from "../src/world/vehicle/police-car";
import { collect, input, teleportPlayer } from "./helpers";

/*
 * The quickhack on the locator (ADR-0116 stage 7d): at the wheel of Tessen's patrol car she took, the
 * scanner's focus is the car while its locator runs, and `wipe_locator` (RAM 4, 2 s) wipes the rest of
 * its time. Tessen hunting her loses contact: nobody of hers sees her, so the search begins in the same
 * step; the -5 with Tessen stays. Outside the car, or with the locator gone, the car is no target. Saved
 * mid-upload or after it, the game loads the same: the same steps after it give the same state.
 */

const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const hash = (sim: Simulation): string => stateHash(sim.snapshot(null, "t", ""));
const reload = (sim: Simulation): Simulation => Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "t", "")));
/** Both games stepped together with the scanner held: the first step (1-based) where they part, null when they never do. */
const firstDivergence = (a: Simulation, b: Simulation, steps: number): number | null => {
  for (let i = 1; i <= steps; i++) {
    a.step(input({ scan: true }));
    b.step(input({ scan: true }));
    if (hash(a) !== hash(b)) return i;
  }
  return null;
};

const { x, z, yaw } = POLICE_CAR_PLACE;
/** Beside its driver's door (its left), on the car park. */
const DOOR = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };

/** Seed 3, quiet streets: beside the empty patrol car, the prompt up. */
const beside = (): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, { x: DOOR.x, y: driveHeightAt(sim.streamer.ground, DOOR.x, DOOR.z) + 0.05, z: DOOR.z }, yaw - Math.PI / 2);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(TAKE_POLICE_PROMPT);
  return sim;
};

/** Taken and at its wheel; someone phoned the theft in, so Tessen hunts her (heat 1), nobody of hers in sight. */
const atTheWheel = (): Simulation => {
  const taking = beside();
  taking.step(input({ interact: true }));
  for (let i = 0; i < 600 && taking.session.carAct; i++) taking.step();
  expect(taking.session.carAct).toBeNull();
  const snap = taking.snapshot(null, "t", "");
  const car = snap.cars!.find((c) => c.driving)!;
  const domain: DomainState = { ...snap.domain, heat: reportCrime(NO_HEAT, "theft", "tessen", { x: car.pos.x, y: car.pos.y, z: car.pos.z }) };
  const sim = Simulation.fromSnapshot(roundTrip({ ...snap, domain }));
  sim.step();
  return sim;
};

const driven = (sim: Simulation) => [...sim.world].find((e) => e.id === sim.session.driving)!;
const UPLOAD_STEPS = Math.ceil(QUICKHACKS.wipe_locator.upload * 60) + 2;

describe("the quickhack on the patrol car's locator (ADR-0116 stage 7d)", () => {
  it("the table: one hack for a vehicle, the other kinds' lists as they were", () => {
    expect(hacksFor("vehicle")).toEqual(["wipe_locator"]);
    expect(QUICKHACKS.wipe_locator).toMatchObject({ targets: ["vehicle"], category: "covert", ram: 4, upload: 2, duration: 0 });
    expect(hacksFor("camera")).toEqual(["ping", "reboot_optics"]);
    expect(hacksFor("device")).toEqual(["ping", "distract", "short_circuit"]);
    expect(hacksFor("person")).toEqual(["ping", "reboot_optics", "cripple_movement", "short_circuit"]);
  });

  it("at its wheel the scanner holds the car; the hack wipes the locator, Tessen starts searching, the -5 stays", () => {
    const sim = atTheWheel();
    const car = driven(sim);
    expect(car.car!.locator).toBeGreaterThan(0);
    expect(sim.domain.heat.level).toBe(1);
    expect(sim.domain.heat.searching).toBe(false);
    const tessen = sim.domain.reputation.tessen;
    const focus = collect<DomainEvents["ScanFocusChanged"]>(sim, "ScanFocusChanged");
    const applied = collect<DomainEvents["QuickhackApplied"]>(sim, "QuickhackApplied");
    sim.step(input({ scan: true }));
    expect(focus.at(-1)).toMatchObject({ targetId: car.id, kind: "vehicle", name: "scan.name.patrolCar" });
    const ram = sim.domain.netrun.ram;
    sim.step(input({ scan: true, quickhack: 1 }));
    expect(sim.domain.netrun.upload).toMatchObject({ hackId: "wipe_locator", target: "vehicle:driven" });
    expect(ram - sim.domain.netrun.ram).toBeCloseTo(4, 6);
    // The locator still runs through the upload: Tessen keeps her contact.
    for (let i = 0; i < UPLOAD_STEPS && applied.length === 0; i++) {
      expect(sim.domain.heat.searching).toBe(false);
      sim.step(input({ scan: true }));
    }
    expect(applied.map((a) => [a.hackId, a.targetId])).toEqual([["wipe_locator", car.id]]);
    expect(car.car!.locator).toBeUndefined();
    expect(sim.domain.heat.searching).toBe(true);
    expect(sim.domain.heat.faction).toBe("tessen");
    expect(sim.domain.reputation.tessen).toBe(tessen);
    expect(POLICE_CAR_TAKEN_COST).toBe(-5);
    // The locator gone, the car is no target: the scanner looks out again.
    sim.step(input({ scan: true }));
    expect(focus.at(-1)?.targetId).not.toBe(car.id);
    expect(sim.snapshot(null, "t", "").cars!.find((c) => c.driving)!.locator).toBeUndefined();
  });

  it("from outside, the empty patrol car is no target", () => {
    const sim = beside();
    const focus = collect<DomainEvents["ScanFocusChanged"]>(sim, "ScanFocusChanged");
    for (let i = 0; i < 5; i++) sim.step(input({ scan: true }));
    expect(focus.map((f) => f.targetId)).not.toContain(policeCarOf(sim.world)!.id);
  });

  it("saved mid-upload, the load finishes it; saved after, the same steps give the same game", () => {
    const sim = atTheWheel();
    sim.step(input({ scan: true }));
    sim.step(input({ scan: true, quickhack: 1 }));
    for (let i = 0; i < 30; i++) sim.step(input({ scan: true }));
    expect(sim.domain.netrun.upload?.hackId).toBe("wipe_locator");
    const loaded = reload(sim);
    expect(hash(loaded)).toBe(hash(sim));
    expect(firstDivergence(sim, loaded, UPLOAD_STEPS)).toBeNull();
    expect(driven(loaded).car!.locator).toBeUndefined();
    expect(loaded.domain.heat.searching).toBe(true);
    const after = reload(loaded);
    expect(firstDivergence(loaded, after, 5 * 60)).toBeNull();
  });
});
