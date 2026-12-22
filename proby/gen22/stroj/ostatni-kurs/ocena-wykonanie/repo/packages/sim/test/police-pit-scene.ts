import { type DomainState, type HeatState, type InputFrame, type SaveSnapshot, type Vec3, bodySpec, hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import type { PoliceUnit } from "../src/world/components/police";
import { lanePath } from "../src/world/police-lanes";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { rearAxleOf } from "../src/world/police-pit";
import { PARKED_INPUT } from "../src/world/police-unit";
import { crewSeats } from "../src/world/police-seats";
import { lanePose } from "../src/world/traffic";
import { attitude } from "../src/world/vehicle/frame";
import type { CarState } from "../src/world/vehicle/state";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "./helpers";

/*
 * The PIT's scene (ADR-0116 stage 6e) on Grafa on the Nabrzeże, seed 3, 10 o'clock, traffic and crowd off: her at the
 * wheel of a sedan on Grafa's lane `HER_S` m along it at `speed`, Tessen hunting her at `level` in contact, and one unit
 * of the hunt with its body, its front bumper `gap` m off her left side and `along` m from her rear axle, at her speed
 * (`police-pit.test.ts`).
 */

export type Car = Entity & { car: CarState };

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
/** 8.5 m of carriageway from 190 m on, straight past 260 m (`police-round-parked`). */
export const HER_S = 200;
const UNIT = patrolBeats()[0]!.unit;

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const tessen = (level: HeatState["level"], at: Vec3): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: at, searchLeft: 60, cooldown: 0 });

export interface PitScene {
  readonly sim: Simulation;
  readonly her: Car;
  readonly unit: Car;
  readonly u: PoliceUnit;
  /** One step, Tessen kept in contact with her at `level` (her input `input`, none by default). */
  readonly step: (input?: InputFrame) => void;
  /** Her car's heading (rad). */
  readonly yaw: () => number;
  /** Sets the domain's flags (a PIT's of a while ago). */
  readonly flags: (flags: readonly string[]) => void;
}

export interface PitSetup {
  readonly level?: HeatState["level"];
  readonly speed?: number;
  readonly gap?: number;
  readonly along?: number;
}

export const pitScene = ({ level = 3, speed = 12, gap = 1, along = 0 }: PitSetup = {}): PitScene => {
  const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
  const p = lanePose(GRAFA, HER_S, 0);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
  sim.step();
  const yaw = p.yaw;
  const car = carAt(sim, "sedan", p.x, p.z, yaw);
  const her = sim.world.add({ id: 9_990_001, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  sim.session.driving = her.id;
  const points = Array.from({ length: 18 }, (_, k) => lanePose(GRAFA, HER_S - 40 + 10 * k, 0)).map((q) => [q.x, q.z] as const);
  const at = { ...car.pos };
  const u: PoliceUnit = { unit: UNIT, id: patrolId(UNIT), call: { at, kind: "secure", seconds: 10 }, stage: "respond", path: lanePath(points, points.map(() => GRAFA.speed)), along: 0, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] };
  sim.session.police.units.push(u);
  const keep = (): void => {
    holder(sim).domain = { ...holder(sim).domain, heat: tessen(level, { ...her.car.pos }) };
  };
  keep();
  sim.step();
  const unit = sim.world.with("car").entities.find((e) => e.id === u.id) as Car | undefined;
  if (!unit) throw new Error("the unit has no body");
  // Her car at its speed along the lane, the unit's front bumper by her rear corner on her left.
  const [f, r] = [{ x: Math.sin(yaw), z: Math.cos(yaw) }, { x: Math.cos(yaw), z: -Math.sin(yaw) }];
  const [hh, hu] = [bodySpec("sedan").half, bodySpec("tessen-hover").half];
  const back = rearAxleOf("sedan") + along - hu.z;
  const side = -(hh.x + hu.x + gap);
  car.pos = { ...car.pos, x: at.x, z: at.z };
  car.vel = { x: f.x * speed, y: 0, z: f.z * speed };
  unit.car.pos = { x: at.x + f.x * back + r.x * side, y: unit.car.pos.y, z: at.z + f.z * back + r.z * side };
  unit.car.q = { ...car.q };
  unit.car.vel = { ...car.vel };
  unit.car.ang = { x: 0, y: 0, z: 0 };
  for (const c of [car, unit.car]) [c.hold, c.asleep] = [null, false];
  placeEntity(her, car);
  placeEntity(unit, unit.car);
  return {
    sim,
    her,
    unit,
    u,
    step: (input) => {
      keep();
      sim.step(input);
    },
    yaw: () => attitude(her.car.q).yaw,
    flags: (flags) => {
      holder(sim).domain = { ...holder(sim).domain, flags: [...holder(sim).domain.flags, ...flags] };
    },
  };
};
