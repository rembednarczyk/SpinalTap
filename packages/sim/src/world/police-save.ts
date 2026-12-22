import type { CrewSeat, PoliceCrewActSnapshot, PoliceSnapshot, PoliceUnitSnapshot } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "./components";
import type { CrewAct } from "./components/police";
import type { PoliceCall, PoliceDispatch, PoliceUnit } from "./police-unit";
import { lanePath } from "./police-lanes";
import { patrolBeats, patrolId } from "./police-patrol";
import type { CarState } from "./vehicle/state";
import { carOf, carSnapshotOf } from "./vehicle/saved-cars";
import { placeEntity } from "./vehicle/world-car";
import { startAct } from "./vehicle/car-act";
import { crewDoors } from "./police-crew";
import { crewSeats } from "./police-seats";
import { tessenHuntCrew } from "./tessen-squad";

/*
 * Tessen's calls and its units on them in a save (ADR-0116 stage 5b, v59, G-1211). A unit is saved
 * whole, so a loaded game drives on as the saved one would: its stage and counters, its way as it was
 * found (the line and the speeds; a load does not look for it again, the patrols' places having moved
 * on), its driver's controls, its car's body as one of hers is saved (`saved-cars.ts`) and the keys of
 * its crew out of it (`security:<n>@<since>`, G-202), who are the heat's reinforcements and are saved
 * with them, (v60, stage 5b2) its crew in the clips at its doors and (v70) who sits in it (G-1391)
 * and how far up its doors are (G-1295). The patrols on their beats are left out: their timetable is the seed's and the clock's
 * (`police-patrol.ts`), and a beat a unit is out from stays off the street (`onCall`).
 */

type Car = Entity & { car: CarState };

const callOf = (c: PoliceCall): PoliceCall => ({ at: { x: c.at.x, y: c.at.y, z: c.at.z }, kind: c.kind, seconds: c.seconds });

/** A crew member at its door: who, which door, the clip and its time, and the spot it still steps onto before it (getting in). */
const actSnapshot = (a: CrewAct): PoliceCrewActSnapshot => {
  const to = a.act.walk?.[0];
  return { key: a.key, right: a.right, kind: a.act.kind, t: a.act.t, ...(to ? { walk: [to.x, to.z] as const } : {}) };
};

const unitSnapshot = (world: World<Entity>, u: PoliceUnit): PoliceUnitSnapshot => {
  const body = world.with("car").entities.find((e) => e.id === u.id) as Car | undefined;
  return {
    unit: u.unit,
    call: callOf(u.call),
    stage: u.stage,
    path: { points: u.path.points.map(([x, z]) => [x, z] as const), speeds: [...u.path.speeds], cost: u.path.cost },
    along: u.along,
    left: u.left,
    stuck: u.stuck,
    ghost: u.ghost,
    unseen: u.unseen,
    aside: u.aside,
    blocked: u.blocked,
    input: { ...u.input },
    ...(body ? { car: carSnapshotOf(body) } : {}),
    ...(body && (u.acts.length > 0 || body.car.door > 0 || body.car.doorR > 0) ? { doors: [body.car.door, body.car.doorR] as const } : {}),
    ...(u.crew.length > 0 ? { crew: [...u.crew] } : {}),
    ...(u.seats.every((s) => s === "in") || u.seats.every((s) => s === "out") ? {} : { seats: [...u.seats] }),
    ...(u.acts.length > 0 ? { acts: u.acts.map(actSnapshot) } : {}),
  };
};

/** The calls not yet answered and the units on theirs, in the order they went out; null with none of either. */
export const policeSnapshot = (world: World<Entity>, d: PoliceDispatch): PoliceSnapshot | null =>
  d.calls.length > 0 || d.units.length > 0 ? { calls: d.calls.map(callOf), units: d.units.map((u) => unitSnapshot(world, u)) } : null;

/**
 * Who sits in a saved unit's car (`size` its crew, by the hunt's flag; null a full one). A save from before v70, as one
 * with the whole crew in or out, keeps no seats: those of its crew's keys are out, the rest in; one alone, by its clip's door.
 */
const savedSeats = (s: PoliceUnitSnapshot, size: number | null): CrewSeat[] => {
  if (s.seats) return [...s.seats];
  const crew = s.crew ?? [];
  const alone = s.acts?.some((a) => a.key === crew[0] && a.right) ? 1 : 0;
  return crewSeats(size ?? undefined).map((seat, i) => (crew.length > 1 || (crew.length === 1 && i === alone) ? "out" : seat));
};

/** A saved unit back on its call, and its car back in the world under its patrol's id where it had one, its driver at the stick. */
const restoreUnit = (world: World<Entity>, s: PoliceUnitSnapshot, flags: readonly string[]): PoliceUnit => {
  const path = lanePath(
    s.path.points.map(([x, z]) => [x, z] as const),
    [...s.path.speeds],
    s.path.cost,
  );
  const u: PoliceUnit = {
    unit: s.unit,
    id: patrolId(s.unit),
    call: callOf(s.call),
    stage: s.stage,
    path,
    along: s.along,
    left: s.left,
    stuck: s.stuck,
    ghost: s.ghost,
    unseen: s.unseen,
    aside: s.aside,
    blocked: s.blocked,
    input: { ...s.input },
    crew: [...(s.crew ?? [])],
    seats: savedSeats(s, tessenHuntCrew(flags, patrolId(s.unit))),
    acts: (s.acts ?? []).map((a) => ({ key: a.key, right: a.right, act: { ...startAct(a.kind, 0, a.walk ? [{ x: a.walk[0], z: a.walk[1] }] : undefined), t: a.t } })),
  };
  if (!s.car) return u;
  const car = carOf(s.car);
  const at = { x: s.car.pos.x, y: s.car.pos.y, z: s.car.pos.z };
  const e = world.add({ id: u.id, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, velocity: { ...s.car.vel }, view: { kind: "vehicle", model: s.car.model, tint: s.car.tint }, car, police: u }) as Car;
  placeEntity(e, car);
  // Its doors as they were, on their way too (G-1295); a save from before v70 has none: where its crew's clips move them (stage 5b2).
  [car.door, car.doorR] = s.doors ?? crewDoors(u);
  e.prevPosition = { ...e.position };
  e.prevYaw = e.yaw;
  return u;
};

/** Brings back a save's calls and units (v59); an older save's, or one with none out, leaves the dispatch empty. */
export const restorePolice = (world: World<Entity>, d: PoliceDispatch, saved: PoliceSnapshot | undefined, flags: readonly string[] = []): void => {
  if (!saved) return;
  d.calls = saved.calls.map(callOf);
  // A unit of a beat the map does not know (a save of another map's) is dropped: it has no way back to drive.
  const beats = patrolBeats().length;
  d.units = saved.units.filter((s) => s.unit < beats).map((s) => restoreUnit(world, s, flags));
};
