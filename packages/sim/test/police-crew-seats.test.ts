import type { SaveSnapshot } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { crewWitness, unitSees } from "../src/systems/police-sight";
import type { Simulation } from "../src";
import { beforeCar, called, carOf, crewOf, ctxOf, kill, load, saveOf, stage, tenOClock, unitOf, until } from "./police-crew-scene";

/*
 * Who sits in Tessen's patrol car on a call (G-1391 and its pack): an empty list of those out of it (`crew`) says
 * nobody is out, not that somebody is in. Its crew sees her, reports a shot into it, fires from its window and gets out
 * of it again only as those are in it.
 */

beforeAll(() => void tenOClock());

/** A call answered, its crew out, `dead` of them (0 the driver, 1 the other) killed at the place, the rest back in: up to nobody out. */
const back = (seed: number, dead: readonly number[]): Simulation => {
  const sim = called(seed);
  expect(until(sim, () => stage(sim) === "engage" && unitOf(sim)!.acts.length === 0)).toBe(true);
  const crew = crewOf(sim);
  expect(crew).toHaveLength(2);
  for (const i of dead) kill(crew[i]!);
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

  it("with its driver left, or both, it has: whoever is back in it sees her (seed 9)", () => {
    for (const dead of [[1], []]) {
      const sim = back(9, dead);
      for (const g of [sim, load(saveOf(sim))]) {
        beforeCar(g, 8);
        expect(sees(g), `dead ${dead.join()}`).toBe(true);
      }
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

