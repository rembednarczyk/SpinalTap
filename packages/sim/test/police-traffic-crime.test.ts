import type { DomainEvents } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Simulation } from "../src";
import { patrolId } from "../src/world/police-patrol";
import { patrol as guardAt } from "./takedown-scenes";
import { type Car, atTheWheel, press, record, roll, untilStrike, walker } from "./strike-helpers";
import { firstDivergence, reload } from "./contract-save-helpers";
import { run } from "./helpers";
import { KAPUCYNSKA, ahead, patrolBehind } from "./police-road-scenes";

/*
 * Deeds on the road before Tessen's eyes (ADR-0116 stage 8c): her shot from behind the wheel is a drive-by,
 * heat 2 and a unit of the hunt at once; a pedestrian her car strikes is a hit-and-run, heat 1. A guard of
 * Tessen on foot by the road sees them, and so does the crew of a patrol car on Kapucyńska coming at her
 * (`crewWitness`, the eyes of stage 8a); with nobody of Tessen's about, nothing comes of them. A save made
 * just after the report loads into the same game.
 */

const GUARD = 9001;
const hunted = (sim: Simulation): number => sim.session.police.calls.length + sim.session.police.units.filter((u) => u.stage !== "return").length;

/** Her at the wheel on Aleja Tysiąclecia; with `watched`, a guard of Tessen 10 m off the car's right, facing it. */
const scene = (seed: number, watched: boolean): { sim: Simulation; car: Car; ahead: (m: number) => { x: number; y: number; z: number } } => {
  const s = atTheWheel(seed);
  if (watched) {
    const yaw = s.car.yaw;
    const at = s.ahead(4);
    const post = { x: at.x + Math.cos(yaw) * 10, y: at.y, z: at.z - Math.sin(yaw) * 10 };
    guardAt(s.sim, GUARD, post, Math.atan2(at.x - post.x, at.z - post.z));
  }
  return s;
};


const reported = (sim: Simulation): DomainEvents["CrimeReported"][] => record(sim, "CrimeReported");

describe("deeds on the road before Tessen's eyes (ADR-0116 stage 8c)", () => {
  it("a shot from behind the wheel before a guard of Tessen is a drive-by: heat 2 at once, and a unit on the hunt within a second", () => {
    const { sim } = scene(3, true);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    expect(seen).toContainEqual(expect.objectContaining({ crime: "driveBy", channel: "patrol", witnessId: GUARD }));
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
    run(sim, 61);
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });

  it("the same shot with nobody of Tessen's about brings no heat", () => {
    const { sim } = scene(3, false);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    run(sim, 60);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a pedestrian her car strikes before a guard of Tessen is a hit-and-run: heat 1", () => {
    const { sim, car, ahead } = scene(3, true);
    walker(sim, ahead(14), { faction: "civilians" });
    const seen = reported(sim);
    const hits = record(sim, "VehicleRanOver");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    sim.step();
    expect(seen).toContainEqual(expect.objectContaining({ crime: "hitAndRun", channel: "patrol", witnessId: GUARD }));
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("the same strike with nobody of Tessen's about brings no heat", () => {
    const { sim, car, ahead } = scene(3, false);
    walker(sim, ahead(14), { faction: "civilians" });
    const seen = reported(sim);
    const hits = record(sim, "VehicleRanOver");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    run(sim, 60);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a shot from behind the wheel before the crew of a patrol car coming up is a drive-by: heat 2, a unit on the hunt within a second", () => {
    const { sim } = patrolBehind(15, 30);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    // The shot goes through the car: its crew reports the drive-by, and no assault besides (8c2, G-1409; before: both, two toasts).
    expect(seen).toEqual([expect.objectContaining({ crime: "driveBy", channel: "patrol", witnessId: patrolId(KAPUCYNSKA) })]);
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
    run(sim, 61);
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });

  it("the same shot with the patrol car coming up past its crew's 40 m (and the 30 m it hears a shot from) brings no heat", () => {
    const { sim } = patrolBehind(44, 55);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    run(sim, 30);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a pedestrian her car strikes before the crew of a patrol car coming up is a hit-and-run: heat 1", () => {
    const { sim, car } = patrolBehind(15, 30);
    walker(sim, ahead(car, 12), { faction: "civilians" });
    const seen = reported(sim);
    const hits = record(sim, "VehicleRanOver");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    sim.step();
    expect(seen).toContainEqual(expect.objectContaining({ crime: "hitAndRun", channel: "patrol", witnessId: patrolId(KAPUCYNSKA) }));
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  // The crew's scene: a guard added by the test is no saved character of its chunk.
  it("saved and loaded just after the crew reported a drive-by, the hunt on its way, the game goes on as the one it was saved from", () => {
    const { sim } = patrolBehind(15, 30);
    sim.step(press({ fire: true }));
    expect(sim.domain.heat.level).toBe(2);
    expect(firstDivergence(sim, reload(sim), 360, "none")).toBeNull();
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });
});
