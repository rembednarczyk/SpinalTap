import type { CarRightingSnapshot, CarSnapshot, EntityId, Vec3, VehicleModel } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../components";
import type { SessionState } from "../context";
import { endOnFoot } from "../on-foot";
import { startAct } from "./car-act";
import { scale } from "./frame";
import { unslowed } from "./rammed";
import { type CarState, type Righting, newCar } from "./state";
import { placeEntity } from "./world-car";

/*
 * The player's cars in a save (ADR-0097, v52): the one she drives and those she left standing.
 * Unkeyed, they are saved by themselves (as the bodies of a won mugging are, `stray-bodies.ts`),
 * each with its body's whole state, so a loaded game drives on as the saved one would; what the
 * step measures afresh (the contacts, the loads, the tyres' forces) is left out.
 */

/** Ids of the player's cars: past every route's block of the traffic's ids (`VEHICLE_ID_BASE`). */
export const PLAYER_CAR_ID_BASE = 3_990_000;

type Car = Entity & { car: CarState };

/** Her cars: Tessen's patrol car standing empty is none of hers (ADR-0116 §6, under her cars' ids), it stands again with its chunk. */
const cars = (world: World<Entity>): Car[] => [...(world.with("car").entities as Car[])].filter((c) => c.id >= PLAYER_CAR_ID_BASE).sort((a, b) => a.id - b.id);

/** Her cars' ids, oldest first: the order a save keeps them in (`restoreCars` numbers them so). */
export const savedCarIds = (world: World<Entity>): EntityId[] => cars(world).map((c) => c.id);

/** The id for her next car: past the highest of those in the world (a load brings them back under theirs). */
export const nextCarId = (world: World<Entity>): EntityId => cars(world).reduce((id, c) => Math.max(id, c.id + 1), PLAYER_CAR_ID_BASE);

const v = (p: { x: number; y: number; z: number }) => ({ x: p.x, y: p.y, z: p.z });
const quat = (q: { w: number; x: number; y: number; z: number }) => ({ w: q.w, x: q.x, y: q.y, z: q.z });
/** An overturned car's turn under way, saved and loaded alike (G-1158, v57): its parts copied. */
const turnOf = (r: CarRightingSnapshot): Righting => ({ from: quat(r.from), to: quat(r.to), y0: r.y0, sunk: r.sunk, ground: r.ground, n: v(r.n), shift: v(r.shift), t: r.t });

/** A car's body and look as saved, but whether she drives it (also a patrol car's on a call, ADR-0116 stage 5b). */
export const carSnapshotOf = (e: Car): CarSnapshot => {
  const c = e.car;
  const look = e.view?.kind === "vehicle" ? e.view : { model: c.model, tint: 0 };
  const k = unslowed(c);
  return {
    model: c.model,
    tint: look.tint,
    pos: v(c.pos),
    q: quat(c.q),
    vel: v(scale(c.vel, k)),
    ang: v(scale(c.ang, k)),
    wheels: c.wheels.map((w) => ({ omega: w.omega * k, compression: w.compression, alpha: w.alpha })),
    rpm: c.rpm,
    gear: c.gear,
    shift: c.shift,
    controls: { ...c.controls },
    asleep: c.asleep,
    still: c.still,
    ...(c.hold ? { hold: v(c.hold) } : {}),
    ...(c.damage > 0 ? { damage: c.damage } : {}),
    ...(c.trunk ? { trunk: true as const } : {}),
    // On repulsors (v55): each pod's compression and the air brake, and the locator while it runs.
    ...(c.hover ? { repulsors: [...c.hover.repulsors], airBrake: c.hover.airBrake } : {}),
    ...(c.locator !== undefined ? { locator: c.locator } : {}),
    // Overturned (G-1158, v57): its seconds lying and its turn back under way.
    ...(c.overturned !== undefined ? { overturned: c.overturned } : {}),
    ...(c.righting ? { righting: turnOf(c.righting) } : {}),
    ...(c.rightings ? { rightings: { ...c.rightings } } : {}),
  };
};

/** A car standing on the floor at `at`, whole, as a save keeps it: a world made with one of hers in it (ADR-0144). */
export const standingCar = (model: VehicleModel, tint: number, at: Vec3, yaw: number): CarSnapshot => ({ ...carSnapshotOf({ car: newCar(model, at.x, at.y, at.z, yaw) } as Car), tint });

/** Her cars, oldest first. */
export const carsSnapshot = (world: World<Entity>, session: Pick<SessionState, "driving" | "carAct">): CarSnapshot[] =>
  cars(world).map((e) => {
    const mine = e.id === session.driving;
    return {
      ...carSnapshotOf(e),
      ...(mine ? { driving: true as const } : {}),
      ...(mine && session.carAct ? { act: { kind: session.carAct.kind, t: session.carAct.t } } : {}),
    };
  });

/** A car's body as saved (hers, or a patrol car's on a call). */
export const carOf = (s: CarSnapshot): CarState => {
  const c = newCar(s.model, s.pos.x, 0, s.pos.z, 0);
  c.pos = v(s.pos);
  c.q = { ...s.q };
  c.vel = v(s.vel);
  c.ang = v(s.ang);
  s.wheels.forEach((w, i) => {
    const wheel = c.wheels[i];
    if (!wheel) return;
    wheel.omega = w.omega;
    wheel.compression = w.compression;
    wheel.alpha = w.alpha;
  });
  c.rpm = s.rpm;
  c.gear = s.gear;
  c.shift = s.shift;
  c.controls = { ...s.controls };
  c.asleep = s.asleep;
  c.still = s.still;
  c.hold = s.hold ? v(s.hold) : null;
  c.damage = s.damage ?? 0;
  if (s.trunk) c.trunk = true;
  if (c.hover) {
    // A car on repulsors as saved (v55); one saved without them hovers from its first step (`newCar`'s state).
    const r = s.repulsors;
    if (r && r.length === c.hover.repulsors.length) c.hover.repulsors = [...r];
    c.hover.airBrake = s.airBrake ?? 0;
    c.hover.manned = s.driving === true;
  }
  if (s.locator !== undefined) c.locator = s.locator;
  if (s.overturned !== undefined) c.overturned = s.overturned;
  if (s.righting) c.righting = turnOf(s.righting);
  if (s.rightings) c.rightings = { ...s.rightings };
  return c;
};

/**
 * Her cars back in the world under ids of their own, in their order; the one she drove with her at
 * its wheel (or getting in or out of it, the clip where it was).
 */
export const restoreCars = (world: World<Entity>, session: Pick<SessionState, "driving" | "carAct">, player: Entity | null, saved: readonly CarSnapshot[] | undefined): void => {
  (saved ?? []).forEach((s, i) => {
    const id = PLAYER_CAR_ID_BASE + i;
    const car = carOf(s);
    const e = world.add({ id, position: v(s.pos), prevPosition: v(s.pos), yaw: 0, prevYaw: 0, pitch: 0, velocity: v(s.vel), view: { kind: "vehicle", model: s.model, tint: s.tint }, car }) as Car;
    placeEntity(e, car);
    e.prevPosition = { ...e.position };
    e.prevYaw = e.yaw;
    if (!s.driving || !player) return;
    session.driving = id;
    session.carAct = s.act ? { ...startAct(s.act.kind), t: s.act.t } : null;
    player.seated = id;
    // A save from before G-1933 may keep a climb, a roll or a jump she got in with.
    endOnFoot(player);
    player.position = { ...e.position };
    player.prevPosition = { ...e.position };
    player.velocity = { x: 0, y: 0, z: 0 };
    player.yaw = e.yaw;
    player.prevYaw = e.yaw;
  });
};
