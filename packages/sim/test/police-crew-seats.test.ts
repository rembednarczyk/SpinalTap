import type { DomainEvents, SaveSnapshot } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { policeCarsOf, policeHearShot } from "../src/systems/police-shots";
import { crewWitness, unitSees } from "../src/systems/police-sight";
import type { Simulation } from "../src";
import { crewInside, crewSeats, deserted, seatNow, takeWheel } from "../src/world/police-seats";
import type { PoliceUnit } from "../src/world/police-unit";
import { atWheel, beforeCar, called, carOf, crewOf, ctxOf, hunted, kill, load, pastCall, saveOf, stage, tenOClock, unitOf, until } from "./police-crew-scene";
import { collect } from "./helpers";

/*
 * Who sits in Tessen's patrol car on a call (G-1391 and its pack): an empty list of those out of it (`crew`) says
 * nobody is out, not that somebody is in. Its crew sees her, reports a shot into it, fires from its window and gets out
 * of it again only as those are in it.
 */

beforeAll(() => void tenOClock());

/** A call answered, its crew out, `dead` of them (0 the driver, 1 the other) killed at the place. */
const secured = (seed: number, dead: readonly number[]): Simulation => {
  const sim = called(seed);
  expect(until(sim, () => stage(sim) === "engage" && unitOf(sim)!.acts.length === 0)).toBe(true);
  const crew = crewOf(sim);
  expect(crew).toHaveLength(2);
  for (const i of dead) kill(crew[i]!);
  return sim;
};
/** The rest of it back in: up to nobody out. */
const back = (seed: number, dead: readonly number[]): Simulation => {
  const sim = secured(seed, dead);
  expect(until(sim, () => stage(sim) !== "engage" && unitOf(sim)!.crew.length === 0)).toBe(true);
  return sim;
};
const sees = (sim: Simulation): boolean => crewWitness(ctxOf(sim), sim.player()!) !== null;

describe("a patrol car whose crew is dead (G-1391)", () => {
  for (const seed of [9, 17])
    it(`has no eyes, 8 m before its nose; loaded from a save too (seed ${seed})`, () => {
      const sim = back(seed, [0, 1]);
      for (const g of [sim, load(saveOf(sim))]) {
        beforeCar(g, 8);
        expect(sees(g)).toBe(false);
        expect(unitSees(ctxOf(g), g.player()!)).toBe(false);
      }
    });

  for (const [dead, who] of [[[0], "the other"], [[1], "the driver"], [[], "both"]] as const)
    it(`with ${who} left, it has: whoever is back in it sees her (seed 9)`, () => {
      const sim = back(9, dead);
      for (const g of [sim, load(saveOf(sim))]) {
        beforeCar(g, 8);
        expect(sees(g)).toBe(true);
      }
    });

  it("its crew out, dead or alive, nobody in it sees her (seed 9)", () => {
    const sim = called(9);
    expect(sees(sim)).toBe(false);
    until(sim, () => stage(sim) === "engage" && unitOf(sim)!.acts.length === 0);
    beforeCar(sim, 8);
    expect(sees(sim)).toBe(false);
    for (const e of crewOf(sim)) kill(e);
    sim.step();
    expect(sees(sim)).toBe(false);
  });

  it("the save of a game from before keeps its meaning: no list, the crew in; its keys, those out (seed 9)", () => {
    const old = (sim: Simulation): SaveSnapshot => {
      const save = saveOf(sim);
      return { ...save, police: { ...save.police!, units: save.police!.units.map(({ seats: _, ...u }) => u) } };
    };
    const sim = called(9);
    until(sim, () => stage(sim) === "respond" && carOf(sim) !== undefined);
    const driving = load(old(sim));
    beforeCar(driving, 8);
    expect(sees(driving)).toBe(true);
    until(sim, () => stage(sim) === "engage" && unitOf(sim)!.acts.length === 0);
    const out = load(old(sim));
    beforeCar(out, 8);
    expect(sees(out)).toBe(false);
    expect(until(out, () => stage(out) === "return")).toBe(true);
    beforeCar(out, 8);
    expect(sees(out)).toBe(true);
  });
});

describe("a shot into a patrol car with its crew in it on a call (G-1893)", () => {
  /** She at the wheel, Tessen hunting her: the unit at its place, `engage`, its crew in it; a line through the car from 10 m before it. */
  const parked = (dead: boolean): { sim: Simulation; assaults: DomainEvents["CrimeReported"][] } => {
    const sim = dead ? back(9, [0, 1]) : called(9);
    if (!dead) {
      until(sim, () => stage(sim) === "arrive");
      atWheel(sim);
      const at = { ...sim.player()!.position };
      expect(until(sim, () => (hunted(sim, at), stage(sim) === "engage"), 10)).toBe(true);
      expect(unitOf(sim)!.crew).toEqual([]);
    }
    hunted(sim, sim.player()!.position);
    return { sim, assaults: collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported") };
  };
  const shoot = (sim: Simulation): void => {
    const car = carOf(sim)!;
    const at = (d: number) => ({ x: car.position.x + Math.sin(car.yaw) * d, y: car.position.y + 0.9, z: car.position.z + Math.cos(car.yaw) * d });
    policeHearShot(ctxOf(sim), sim.player()!, at(10), [at(-10)], 40);
    sim.step();
  };

  it("is an assault its crew reports, once a car", () => {
    const { sim, assaults } = parked(false);
    shoot(sim);
    shoot(sim);
    expect(assaults.filter((r) => r.crime === "assault")).toHaveLength(1);
  });

  const crewed = (sim: Simulation): boolean => policeCarsOf(ctxOf(sim)).find((c) => c.id === unitOf(sim)!.id)!.crewed;
  it("is one while anybody sits in it: not with its crew out (seed 9)", () => {
    const sim = called(9);
    until(sim, () => stage(sim) === "respond");
    expect(crewed(sim)).toBe(true);
    until(sim, () => stage(sim) === "engage" && unitOf(sim)!.acts.length === 0);
    expect(crewed(sim)).toBe(false);
  });
  for (const [dead, is, who] of [[[0, 1], false, "none, its crew dead"], [[0], true, "one with the other back in it"], [[1], true, "one with the driver back in it"], [[], true, "one with both back in it"]] as const)
    it(`is ${who} (seed 9)`, () => expect(crewed(back(9, dead))).toBe(is));

  it("into one whose crew is dead is none", () => {
    const { sim, assaults } = parked(true);
    shoot(sim);
    expect(assaults.filter((r) => r.crime === "assault")).toHaveLength(0);
  });
});

describe("a patrol car back on the hunt after its call (G-1896)", () => {
  /** Its crew all at its doors or dead, Tessen hunts her, seen 120 m on along the lane: its stages then, and the most of its own men out on its next stop, `seconds` at most. */
  const again = (seed: number, dead: readonly number[], seconds = 60): { stages: Set<string>; out: number } => {
    const sim = secured(seed, dead);
    const getting = (): boolean => unitOf(sim)!.crew.every((k) => unitOf(sim)!.acts.some((a) => a.key === k));
    expect(until(sim, () => stage(sim) === "remount" && getting())).toBe(true);
    const { id } = unitOf(sim)!;
    const run = { stages: new Set<string>(), out: 0 };
    const far = pastCall(sim, 120);
    beforeCar(sim, 40);
    for (let i = 0; i < seconds * 60; i++) {
      hunted(sim, far);
      sim.step();
      const u = sim.session.police.units.find((o) => o.id === id);
      if (!u) break;
      run.stages.add(u.stage);
      if (run.stages.has("respond")) run.out = Math.max(run.out, u.crew.length);
      if (u.stage === "engage") break;
    }
    return run;
  };

  for (const seed of [9, 17])
    it(`with its crew dead goes after nobody and lets out no new one (seed ${seed})`, () => {
      // It set off at the end of its 2 s of `remount` before the change.
      const run = again(seed, [0, 1], 8);
      expect(run.out).toBe(0);
      expect([...run.stages]).toEqual(["remount", "return"]);
    });

  it("drives nowhere: it stands while she looks at it, off the street once she does not, nobody at its wheel (seed 9)", () => {
    const sim = back(9, [0, 1]);
    beforeCar(sim, 12);
    const at = { ...carOf(sim)!.position };
    for (let i = 0; i < 20 * 60; i++) sim.step();
    const car = carOf(sim)!;
    expect(Math.hypot(car.position.x - at.x, car.position.z - at.z)).toBeLessThan(0.5);
    const { id } = unitOf(sim)!;
    const p = sim.player()!;
    p.yaw += Math.PI;
    p.prevYaw = p.yaw;
    expect(until(sim, () => !sim.session.police.units.some((u) => u.id === id), 5)).toBe(true);
  });

  // A ride of its own each, so a test each: one of two with the other dead, two with neither.
  for (const [dead, out] of [[[0], 1], [[1], 1], [[], 2]] as const)
    it(`lets out as many as got back in: ${out} with ${dead.length === 0 ? "nobody" : dead[0] === 0 ? "the driver" : "the other"} dead (seed 9)`, () => {
      const run = again(9, dead);
      expect(run.stages.has("dismount")).toBe(true);
      expect(run.out).toBe(out);
    });
});

describe("the seats of a patrol car on a call", () => {
  const unit = (seats: PoliceUnit["seats"], crew: string[] = []): PoliceUnit => ({ seats, crew }) as unknown as PoliceUnit;

  it("a full crew has both, one alone the wheel; those out keep the order of their keys as each gets in or stays", () => {
    expect([crewSeats(), crewSeats(1)]).toEqual([["in", "in"], ["in", "gone"]]);
    const u = unit(["out", "out"], ["a", "b"]);
    seatNow(u, "a", "in");
    expect([u.seats, u.crew, crewInside(u)]).toEqual([["in", "out"], ["b"], [0]]);
    seatNow(u, "a", "gone");
    expect(u.seats).toEqual(["in", "out"]);
    seatNow(u, "b", "gone");
    expect([u.seats, u.crew, deserted(u)]).toEqual([["in", "gone"], [], false]);
  });

  it("one left in it takes its wheel, once nobody is out; a car with nobody in it nor out is deserted, one with somebody out is not", () => {
    const wheel = (u: PoliceUnit): PoliceUnit["seats"] => (takeWheel(u), u.seats);
    expect(wheel(unit(["gone", "in"]))).toEqual(["in", "gone"]);
    expect(wheel(unit(["out", "in"], ["a"]))).toEqual(["out", "in"]);
    expect(wheel(unit(["in", "in"]))).toEqual(["in", "in"]);
    expect(wheel(unit(["gone", "gone"]))).toEqual(["gone", "gone"]);
    expect([deserted(unit(["gone", "gone"])), deserted(unit(["gone", "out"], ["b"]))]).toEqual([true, false]);
  });
});
