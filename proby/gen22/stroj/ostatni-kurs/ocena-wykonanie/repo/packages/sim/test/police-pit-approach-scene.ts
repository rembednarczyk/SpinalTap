import { type DomainState, EMPTY_INPUT, type HeatState, type InputFrame, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import type { PoliceUnit } from "../src/world/components/police";
import { lanePath } from "../src/world/police-lanes";
import { progressOn } from "../src/world/police-driver";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { PIT_PREFIX } from "../src/world/police-pit";
import { PARKED_INPUT } from "../src/world/police-unit";
import { crewSeats } from "../src/world/police-seats";
import { lanePose } from "../src/world/traffic";
import { attitude } from "../src/world/vehicle/frame";
import { type CarState, forwardSpeed } from "../src/world/vehicle/state";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "./helpers";

/*
 * The draw up to her rear corner (ADR-0116 stage 6f) on Lublin's straight streets, 10 o'clock, traffic and crowd
 * off (seed 3 unless set): her at the wheel of a sedan on a lane `s` m along it, held at `speed` by a driver of the test's (`drive`), Tessen
 * hunting her at `level` in contact, and units of the hunt with their bodies in the column behind her in her lane
 * (`behind` m middle to middle, the next 11 m more), at her speed (`police-pit-approach.test.ts`).
 */

export type Car = Entity & { car: CarState };

/** A straight of a street's lane: its route's id, where she starts (m along it), and where the straight ends. */
export interface Straight {
  readonly name: string;
  readonly route: string;
  readonly s: number;
  readonly end: number;
}

/** Al. Tysiąclecia's right lane (the lane her way on her left), Ruska's left one into Al. Tysiąclecia (on her right), Turystyczna's right one. */
export const STRAIGHTS: readonly Straight[] = [
  { name: "Al. Tysiąclecia", route: "Aleja Tysiąclecia#podzamcze-0-0.5:0>Aleja Unii Lubelskiej#podzamcze-2-0.3:0", s: 700, end: 912 },
  { name: "Ruska", route: "Ruska#podzamcze-2-1.2:1>Lwowska#podzamcze-2-0.10:1>Rondo Romana Dmowskiego#podzamcze-2-0.5:1>Aleja Tysiąclecia#podzamcze-0-0.11:1", s: 580, end: 842 },
  { name: "Turystyczna", route: "Turystyczna#nabrzeze-0-1.18:0>Rondo Porucznika Henryka Cybulskiego#nabrzeze-0-0.3:0>Mełgiewska#nabrzeze-1-0.8:0", s: 410, end: 606 },
];

const mornings = new Map<number, SaveSnapshot>();
const tenOClock = (seed: number): SaveSnapshot => {
  const known = mornings.get(seed);
  if (known) return known;
  const base = Simulation.create({ seed, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  const save = base.snapshot(null, "test", "");
  mornings.set(seed, save);
  return save;
};

const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const tessen = (level: HeatState["level"], at: Vec3): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: at, searchLeft: 60, cooldown: 0 });

export interface ApproachScene {
  readonly sim: Simulation;
  readonly her: Car;
  readonly units: readonly PoliceUnit[];
  /** One step, Tessen kept in contact with her at `level`, her driver at her wheel until a PIT begins. */
  readonly step: () => void;
  /** Her car's heading (rad). */
  readonly yaw: () => number;
  /** The PITs' flags. */
  readonly pits: () => string[];
  /** The unit's car, if it has its body. */
  readonly body: (u: PoliceUnit) => Car | undefined;
}

export interface ApproachSetup {
  readonly level?: HeatState["level"];
  readonly speed?: number;
  readonly behind?: number;
  readonly units?: number;
  readonly seed?: number;
}

/** A sim of the scene from a save (`load`), with the same steps: its own world, her and its units found in it. */
export const sceneOf = (sim: Simulation, straight: Straight, level: HeatState["level"], speed: number): ApproachScene => {
  const route = TRAFFIC_ROUTES.find((r) => r.id === straight.route)!;
  const her = sim.world.with("car").entities.find((e) => e.id === sim.session.driving) as Car;
  const pits = (): string[] => sim.domain.flags.filter((f) => f.startsWith(PIT_PREFIX));
  const drive = (): InputFrame => {
    // Her driver: the speed by the throttle, the wheel back to her lane's line and heading. Positive steer turns left.
    const p = her.car.pos;
    const on = projectOn(route.points, p.x, p.z).s;
    const lane = lanePose(route, on, 0);
    const yaw = attitude(her.car.q).yaw;
    const off = Math.atan2(Math.sin(yaw - lane.yaw), Math.cos(yaw - lane.yaw));
    const lat = (p.x - lane.x) * Math.cos(lane.yaw) - (p.z - lane.z) * Math.sin(lane.yaw);
    const v = forwardSpeed(her.car);
    const steer = Math.max(-1, Math.min(1, 2 * off + 0.3 * lat));
    return { ...EMPTY_INPUT, drive: { throttle: Math.max(0, Math.min(1, 0.5 * (speed - v))), brake: v > speed + 1 ? 0.3 : 0, steer, handbrake: false } };
  };
  return {
    sim,
    her,
    units: sim.session.police.units,
    step: () => {
      holder(sim).domain = { ...holder(sim).domain, heat: tessen(level, { ...her.car.pos }) };
      sim.step(pits().length === 0 ? drive() : EMPTY_INPUT);
    },
    yaw: () => attitude(her.car.q).yaw,
    pits,
    body: (u) => sim.world.with("car").entities.find((e) => e.id === u.id) as Car | undefined,
  };
};

export const approachScene = (straight: Straight, { level = 3, speed = 13, behind = 12, units = 1, seed = 3 }: ApproachSetup = {}): ApproachScene => {
  const route = TRAFFIC_ROUTES.find((r) => r.id === straight.route);
  if (!route) throw new Error(`no route ${straight.route}`);
  const sim = Simulation.fromSnapshot(tenOClock(seed), undefined, "off", "off");
  const p = lanePose(route, straight.s, 0);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
  sim.step();
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const her = sim.world.add({ id: 9_990_001, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  sim.session.driving = her.id;
  const points = Array.from({ length: 34 }, (_, k) => lanePose(route, straight.s - 60 + 10 * k, 0)).map((q) => [q.x, q.z] as const);
  const beats = patrolBeats();
  const us: PoliceUnit[] = Array.from({ length: units }, (_, k) => ({ unit: beats[k]!.unit, id: patrolId(beats[k]!.unit), call: { at: { ...car.pos }, kind: "secure", seconds: 10 }, stage: "respond", path: lanePath(points, points.map(() => route.speed)), along: 0, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] }));
  sim.session.police.units.push(...us);
  holder(sim).domain = { ...holder(sim).domain, heat: tessen(level, { ...car.pos }) };
  sim.step();
  // Her car at its speed along the lane, the units in the column behind her in her lane at her speed.
  const f = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
  car.pos = { ...car.pos, x: p.x, z: p.z };
  car.vel = { x: f.x * speed, y: 0, z: f.z * speed };
  car.ang = { x: 0, y: 0, z: 0 };
  [car.hold, car.asleep] = [null, false];
  placeEntity(her, car);
  us.forEach((u, k) => {
    const unit = sim.world.with("car").entities.find((e) => e.id === u.id) as Car | undefined;
    if (!unit) throw new Error(`unit ${u.id} has no body`);
    const q = lanePose(route, straight.s - behind - 11 * k, 0);
    unit.car.pos = { x: q.x, y: unit.car.pos.y, z: q.z };
    unit.car.q = { ...car.q };
    unit.car.vel = { ...car.vel };
    unit.car.ang = { x: 0, y: 0, z: 0 };
    [unit.car.hold, unit.car.asleep] = [null, false];
    placeEntity(unit, unit.car);
    u.along = progressOn(u.path, q.x, q.z, 0, 0, 100);
  });
  return sceneOf(sim, straight, level, speed);
};
