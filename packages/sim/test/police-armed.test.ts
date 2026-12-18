import type { DomainEvents, DomainState, ItemInstance } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, type Simulation, ground } from "../src";
import { stopsOf } from "../src/world/police-chase";
import { WARN_SECONDS, warningOf } from "../src/systems/police-armed";
import { STOP_SECONDS } from "../src/systems/police-stop";
import { patrol as guardAt } from "./takedown-scenes";
import { press, record } from "./strike-helpers";
import { hash, reload } from "./contract-save-helpers";
import { armedSim, run, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";
import { patrolBehind, patrolCar } from "./police-road-scenes";

/*
 * A weapon in her hand before Tessen's patrol (ADR-0116 stage 8d1), on foot on Aleja Tysiąclecia (seed 3, a guard of
 * Tessen 10 m ahead of her, facing her) and on Kapucyńska (seed 3, noon, its patrol car coming at her): a warning first,
 * `WARN_SECONDS` later a report of `brandishing` (heat 1) unless she put it away; put away, the patrol checks her, and
 * she runs from the check at the cost of `evadingStop` (heat 1 and the hunt). A save made in the warning loads the same.
 */

const GUARD = 9001;
const TYSIACLECIA = ground(820, 352);
const WARN_STEPS = WARN_SECONDS * 60;
const STOP_STEPS = STOP_SECONDS * 60;
const HOLSTER = press({ toggleWeapon: true });

const reported = (sim: Simulation): DomainEvents["CrimeReported"][] => record(sim, "CrimeReported");

/**
 * Her on foot with the pistol in hand on Aleja Tysiąclecia; with `watched`, a guard of Tessen 10 m ahead of her, facing her.
 * Tessen friendly to her: its guard only watches her (`watchesOnly`), as a patrol car's crew out on a call does; one that
 * would go for her is alerted in some 3 s and fights, it does not warn.
 */
const onFoot = (watched: boolean, tessen = 20): Simulation => {
  const sim = armedSim({ seed: 3, crowd: "off", traffic: "off" });
  patchDomain(sim, (d) => ({ ...d, reputation: { ...d.reputation, tessen } }));
  teleportPlayer(sim, TYSIACLECIA, 0);
  sim.step();
  if (watched) guardAt(sim, GUARD, ground(TYSIACLECIA.x, TYSIACLECIA.z + 10), Math.PI);
  return sim;
};

/**
 * Out of her car where it stood, the pistol in hand: the car gone and her out of its seat. Left seated in no car, she was
 * no body in a unit's way, and a load (which seats her in no car) made her one (G-1436).
 */
const outOf = (sim: Simulation, car: Entity): void => {
  sim.session.driving = null;
  sim.world.remove(car);
  const her = sim.player()!;
  delete her.seated;
  delete her.carPose;
};

/** She in Tessen's uniform (ADR-0033): a disguise against Tessen, which the body system puts on her next step. */
const uniform = (d: DomainState): DomainState => {
  const piece: ItemInstance = { uid: "i9", def: "tessen_uniform", rarity: "common", condition: 100 };
  const inventory = { ...d.inventory, items: [...d.inventory.items, piece], nextUid: d.inventory.nextUid + 1 };
  return { ...d, inventory, equipment: { ...d.equipment, torso: "i9" } };
};

/** Steps on till the warning is given (at most `n`). */
const untilWarned = (sim: Simulation, n = 30): void => {
  for (let i = 0; i < n && !warningOf(sim.domain.flags); i++) sim.step();
  expect(warningOf(sim.domain.flags)).not.toBeNull();
};

describe("a weapon in her hand before Tessen's patrol (ADR-0116 stage 8d1)", () => {
  it("a guard of Tessen sees it: a warning first, no heat; kept in hand past the warning, brandishing reported, heat 1", () => {
    const sim = onFoot(true);
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    untilWarned(sim);
    expect(warnings).toEqual([expect.objectContaining({ by: GUARD, warning: "weapon" })]);
    run(sim, WARN_STEPS - 10);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
    run(sim, 20);
    expect(seen).toEqual([expect.objectContaining({ crime: "brandishing", channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("with nobody of Tessen's about, the same weapon in hand brings nothing", () => {
    const sim = onFoot(false);
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    run(sim, WARN_STEPS + 60);
    expect(warnings).toEqual([]);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("Tessen neutral (0): its guard, who goes for her anyway, gives no warning and no check (he fights, he does not warn)", () => {
    const sim = onFoot(true, 0);
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    run(sim, WARN_STEPS + 60);
    expect(warnings).toEqual([]);
    expect(seen.filter((r) => r.crime === "brandishing" || r.crime === "evadingStop")).toEqual([]);
  });

  it("Tessen neutral (0): a patrol car's crew still warns her, and 4 s on reports brandishing, heat 1", () => {
    const { sim, car } = patrolBehind(15, 30, 4);
    expect(sim.domain.reputation.tessen).toBe(0);
    outOf(sim, car);
    const id = patrolCar(sim)!.id;
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    untilWarned(sim);
    expect(warnings).toEqual([expect.objectContaining({ by: id, warning: "weapon" })]);
    run(sim, WARN_STEPS + 2);
    expect(seen).toEqual([expect.objectContaining({ crime: "brandishing", channel: "patrol", witnessId: id })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  // The crew has no meter of its own (ADR-0116, the guard's sight): her disguise of Tessen hides her from it, as from a guard
  // fooled by it, till someone of Tessen sees through it (G-1455).
  it("in Tessen's uniform, a patrol car's crew gives no warning and no check while her disguise holds; seen through, it warns", () => {
    const { sim, car } = patrolBehind(15, 30, 4);
    outOf(sim, car);
    patchDomain(sim, uniform);
    const id = patrolCar(sim)!.id;
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    run(sim, 90);
    expect(sim.domain.disguise).toEqual({ role: "tessen_guard", blown: false });
    expect(warnings).toEqual([]);
    expect(stopsOf(sim.domain.flags)).toEqual([]);
    patchDomain(sim, (d) => ({ ...d, disguise: { ...d.disguise, blown: true } }));
    untilWarned(sim);
    expect(warnings).toEqual([expect.objectContaining({ by: id, warning: "weapon" })]);
    expect(seen).toEqual([]);
  });

  // A warning already given lasts in the uniform: the crew saw her with the weapon before she put it on (G-1464).
  it("warned, then in Tessen's uniform with the weapon still in hand: the crew that warned her reports brandishing 4 s on, heat 1", () => {
    const { sim, car } = patrolBehind(15, 30, 4);
    outOf(sim, car);
    const id = patrolCar(sim)!.id;
    const seen = reported(sim);
    untilWarned(sim);
    patchDomain(sim, uniform);
    run(sim, WARN_STEPS + 2);
    expect(sim.domain.disguise.role).toBe("tessen_guard");
    expect(seen).toEqual([expect.objectContaining({ crime: "brandishing", channel: "patrol", witnessId: id })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("warned by a guard, then in Tessen's uniform, the weapon put away: the guard who warned her still checks her (G-1464)", () => {
    const sim = onFoot(true);
    const warnings = record(sim, "PoliceWarning");
    untilWarned(sim);
    patchDomain(sim, uniform);
    sim.step();
    expect(sim.domain.disguise).toEqual({ role: "tessen_guard", blown: false });
    sim.step(HOLSTER);
    run(sim, 2);
    expect(warnings.map((w) => w.warning)).toEqual(["weapon", "stop"]);
    expect(stopsOf(sim.domain.flags)).toEqual([expect.objectContaining({ id: GUARD, reason: "check" })]);
  });

  it("put away after the warning: the guard checks her; she stands by him and it is over, no report, no heat", () => {
    const sim = onFoot(true);
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    untilWarned(sim);
    sim.step(HOLSTER);
    run(sim, 2);
    expect(warnings.map((w) => w.warning)).toEqual(["weapon", "stop"]);
    run(sim, STOP_STEPS + WARN_STEPS);
    expect(stopsOf(sim.domain.flags)).toEqual([]);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("put away, then gone from the guard's check: evading a check reported by him, heat 1", () => {
    const sim = onFoot(true);
    const seen = reported(sim);
    untilWarned(sim);
    sim.step(HOLSTER);
    run(sim, 2);
    expect(stopsOf(sim.domain.flags)).toEqual([expect.objectContaining({ id: GUARD, reason: "check" })]);
    teleportPlayer(sim, ground(TYSIACLECIA.x, TYSIACLECIA.z - 45), Math.PI);
    run(sim, STOP_STEPS + 2);
    expect(seen).toEqual([expect.objectContaining({ crime: "evadingStop", channel: "patrol", witnessId: GUARD })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("a patrol car's crew sees it: warned, put away, the car sets off to check her; she walks off, evading a check, heat 1 and the car on the hunt", () => {
    const { sim, car } = patrolBehind(15, 30, 4);
    outOf(sim, car);
    const id = patrolCar(sim)!.id;
    const warnings = record(sim, "PoliceWarning");
    const seen = reported(sim);
    untilWarned(sim);
    expect(warnings).toEqual([expect.objectContaining({ by: id, warning: "weapon" })]);
    sim.step(HOLSTER);
    run(sim, 2);
    expect(stopsOf(sim.domain.flags)).toEqual([expect.objectContaining({ id, reason: "check" })]);
    expect(warnings.map((w) => w.warning)).toEqual(["weapon", "stop"]);
    const p = sim.player()!.position;
    teleportPlayer(sim, ground(p.x + 60, p.z), 0);
    run(sim, STOP_STEPS + 2);
    expect(seen).toEqual([expect.objectContaining({ crime: "evadingStop", channel: "patrol", witnessId: id })]);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  // The patrol is no part of a save (the traffic's, ADR-0050): the loaded game puts it on its timetable, where it joins the hunt from (G-1436).
  it("saved and loaded in the warning, the warning runs out the same: the same report on the same step, the patrol joins the hunt alike, the same game", () => {
    const { sim, car } = patrolBehind(15, 30, 4);
    outOf(sim, car);
    const id = patrolCar(sim)!.id;
    untilWarned(sim);
    run(sim, 60);
    const loaded = reload(sim);
    const [a, b] = [reported(sim), reported(loaded)];
    const [joined, rejoined] = [record(sim, "PoliceJoined"), record(loaded, "PoliceJoined")];
    for (let i = 0; i < WARN_STEPS; i++) {
      sim.step();
      loaded.step();
      expect(b).toEqual(a);
      expect(rejoined).toEqual(joined);
      expect(hash(loaded)).toBe(hash(sim));
    }
    expect(a).toEqual([expect.objectContaining({ crime: "brandishing", channel: "patrol" })]);
    expect(joined).toEqual([expect.objectContaining({ vehicleId: id })]);
  });
});
