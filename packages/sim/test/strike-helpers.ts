import { EMPTY_INPUT, type DomainEvents, type EntityId, type InputFrame, type RenderPort, type Transform, type VehicleModel, type ViewDescriptor, vehicleSpec } from "@seki/core";
import { expect } from "vitest";
import { type Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { lanePose } from "../src/world/traffic";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { type CarState, forwardSpeed } from "../src/world/vehicle/state";
import { armedSim, carAt, teleportPlayer } from "./helpers";

/*
 * A car with physics against people on foot in a session without a renderer (ADR-0118, ADR-0046):
 * her at the wheel on Aleja Tysiąclecia, a walker ahead, a renderer that keeps what it is told.
 */

export type Car = Entity & { car: CarState };
export const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const TYSIACLECIA = ground(820, 352);
export const WALKER = 4_990_400;

/** Her at the wheel of `model` on Aleja Tysiąclecia, along its lane, settled on its springs; no traffic, no crowd. */
export const atTheWheel = (seed: number, model: VehicleModel = "sedan"): { sim: Simulation; car: Car; ahead: (m: number) => { x: number; y: number; z: number } } => {
  const sim = armedSim({ seed, crowd: "off", traffic: "off" });
  const lane = TRAFFIC_ROUTES.map((r) => ({ r, p: projectOn(r.points, TYSIACLECIA.x, TYSIACLECIA.z) })).sort((a, b) => a.p.d - b.p.d)[0]!;
  const pose = lanePose(lane.r, lane.p.s);
  const at = ground(pose.x, pose.z);
  teleportPlayer(sim, at, pose.yaw);
  sim.step();
  const car = sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...at }, prevPosition: { ...at }, yaw: pose.yaw, prevYaw: pose.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model, tint: 0 }, car: carAt(sim, model, at.x, at.z, pose.yaw, at.y) }) as Car;
  sim.session.driving = car.id;
  for (let i = 0; i < 30; i++) sim.step();
  const ahead = (m: number) => ground(car.car.pos.x + Math.sin(pose.yaw) * m, car.car.pos.z + Math.cos(pose.yaw) * m);
  return { sim, car, ahead };
};

/** The car rolling at `v` along its heading, its wheels turning with it. */
export const roll = (car: Car, v: number): void => {
  const yaw = car.yaw;
  car.car.vel = { x: Math.sin(yaw) * v, y: 0, z: Math.cos(yaw) * v };
  for (const w of car.car.wheels) w.omega = v / vehicleSpec(car.car.model).wheelRadius;
  car.car.asleep = false;
};

export const walker = (sim: Simulation, at: { x: number; y: number; z: number }, over: Partial<Entity> = {}): Entity =>
  sim.world.add({ id: WALKER, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: { radius: 0.38, height: 1.8 }, health: { current: 100, max: 100 }, view: { kind: "npc", preset: "civilian", look: 0 }, ...over });

/** What the renderer was told of an entity, in order: spawned with a view, despawned with a reason. */
export type Told = { readonly spawn: ViewDescriptor } | { readonly despawn: string };

/** A renderer that keeps each entity's last transform and what it was told (ADR-0046: no picture, only what it is told). */
export const port = (): { p: RenderPort; transforms: Map<EntityId, Transform>; told: Map<EntityId, Told[]> } => {
  const transforms = new Map<EntityId, Transform>();
  const told = new Map<EntityId, Told[]>();
  const tell = (id: EntityId, t: Told) => told.set(id, [...(told.get(id) ?? []), t]);
  const p = {
    spawn: (id: EntityId, v: ViewDescriptor, t: Transform) => {
      transforms.set(id, t);
      tell(id, { spawn: v });
    },
    updateTransform: (id: EntityId, t: Transform) => transforms.set(id, t),
    despawn: (id: EntityId, why: string) => tell(id, { despawn: why }),
    clear: () => {},
    setCameraMode: () => {},
    attachCamera: () => {},
    playEffect: () => {},
    setAppearance: () => {},
  } as unknown as RenderPort;
  return { p, transforms, told };
};

export const record = <K extends keyof DomainEvents>(sim: Simulation, kind: K): DomainEvents[K][] => {
  const out: DomainEvents[K][] = [];
  sim.bus.on(kind, (e) => out.push(e));
  return out;
};

/** The crimes she commits, as the street takes them each step. */
export const crimes = (sim: Simulation): { crime: string; victim?: number }[] => {
  const seen: { crime: string; victim?: number }[] = [];
  const list = sim.session.street.offences;
  const push = list.push.bind(list);
  list.push = (...o) => {
    seen.push(...o);
    return push(...o);
  };
  return seen;
};

/** Rolls the car into whoever stands ahead until the first strike; the car's forward speed the step before and after it. */
export const untilStrike = (sim: Simulation, car: Car, hits: unknown[], frame: InputFrame = EMPTY_INPUT): { before: number; after: number } => {
  let before = forwardSpeed(car.car);
  for (let i = 0; i < 240 && hits.length === 0; i++) {
    before = forwardSpeed(car.car);
    sim.step(frame);
  }
  expect(hits).toHaveLength(1);
  return { before, after: forwardSpeed(car.car) };
};
