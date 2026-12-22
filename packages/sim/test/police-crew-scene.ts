import { type DomainState, EMPTY_INPUT, type HeatState, type InputFrame, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import type { SimContext } from "../src/world/context";
import { patrolAt, patrolBeats } from "../src/world/police-patrol";
import { type PoliceStage, type PoliceUnit, callPolice } from "../src/world/police-unit";
import { securityKey } from "../src/world/reinforcements";
import { lanePose } from "../src/world/traffic";
import type { CarState } from "../src/world/vehicle/state";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "./helpers";

/*
 * The scene of the tests of who sits in a patrol car (G-1391 and its pack): Grafa's patrol called 60 m on along its lane,
 * 5 m off it, for 8 s, as `police-crew.test`; she 20 m past the call, her back to it, unarmed.
 */

const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
export const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;

let morning: SaveSnapshot | null = null;
export const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

export const load = (save: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "off");
export const saveOf = (sim: Simulation): SaveSnapshot => JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot;

export const called = (seed: number): Simulation => {
  const sim = load({ ...tenOClock(), seed });
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  const at = patrolAt(seed, GRAFA.unit, sim.clock).s;
  const her = lanePose(ROUTE, at + 80, 7);
  teleportPlayer(sim, ground(her.x, her.z, 0.05), her.yaw);
  sim.step();
  const p = lanePose(ROUTE, at + 60, 5);
  callPolice(sim.session.police, ground(p.x, p.z, 0), 8);
  return sim;
};

export const unitOf = (sim: Simulation): PoliceUnit | undefined => sim.session.police.units[0];
export const stage = (sim: Simulation): PoliceStage | undefined => unitOf(sim)?.stage;
export const until = (sim: Simulation, done: () => boolean, seconds = 60): boolean => {
  for (let i = 0; i < seconds * 60 && !done(); i++) sim.step();
  return done();
};
type Car = Entity & { car: CarState };
export const carOf = (sim: Simulation, id = unitOf(sim)?.id): Car | undefined => [...sim.world].find((e): e is Car => e.police !== undefined && e.car !== undefined && e.id === id);
export const byKey = (sim: Simulation, key: string): Entity | undefined => [...sim.world.with("security")].find((e) => securityKey(e.security) === key);
/** The unit's crew out of its car: the driver first, as they got out. */
export const crewOf = (sim: Simulation): Entity[] => (unitOf(sim)?.crew ?? []).flatMap((k) => byKey(sim, k) ?? []);
export const kill = (e: Entity): void => void (e.health = { ...e.health!, current: 0 });

export const ctxOf = (sim: Simulation): SimContext => (sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT);
const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
/** Tessen hunting her at `level`, last seen at `at`. */
export const hunted = (sim: Simulation, at: Vec3, level: HeatState["level"] = 1): void => {
  holder(sim).domain = { ...holder(sim).domain, heat: { level, faction: "tessen", searching: false, lastKnown: { ...at }, searchLeft: 60, cooldown: 0 } };
};
export const raise = (sim: Simulation, ...flags: string[]): void => {
  holder(sim).domain = { ...holder(sim).domain, flags: [...holder(sim).domain.flags, ...flags] };
};

/** `d` m on along Grafa's lane past the unit's call. */
export const pastCall = (sim: Simulation, d: number): Vec3 => {
  const { at } = unitOf(sim)!.call;
  const off = (s: number): number => Math.hypot(lanePose(ROUTE, s).x - at.x, lanePose(ROUTE, s).z - at.z);
  const s = Array.from({ length: Math.floor(ROUTE.length) }, (_, i) => i).reduce((a, b) => (off(b) < off(a) ? b : a));
  const p = lanePose(ROUTE, s + d);
  return { x: p.x, y: at.y, z: p.z };
};

/** She `d` m before the car's nose, facing it: in its crew's eyes, the car in hers. */
export const beforeCar = (sim: Simulation, d: number, car = carOf(sim)!): void => {
  const at = ground(car.position.x + Math.sin(car.yaw) * d, car.position.z + Math.cos(car.yaw) * d, 0.05);
  teleportPlayer(sim, at, Math.atan2(car.position.x - at.x, car.position.z - at.z));
};

/** She at the wheel of a sedan standing where she is. */
export const atWheel = (sim: Simulation): void => {
  const { position: p, yaw } = sim.player()!;
  const car = carAt(sim, "sedan", p.x, p.z, yaw);
  const e = sim.world.add({ id: 9_990_001, position: { ...p }, prevPosition: { ...p }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car });
  placeEntity(e as Car, car);
  sim.session.driving = e.id;
};
