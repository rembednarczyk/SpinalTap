import type { DomainEvents } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Simulation } from "../src";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { stopsOf } from "../src/world/police-chase";
import { recklessOf } from "../src/world/reckless";
import { type Car, record, roll } from "./strike-helpers";
import { firstDivergence, reload } from "./contract-save-helpers";
import { run } from "./helpers";
import { HEADING, herSpot, patrolBehind } from "./police-road-scenes";

/*
 * Tessen's patrol stops her for reckless driving (ADR-0116 stage 8c2), on Kapucyńska with its patrol coming at her
 * (seed 3, noon): her car against the lane's way, or on the pavement, before its crew sets it off after her with no
 * heat; she stops by it and it is over, she does not and within `STOP_SECONDS` it is a report of `recklessDriving`,
 * heat 1. A save made while it is under way loads into the same game.
 */

const reported = (sim: Simulation): DomainEvents["CrimeReported"][] => record(sim, "CrimeReported");
const stops = (sim: Simulation): number => stopsOf(sim.domain.flags).length;

/** Her car driven on at `v` (m/s) for `n` steps, or till a stop starts. */
const drive = (sim: Simulation, car: Car, v: number, n: number, untilStop = true): void => {
  for (let i = 0; i < n && !(untilStop && stops(sim) > 0); i++) {
    roll(car, v);
    sim.step();
  }
};

/** Her car turned against the patrol's lane, 15-30 m ahead of it, driven at 8 m/s till its crew sets off to stop her. */
const wrongWay = (): { sim: Simulation; car: Car; seen: DomainEvents["CrimeReported"][] } => {
  const { sim, car } = patrolBehind(15, 30, 0, true);
  const seen = reported(sim);
  drive(sim, car, 8, 120);
  expect(stops(sim)).toBe(1);
  return { sim, car, seen };
};

/** The nearest side of the lane (m) where her car at 6 m/s along it is on the pavement (`recklessOf`), a metre to either side too. */
const onPavement = (side: number): boolean => recklessOf({ pos: herSpot(side), vel: { x: Math.sin(HEADING) * 6, y: 0, z: Math.cos(HEADING) * 6 } }) === "pavement";
const PAVEMENT_SIDE = Array.from({ length: 40 }, (_, i) => 3 + i * 0.5).find((side) => [-1, 0, 1].every((d) => onPavement(side + d)));

describe("Tessen's patrol stops her for reckless driving (ADR-0116 stage 8c2)", () => {
  it("driving the cars' lanes of Bajkowskiego with their way, every 2 m, is never reckless (their own way, off the map's carriageway)", () => {
    const lanes = TRAFFIC_ROUTES.filter((r) => r.id.startsWith("alchemia-p1:"));
    expect(lanes).toHaveLength(2);
    for (const r of lanes)
      for (let s = 1; s + 1 < r.length; s += 2) {
        const [a, b] = [pointAt(r.points, s), pointAt(r.points, s + 1)];
        expect(recklessOf({ pos: { x: a.x, y: 0, z: a.z }, vel: { x: (b.x - a.x) * 8, y: 0, z: (b.z - a.z) * 8 } }), `${r.id} at ${s} m`).toBeNull();
      }
  });


  it("against the lane's way before the patrol's crew: it sets off to stop her, siren on, with no heat yet", () => {
    const { sim, seen } = wrongWay();
    const sirens = record(sim, "PoliceSiren");
    run(sim, 120);
    expect(sim.session.police.units).toHaveLength(1);
    expect(sirens.length).toBeGreaterThan(0);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("she drives on: within 8 s it is reckless driving reported by its crew, heat 1, and the car on the hunt", () => {
    const { sim, car, seen } = wrongWay();
    drive(sim, car, 8, 8 * 60 + 2, false);
    expect(seen).toEqual([expect.objectContaining({ crime: "recklessDriving", channel: "patrol", witnessId: sim.session.police.units[0]!.id })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    expect(stops(sim)).toBe(0);
  });

  it("she stops: it is over, no report and no heat", () => {
    const { sim, car, seen } = wrongWay();
    for (let i = 0; i < 12 * 60; i++) {
      roll(car, 0);
      sim.step();
    }
    expect(stops(sim)).toBe(0);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("on the pavement before the patrol's crew: it sets off to stop her too", () => {
    expect(PAVEMENT_SIDE).toBeDefined();
    const { sim, car } = patrolBehind(15, 30, PAVEMENT_SIDE);
    drive(sim, car, 6, 60);
    expect(stops(sim)).toBe(1);
  });

  it("the same driving along the lane's way brings no stop", () => {
    const { sim, car } = patrolBehind(15, 30, 0);
    const seen = reported(sim);
    drive(sim, car, 8, 120);
    expect(stops(sim)).toBe(0);
    expect(seen).toEqual([]);
  });

  it("saved and loaded while the patrol is after her, the game goes on as the one it was saved from", () => {
    const { sim } = wrongWay();
    expect(firstDivergence(sim, reload(sim), 600, "none")).toBeNull();
  });
});
