import { type DriveInput, bodySpec } from "@seki/core";
import { worldTimeScale } from "../systems/ability-system";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import type { PoliceUnit } from "./police-unit";
import { PIT_SIDE, axesOf, pitCars, pitHunt, pitSpeed, rearAxleOf } from "./police-pit";
import { STOP_GAP, lookAhead, speedTo, steerAt } from "./police-driver";
import { lanePointsNear } from "./police-lanes";
import { runs } from "./police-pursuit";
import { driveModeOf } from "./vehicle/drive-mode";
import { roofOf } from "./vehicle/body";
import { realVelocity } from "./vehicle/car-pace";
import { type CarState, forwardSpeed } from "./vehicle/state";
import { worldGround } from "./vehicle/world-car";

/*
 * The draw up to her rear corner before a PIT (ADR-0116 §5, stage 6f). Patterns: Reynolds's offset pursuit (the point
 * steered for set off its quarry, as the column of stage 6c) and the PIT of US police, whose car first draws level with
 * the rear corner of the car fleeing on the side of a free lane, then turns in. Differences: one unit of the hunt only
 * (the first of its level's by id, the one with the right to a PIT), and off the lane graph's ways: it reads the lane
 * beside her and the room on it itself. Its driver keeps no state: each step it draws up while it may, and gives it up
 * (back to its column, `pursue`) the step it may not, so a save loads into the same drive.
 */

type Car = Entity & { car: CarState };
type Flat = { readonly x: number; readonly z: number };
/** Her side: her left (-1, the side Poland overtakes on) or her right (1). */
export type PitSide = -1 | 1;

/** The unit draws up from this far from her at most (m, middle to middle): the column's first place (`BEHIND`, 9 m) and its lead's 3 s at her speed's difference, with room. */
export const APPROACH_REACH = 40;
/** A lane beside her: a lane's line within this of where the unit's middle will be (m), half a lane (2.75–3.5 m wide). */
export const LANE_ROOM = 1.5;
/** The unit's speed off hers to close on its place along her: this per metre off it (1/s), and this at most either way (m/s). */
export const CLOSING = { gain: 0.8, most: 6 } as const;
/**
 * With a lane the other way beside her the strip is read for this long ahead (s): whoever comes onto it within it at their speed off
 * hers (the oncoming at the sum of both) keeps the unit off it. The last of its draw up, its PIT's turn (`PIT_STEER`) and
 * its way back to her lane behind her, with room. Seconds of the unit's, the world's: the longer in hers the slower the world
 * (`pitSide`), as the velocities on her road are read (`realVelocity`).
 */
export const ONCOMING_TIME = 4;

/** The unit's middle at her rear corner in her car's frame (m): its bumper at her rear axle, its side the middle of `PIT_SIDE` off hers. */
export const placeBeside = (her: CarState, unit: CarState, side: PitSide): { along: number; lat: number } => {
  const [hh, hu] = [bodySpec(her.model).half, bodySpec(unit.model).half];
  return { along: rearAxleOf(her.model) - hu.z, lat: side * (hh.x + hu.x + (PIT_SIDE.least + PIT_SIDE.most) / 2) };
};

/** A point in her car's frame, in the world. */
const onHer = (her: CarState, along: number, lat: number): Flat => {
  const { f, r } = axesOf(her);
  return { x: her.pos.x + f.x * along + r.x * lat, z: her.pos.z + f.z * along + r.z * lat };
};

/** A point of the world in her car's frame. */
export const inHerFrame = (her: CarState, p: Flat): { along: number; lat: number } => {
  const { f, r } = axesOf(her);
  const [dx, dz] = [p.x - her.pos.x, p.z - her.pos.z];
  return { along: dx * f.x + dz * f.z, lat: dx * r.x + dz * r.z };
};

type LanesNear = typeof lanePointsNear;

/** The lanes within `LANE_ROOM` of where the unit will be beside her on `side`, at her rear axle and at her front bumper. */
const lanesBeside = (her: CarState, unit: CarState, side: PitSide, near: LanesNear): ReturnType<LanesNear>[] => {
  const { lat } = placeBeside(her, unit, side);
  return [rearAxleOf(her.model), bodySpec(her.model).half.z].map((s) => onHer(her, s, lat)).map((p) => near(p.x, p.z, LANE_ROOM));
};

/**
 * The lane beside her on `side` where the unit will be, at her rear axle and at her front bumper: "same" running her
 * way, "other" the other way, null with none at either.
 */
export const laneBeside = (her: CarState, unit: CarState, side: PitSide, near: LanesNear = lanePointsNear): "same" | "other" | null => {
  const lanes = lanesBeside(her, unit, side, near);
  if (lanes.some((l) => l.length === 0)) return null;
  const { f } = axesOf(her);
  return lanes[0]!.some((q) => runs(q, f)) ? "same" : "other";
};

/**
 * Does a lane the other way run beside her on `side` where the unit will be, at her rear axle or at her front bumper
 * (`laneBeside`'s points)? Always on the other way's lane, and on her way's where one the other way meets it.
 */
export const otherWayBeside = (her: CarState, unit: CarState, side: PitSide, near: LanesNear = lanePointsNear): boolean => {
  const { f } = axesOf(her);
  return lanesBeside(her, unit, side, near).some((l) => l.some((q) => !runs(q, f)));
};

/** A thing on the road: its middle, its half extents across her and along her (m), and its velocity (m/s, none standing). */
export interface Occupant {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly l: number;
  readonly vx?: number;
  readonly vz?: number;
}

/**
 * The strip the unit draws up over on `side`: from its tail (`from`, m along her, at most her tail) to her front bumper,
 * from `PIT_SIDE.least` off her side to `PIT_SIDE.most` and the unit's width off it. In her frame: least and most along
 * her and across her (to her right).
 */
export const stripOf = (her: CarState, unit: CarState, side: PitSide, from: number): { back: number; front: number; least: number; most: number } => {
  const [hh, hu] = [bodySpec(her.model).half, bodySpec(unit.model).half];
  const [a, b] = [side * (hh.x + PIT_SIDE.least), side * (hh.x + PIT_SIDE.most + 2 * hu.x)];
  return { back: Math.min(from, -hh.z), front: hh.z, least: Math.min(a, b), most: Math.max(a, b) };
};

/**
 * Is any of `occupants` on the strip (`stripOf`) now or within `ahead` seconds, each at its velocity off hers along her
 * (an oncoming car closing at the sum of both speeds)?
 */
export const stripTaken = (her: CarState, strip: ReturnType<typeof stripOf>, occupants: Iterable<Occupant>, ahead = 0): boolean => {
  const { f } = axesOf(her);
  const herAlong = her.vel.x * f.x + her.vel.z * f.z;
  for (const o of occupants) {
    const p = inHerFrame(her, o);
    const moved = ((o.vx ?? 0) * f.x + (o.vz ?? 0) * f.z - herAlong) * ahead;
    const [near, far] = [p.along + Math.min(0, moved), p.along + Math.max(0, moved)];
    if (far + o.l >= strip.back && near - o.l <= strip.front && p.lat + o.w >= strip.least && p.lat - o.w <= strip.most) return true;
  }
  return false;
};

/**
 * Everyone and everything on the road but her car and the unit, each at the speed it is seen at: the traffic's cars, the
 * other cars, those on foot (their `velocity` is the world's time's, seen the slower the slower the world).
 */
const occupantsOf = (ctx: SimContext, her: Car, unit: Car): Occupant[] => {
  const out: Occupant[] = [];
  for (const v of ctx.world.with("vehicle")) {
    out.push({ x: v.position.x, z: v.position.z, w: v.vehicle.half.w, l: v.vehicle.half.l, vx: v.velocity?.x, vz: v.velocity?.z });
  }
  for (const c of ctx.world.with("car")) {
    if (c.id === her.id || c.id === unit.id) continue;
    const half = bodySpec(c.car.model).half;
    const v = realVelocity(ctx, c as Car);
    out.push({ x: c.car.pos.x, z: c.car.pos.z, w: half.x, l: half.z, vx: v.x, vz: v.z });
  }
  const pace = worldTimeScale(ctx);
  for (const b of ctx.world.with("body")) {
    if (b.seated !== undefined || b.player) continue;
    const v = b.velocity ?? { x: 0, z: 0 };
    out.push({ x: b.position.x, z: b.position.z, w: b.body.radius, l: b.body.radius, vx: v.x * pace, vz: v.z * pace });
  }
  return out;
};

/** A side's lane beside her and whether its strip is free. */
export interface SideRead {
  readonly side: PitSide;
  readonly lane: "same" | "other" | null;
  readonly free: boolean;
}

/** The side to draw up on of those read: one with a lane and its strip free; her way's lane before the other way's, then her left. */
export const pickSide = (read: readonly SideRead[]): PitSide | null => {
  const rank = (o: SideRead): number => (!o.lane || !o.free ? 0 : o.lane === "same" ? 2 : 1);
  const best = [...read].sort((a, b) => rank(b) - rank(a) || a.side - b.side)[0];
  return best && rank(best) > 0 ? best.side : null;
};

/**
 * The side the unit draws up on (`pickSide`): one with a lane beside her (`laneBeside`) and its strip free of walls in
 * the unit's height and of anyone on it (with a lane the other way beside her, `otherWayBeside`, also of anyone coming
 * onto it in `ONCOMING_TIME`).
 * Null with none.
 */
export const pitSide = (ctx: SimContext, her: Car, unit: Car): PitSide | null => {
  const occupants = occupantsOf(ctx, her, unit);
  const tail = inHerFrame(her.car, unit.car.pos).along - bodySpec(unit.car.model).half.z;
  const read = ([-1, 1] as const).map((side): SideRead => {
    const lane = laneBeside(her.car, unit.car, side);
    if (!lane) return { side, lane, free: false };
    const s = stripOf(her.car, unit.car, side, tail);
    const ahead = otherWayBeside(her.car, unit.car, side) ? ONCOMING_TIME / worldTimeScale(ctx) : 0;
    if (stripTaken(her.car, s, occupants, ahead)) return { side, lane, free: false };
    const corners = [onHer(her.car, s.back, s.least), onHer(her.car, s.front, s.least), onHer(her.car, s.front, s.most), onHer(her.car, s.back, s.most)];
    return { side, lane, free: !worldGround(ctx).solidIn!(corners, driveModeOf(unit.car).groundUnder(unit.car), roofOf(unit.car.model)) };
  });
  return pickSide(read);
};

/** The unit's speed off hers for `off` metres short of its place along her (m/s, negative past it). */
export const closing = (off: number): number => Math.max(-CLOSING.most, Math.min(CLOSING.most, CLOSING.gain * off));

/**
 * The unit's driver drawing up to her rear corner on `side`: the wheel to the line beside her (pure pursuit, `steerAt`),
 * the speed hers and `closing` to its place along her. Not yet out beside her (its middle off the line by more than
 * its half width), it keeps `STOP_GAP` behind her tail. Hers is her own speed, as the traffic behind her reads it: with the
 * world slowed the unit drops back from her as the rest of the world does, and unslowed again it is at her speed, not past it.
 */
export const approachInput = (her: CarState, unit: CarState, side: PitSide): DriveInput => {
  const [hh, hu] = [bodySpec(her.model).half, bodySpec(unit.model).half];
  const want = placeBeside(her, unit, side);
  const now = inHerFrame(her, unit.pos);
  const beside = Math.abs(now.lat - want.lat) <= hu.x;
  const along = beside ? want.along : Math.min(want.along, -hh.z - STOP_GAP - hu.z);
  const v = forwardSpeed(unit);
  const { steer } = steerAt(unit, onHer(her, now.along + lookAhead(Math.abs(v)), want.lat));
  const { f } = axesOf(her);
  return speedTo(v, her.vel.x * f.x + her.vel.z * f.z + closing(along - now.along), steer);
};

/** Does the unit head her way (its heading within a quarter turn of hers)? */
export const herWay = (her: CarState, unit: CarState): boolean => {
  const [a, b] = [axesOf(unit).f, axesOf(her).f];
  return a.x * b.x + a.z * b.z > 0;
};

/** Is the car within `APPROACH_REACH` of her car, middle to middle? */
const inReach = (her: CarState, car: CarState): boolean => Math.hypot(car.pos.x - her.pos.x, car.pos.z - her.pos.z) <= APPROACH_REACH;

/** Is the car within reach of her car, heading her way (one that may draw up to her corner by its place)? */
const onHerTail = (her: CarState, car: CarState): boolean => inReach(her, car) && herWay(her, car);

/**
 * May unit `u` draw up to her corner: the PIT's hunt, her speed a PIT's, it within reach of her her way, and the first
 * by id of the hunt's units within reach her way (the one with the right to the PIT; the others keep to the column)?
 * One turned off her way (round after its PIT, or across the street) leaves the right to the next.
 */
const mayApproach = (ctx: SimContext, u: PoliceUnit, body: Car, her: Car): boolean => {
  if (!pitHunt(ctx, u) || !pitSpeed(her.car) || !onHerTail(her.car, body.car)) return false;
  const cars = ctx.world.with("car").entities as Car[];
  const near = (o: PoliceUnit): boolean => cars.some((c) => c.id === o.id && onHerTail(her.car, c.car));
  return !ctx.session.police.units.some((o) => o.id < u.id && pitHunt(ctx, o) && near(o));
};

/**
 * One step of unit `u`'s draw up to her rear corner (stage 6f), after its PIT's step found it free and not begun: while it
 * may, its controls are the draw's; else they stay its column's (`pursue`). True while it draws up.
 */
export const stepApproach = (ctx: SimContext, u: PoliceUnit): boolean => {
  const cars = pitCars(ctx, u);
  if (!cars || !mayApproach(ctx, u, cars.body, cars.her)) return false;
  const side = pitSide(ctx, cars.her, cars.body);
  if (side === null) return false;
  u.input = approachInput(cars.her.car, cars.body.car, side);
  return true;
};
