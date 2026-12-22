import { describe, expect, it } from "vitest";
import { type DomainState, type SaveSnapshot, TESSEN_HUNT, gameDayOf, tessenHuntFlag, tessenSquadFlag } from "@seki/core";
import { SIM_HZ, Simulation, ground, tessenHuntCars } from "../src";
import { seatsFor } from "../src/world/police-crew";
import { tessenHuntCarFlag, tessenHuntCrew } from "../src/world/tessen-squad";
import type { PoliceUnit } from "../src/world/police-unit";
import { run, teleportPlayer } from "./helpers";

/*
 * ADR-0116 stage 6h: the squad of W-3's hunt comes by car in ADR-0082's numbers. A car for each two of it, the last with
 * the rest: a squad of 2 is one car of two, a squad of 3 two cars of two and one (6b2's were two of two, four men). The
 * seats ride in the car's flag (`tessen-hunt-car:<id>@<n>`), so a save keeps them with no new schema.
 */

type Holder = { holder: { domain: DomainState } };
const cars = (sim: Simulation): PoliceUnit[] => sim.session.police.units.filter((u) => tessenHuntCars(sim.domain.flags).includes(u.id));
const men = (sim: Simulation): number => [...sim.world].filter((e) => e.security && e.enemy?.type === "tessen_guard" && (e.health?.current ?? 0) > 0).length;

/** On the hunt's first day, Tessen at 0 (no patrol's sighting), standing at Trybunał, a squad of `size` due at once. */
const hunted = (seed: number, size: number): Simulation => {
  const sim = Simulation.create({ seed, crowd: "off", traffic: "off" });
  const holder = (sim as unknown as Holder).holder;
  const flags = [tessenHuntFlag(gameDayOf(sim.domain.clock) + TESSEN_HUNT.days), tessenSquadFlag(size, 0)];
  holder.domain = { ...holder.domain, flags: [...holder.domain.flags, ...flags] };
  teleportPlayer(sim, ground(450, -96), 0);
  return sim;
};

/** Once a second for `limit` s: the most of Tessen's men in the world and the crews of the hunt's cars then. */
const watch = (sim: Simulation, limit: number): { most: number; crews: number[] } => {
  let most = 0;
  for (let s = 0; s < limit; s++) {
    run(sim, SIM_HZ);
    most = Math.max(most, men(sim));
  }
  return { most, crews: cars(sim).map((u) => u.crew.length) };
};

describe("W-3's hunt by car in ADR-0082's numbers (ADR-0116 stage 6h)", () => {
  it("a car for each two of the squad, the last with the rest", () => {
    expect([1, 2, 3, 4, 5].map(seatsFor)).toEqual([[1], [2], [2, 1], [2, 2], [2, 2, 1]]);
  });

  it("a car's flag keeps a crew short of the coupé's seats; a full one's, as a save's from before, keeps none", () => {
    const flags = [tessenHuntCarFlag(7, 2), tessenHuntCarFlag(8, 1), "tessen-hunt-car:9"];
    expect(flags.slice(0, 2)).toEqual(["tessen-hunt-car:7", "tessen-hunt-car:8@1"]);
    expect(tessenHuntCars(flags)).toEqual([7, 8, 9]);
    expect([7, 8, 9, 10].map((id) => tessenHuntCrew(flags, id))).toEqual([null, 1, null, null]);
  });

  it("a car of one's flag is down once the car is the hunt's no more, as a car of two's", () => {
    const sim = hunted(3, TESSEN_HUNT.squadMin);
    const holder = (sim as unknown as Holder).holder;
    const gone = [tessenHuntCarFlag(990, 1), tessenHuntCarFlag(991, 2)];
    holder.domain = { ...holder.domain, flags: [...holder.domain.flags.filter((f) => !f.startsWith("tessen-hunt-squad:")), ...gone] };
    run(sim, SIM_HZ);
    expect(sim.domain.flags.filter((f) => gone.includes(f))).toEqual([]);
  });

  it("a squad of two is one car of two", () => {
    const sim = hunted(3, TESSEN_HUNT.squadMin);
    expect(watch(sim, 30)).toEqual({ most: 2, crews: [2] });
  });

  it("a squad of three on its way in a save loads as two cars of two and one", () => {
    const sim = hunted(3, TESSEN_HUNT.squadMax);
    run(sim, 3 * SIM_HZ);
    expect(cars(sim).map((u) => u.stage)).toEqual(["respond", "respond"]);
    // Who sits in them on their way too: the car of one has its driver alone (G-1868).
    const seats = [["in", "in"], ["in", "gone"]];
    expect(cars(sim).map((u) => u.seats)).toEqual(seats);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot, undefined, "off", "off");
    expect(cars(loaded).map((u) => u.seats)).toEqual(seats);
    // A save from before v70 has no seats: the car's flag tells them.
    const save = sim.snapshot(null, "t", "");
    const old = { ...save, police: { ...save.police!, units: save.police!.units.map(({ seats: _, ...u }) => u) } };
    expect(cars(Simulation.fromSnapshot(JSON.parse(JSON.stringify(old)) as SaveSnapshot, undefined, "off", "off")).map((u) => u.seats)).toEqual(seats);
    expect(watch(loaded, 30)).toEqual({ most: 3, crews: [2, 1] });
  });
});
