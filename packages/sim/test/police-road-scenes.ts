import { type Vec3, angleTo, hm } from "@seki/core";
import { expect } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { ownEnd } from "../src/content/traffic-lane";
import { patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import type { Car } from "./strike-helpers";
import { arm, carAt, teleportPlayer } from "./helpers";

/*
 * Her at the wheel on Kapucyńska with Tessen's patrol of the street coming up behind her (ADR-0116 stages 8c, 8c2):
 * noon (no fog), seed 3, her car `side` m off the beat's lane at 60% of its way, heading along it.
 */

export const SEED = 3;
export const KAPUCYNSKA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Kapucyńska")!.unit;
const ROUTE = TRAFFIC_ROUTES[patrolPlan(SEED, KAPUCYNSKA).route]!;
/** Her car at 60% of the beat's lane's way, heading along it: the patrol comes up from behind. */
const HER_S = ownEnd(ROUTE) * 0.6;
const [P, Q] = [pointAt(ROUTE.points, HER_S), pointAt(ROUTE.points, HER_S + 1)];
export const HEADING = Math.atan2(Q.x - P.x, Q.z - P.z);
/** Her car's place `side` m off the lane (to its left). */
export const herSpot = (side: number): Vec3 => ground(P.x - Math.cos(HEADING) * side, P.z + Math.sin(HEADING) * side);

export const patrolCar = (sim: Simulation): Entity | undefined => [...sim.world].find((e) => e.id === patrolId(KAPUCYNSKA) && e.vehicle !== undefined);
/** Is the patrol car `lo`–`hi` m off her, facing her? */
const behind = (sim: Simulation, AT: Vec3, lo: number, hi: number): boolean => {
  const p = patrolCar(sim);
  if (!p) return false;
  const d = Math.hypot(AT.x - p.position.x, AT.z - p.position.z);
  return d > lo && d < hi && Math.abs(angleTo({ x: p.position.x, z: p.position.z, yaw: p.yaw }, AT.x, AT.z)) <= 0.8;
};

/** Noon (no fog), Tessen neutral, her armed at the wheel by the beat (`turned`: against the lane's way); stepped on till the patrol is `lo`–`hi` m behind her, facing her. */
export const patrolBehind = (lo: number, hi: number, side = 4, turned = false): { sim: Simulation; car: Car } => {
  const AT = herSpot(side);
  const yaw = HEADING + (turned ? Math.PI : 0);
  const fresh = Simulation.create({ seed: SEED, crowd: "off", traffic: "off" });
  const now = Math.floor((fresh.clock.seconds % 86400) / 60);
  fresh.enqueue({ type: "wait", minutes: (hm(12) - now + 1440) % 1440 });
  fresh.step();
  const coming = (k: number): boolean => {
    const at = patrolAt(SEED, KAPUCYNSKA, { seconds: fresh.clock.seconds + k * 60 });
    return at.route === patrolPlan(SEED, KAPUCYNSKA).route && HER_S - at.s > 60 && HER_S - at.s < 100;
  };
  const k = Array.from({ length: 240 }, (_, i) => i).find(coming)!;
  expect(k).toBeDefined();
  if (k > 0) fresh.enqueue({ type: "wait", minutes: k });
  fresh.step();
  const sim = arm(Simulation.fromSnapshot(fresh.snapshot(null, "test", "")));
  teleportPlayer(sim, AT, yaw);
  sim.step();
  const car = sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...AT }, prevPosition: { ...AT }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car: carAt(sim, "sedan", AT.x, AT.z, yaw, AT.y) }) as Car;
  sim.session.driving = car.id;
  for (let i = 0; i < 900 && !behind(sim, AT, lo, hi); i++) sim.step();
  expect(behind(sim, AT, lo, hi)).toBe(true);
  expect(sim.domain.heat.level).toBe(0);
  return { sim, car };
};
export const ahead = (car: Car, m: number): Vec3 => ground(car.car.pos.x + Math.sin(HEADING) * m, car.car.pos.z + Math.cos(HEADING) * m);
