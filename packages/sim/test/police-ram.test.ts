import type { DomainEvents } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Simulation } from "../src";
import { patrolId } from "../src/world/police-patrol";
import { patrol as guardAt } from "./takedown-scenes";
import { type Car, atTheWheel, record, roll, untilStrike } from "./strike-helpers";
import { firstDivergence, reload } from "./contract-save-helpers";
import { run } from "./helpers";
import { KAPUCYNSKA, patrolBehind, patrolCar } from "./police-road-scenes";

/*
 * Ramming the police (ADR-0116 stage 8c2): a guard of Tessen her car strikes is an assault on the police, heat 2, if
 * another of Tessen's sees it; the guard struck does not phone it in himself (he fights, as one she hits on foot:
 * G-1410). Her car into a patrol car of Tessen's faster than `RAM_SPEED` is one too, its crew the witness; a bump is none.
 */

const [GUARD, STRUCK] = [9001, 9002];
const reported = (sim: Simulation): DomainEvents["CrimeReported"][] => record(sim, "CrimeReported");

/** Her at the wheel on Aleja Tysiąclecia, a guard of Tessen standing on her lane 14 m ahead; with `watched`, another 10 m off the car's right, facing it. */
const scene = (watched: boolean): { sim: Simulation; car: Car } => {
  const s = atTheWheel(3);
  const yaw = s.car.yaw;
  guardAt(s.sim, STRUCK, s.ahead(14), yaw + Math.PI);
  if (watched) {
    const at = s.ahead(4);
    const post = { x: at.x + Math.cos(yaw) * 10, y: at.y, z: at.z - Math.sin(yaw) * 10 };
    guardAt(s.sim, GUARD, post, Math.atan2(at.x - post.x, at.z - post.z));
  }
  return s;
};

const strike = (sim: Simulation, car: Car): void => {
  const hits = record(sim, "VehicleRanOver");
  roll(car, 30 / 3.6);
  untilStrike(sim, car, hits);
  sim.step();
};

/** The patrol coming at her on Kapucyńska; her car driven at it at `v` (m/s) till it hits it. */
const driveInto = (v: number): { sim: Simulation; seen: DomainEvents["CrimeReported"][] } => {
  const { sim, car } = patrolBehind(15, 30);
  const seen = reported(sim);
  const bumps = record(sim, "VehicleHit");
  const hit = (): boolean => bumps.some((h) => h.other === patrolId(KAPUCYNSKA));
  for (let i = 0; i < 300 && !hit(); i++) {
    const p = patrolCar(sim)!.position;
    const [dx, dz] = [p.x - car.car.pos.x, p.z - car.car.pos.z];
    const d = Math.hypot(dx, dz);
    car.car.vel = { x: (dx / d) * v, y: 0, z: (dz / d) * v };
    car.car.asleep = false;
    sim.step();
  }
  expect(hit()).toBe(true);
  sim.step();
  return { sim, seen };
};

describe("ramming the police (ADR-0116 stage 8c2)", () => {
  it("a guard of Tessen her car strikes before another guard is an assault on the police: heat 2", () => {
    const { sim, car } = scene(true);
    const seen = reported(sim);
    strike(sim, car);
    expect(seen).toContainEqual(expect.objectContaining({ crime: "policeAssault", channel: "patrol", witnessId: GUARD }));
    expect(seen.map((c) => c.crime)).not.toContain("hitAndRun");
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
  });

  it("the guard struck alone does not phone it in himself, as one she hits on foot (G-1410): no heat", () => {
    const { sim, car } = scene(false);
    const seen = reported(sim);
    strike(sim, car);
    run(sim, 60);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("her car driven into the patrol car at 8 m/s is ramming it: its crew reports it, heat 2", () => {
    const { sim, seen } = driveInto(8);
    expect(seen).toContainEqual(expect.objectContaining({ crime: "policeAssault", channel: "patrol", witnessId: patrolId(KAPUCYNSKA) }));
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
  });

  it("a bump into it at 2 m/s is no ramming: no heat", () => {
    const { sim, seen } = driveInto(2);
    run(sim, 30);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("saved and loaded just after the crew reported the ramming, the game goes on as the one it was saved from", () => {
    const { sim } = driveInto(8);
    expect(sim.domain.heat.level).toBe(2);
    expect(firstDivergence(sim, reload(sim), 360, "none")).toBeNull();
  });
});
