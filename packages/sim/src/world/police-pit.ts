import { type DriveInput, type DrivingAssist, type EntityId, type VehicleModel, bodySpec, hoverSpec, vehicleSpec } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import type { PoliceUnit } from "./police-unit";
import { joinedUnits, keptOnHunt, tessenHunts } from "./police-chase";
import { blockRank } from "./police-block";
import { lowerFlag, raiseFlag } from "./domain-ops";
import { attitude } from "./vehicle/frame";
import { driveModeOf } from "./vehicle/drive-mode";
import { roofOf } from "./vehicle/body";
import type { CarState } from "./vehicle/state";
import { worldGround } from "./vehicle/world-car";
import { worldTimeScale } from "../systems/ability-system";

/*
 * The PIT of Tessen's hunt (ADR-0116 §5, stage 6e): at level 3, her at the wheel at 8–18 m/s, a unit of the hunt with
 * its front bumper by her rear corner (0.5–1.5 m off her side, within 0.5 m of her rear axle along her) and 30 m clear
 * before her, the unit's driver turns into her car for 0.6 s; what it does to her car is the bodies' crash alone
 * (`car-pair.ts`), no turn put on it. At most once in 20 s for a unit. Pattern: the PIT maneuver of US police (the
 * bumper into the rear corner of the car fleeing, up to some 55–65 km/h) and GTA V's chases.
 */

type Car = Entity & { car: CarState };
type Flat = { readonly x: number; readonly z: number };

/** Her car's speed over the ground (m/s) a PIT takes: 30–65 km/h. */
export const PIT_SPEED = { least: 8, most: 18 } as const;
/** The gap between the unit's side and hers at its front bumper (m). */
export const PIT_SIDE = { least: 0.5, most: 1.5 } as const;
/** The unit's front bumper this far along her from her rear axle at most (m). */
export const PIT_AXLE = 0.5;
/** Clear road before her (m): no wall and nobody on foot. */
export const PIT_CLEAR = 30;
/** How long the unit's driver turns into her car (s). */
export const PIT_STEER = 0.6;
/** A unit's PIT once in this many seconds at most. */
export const PIT_EVERY = 20;
/**
 * Its throttle and assists meanwhile: full throttle, and no assist holding its turn rate to its side force's
 * (`hover.ts`), as a driver in a PIT turns the wheel hard and drives into her corner (stage 6e's measure: with
 * the assist and half throttle her car turned 5–123°, median 12°, over 27 places and speeds; so, 4–160°, median 97°).
 */
const PIT_THROTTLE = 1;
const PIT_ASSIST: DrivingAssist = "off";

/**
 * The world's pace over a unit's PIT (G-1828): the world's steps it has lived at step `t` are `scale * t - offset`, at the
 * pace `scale` (`worldTimeScale`) since it last changed. Its turn into her and its 20 s wait both go by them, as the unit's
 * body does (`carPace`, G-1863): slowed, the turn takes more steps and turns the unit by the same angle.
 */
export interface PitPace {
  readonly scale: number;
  readonly offset: number;
}

/**
 * The flag of a unit's PIT, `<id>@<tick>` its start, and `/<scale>/<offset>` once the world's pace has changed over it:
 * a load keeps the turn and the wait (no change of the save), and the flag changes only with the pace.
 */
export const PIT_PREFIX = "tessen-pit:";
export const pitFlag = (id: EntityId, tick: number, pace?: PitPace): string =>
  `${PIT_PREFIX}${id}@${tick}${pace ? `/${pace.scale}/${pace.offset}` : ""}`;

/** The unit's PIT's flag, the tick it started and the world's pace over it (none: the world's own), or null. */
export const pitOf = (flags: readonly string[], id: EntityId): { flag: string; since: number; pace?: PitPace } | null => {
  const head = `${PIT_PREFIX}${id}@`;
  const flag = flags.find((f) => f.startsWith(head));
  if (flag === undefined) return null;
  const [since, scale, offset] = flag.slice(head.length).split("/").map(Number);
  return scale === undefined || offset === undefined ? { flag, since: since! } : { flag, since: since!, pace: { scale, offset } };
};

/** Where a unit's PIT is, `lived` seconds of the world's time after it started: turning into her, waiting out its 20 s, or free to start one (null: none begun). */
export const pitPhase = (lived: number | null): "steer" | "wait" | "free" =>
  lived === null || lived >= PIT_EVERY ? "free" : lived < PIT_STEER ? "steer" : "wait";

/** Her rear axle along her body from its centre (m, behind it): the rear wheels', or on repulsors the rear pods'. */
export const rearAxleOf = (model: VehicleModel): number => {
  const hover = hoverSpec(model);
  if (hover) return Math.min(...hover.repulsors.pods.map((p) => p.z));
  const spec = vehicleSpec(model);
  return -spec.wheelbase * (1 - spec.frontShare);
};

/** Her car's axes on the ground: forward and to its right. */
export const axesOf = (car: CarState): { f: Flat; r: Flat } => {
  const yaw = attitude(car.q).yaw;
  return { f: { x: Math.sin(yaw), z: Math.cos(yaw) }, r: { x: Math.cos(yaw), z: -Math.sin(yaw) } };
};

/**
 * The unit's front bumper in her car's frame: the gap between its side and hers (m), how far along her it is from her
 * rear axle (m, forward positive), and whether it heads her way.
 */
export const bumperBy = (her: CarState, unit: CarState): { gap: number; along: number; sameWay: boolean } => {
  const [h, u] = [axesOf(her), axesOf(unit)];
  const reach = bodySpec(unit.model).half.z;
  const dx = unit.pos.x + u.f.x * reach - her.pos.x;
  const dz = unit.pos.z + u.f.z * reach - her.pos.z;
  const lat = dx * h.r.x + dz * h.r.z;
  const gap = Math.abs(lat) - bodySpec(her.model).half.x - bodySpec(unit.model).half.x;
  return { gap, along: dx * h.f.x + dz * h.f.z - rearAxleOf(her.model), sameWay: u.f.x * h.f.x + u.f.z * h.f.z > 0 };
};

/** Is the unit's bumper at her rear corner for a PIT? */
export const atHerCorner = (her: CarState, unit: CarState): boolean => {
  const b = bumperBy(her, unit);
  return b.sameWay && b.gap >= PIT_SIDE.least && b.gap <= PIT_SIDE.most && Math.abs(b.along) <= PIT_AXLE;
};

/** Is her car's speed a PIT's? */
export const pitSpeed = (her: CarState): boolean => {
  const v = Math.hypot(her.vel.x, her.vel.z);
  return v >= PIT_SPEED.least && v <= PIT_SPEED.most;
};

/**
 * The road a PIT throws her car over: from her rear bumper to `PIT_CLEAR` past her front one, as wide as she is long
 * (the sweep of her body turned about its centre). Its corners, in order round it.
 */
export const pitLane = (her: CarState): Flat[] => {
  const { f, r } = axesOf(her);
  const half = bodySpec(her.model).half.z;
  const [back, ahead] = [-half, half + PIT_CLEAR];
  const at = (s: number, w: number): Flat => ({ x: her.pos.x + f.x * s + r.x * w, z: her.pos.z + f.z * s + r.z * w });
  return [at(back, -half), at(ahead, -half), at(ahead, half), at(back, half)];
};

/** Is anyone of `walkers` on the PIT's road before her? */
export const walkerAhead = (her: CarState, walkers: Iterable<Flat>): boolean => {
  const { f, r } = axesOf(her);
  const half = bodySpec(her.model).half.z;
  for (const p of walkers) {
    const [dx, dz] = [p.x - her.pos.x, p.z - her.pos.z];
    const s = dx * f.x + dz * f.z;
    if (s >= -half && s <= half + PIT_CLEAR && Math.abs(dx * r.x + dz * r.z) <= half) return true;
  }
  return false;
};

/** Her car's road before her clear for a PIT: no wall in her body's height on it (`solidIn`), and nobody on foot. */
const clearAhead = (ctx: SimContext, her: CarState): boolean => {
  const walkers = ctx.world.with("body").entities.filter((b) => !b.player).map((b) => b.position);
  if (walkerAhead(her, walkers)) return false;
  return !worldGround(ctx).solidIn!(pitLane(her), driveModeOf(her).groundUnder(her), roofOf(her.model));
};

/**
 * The unit's driver into her car: the wheel full over to her side, the throttle full. Positive steer turns left. Its turn
 * begun (`turning`), the wheel stays over as it is (`controls`, saved with the car): with the world slowed she is far ahead
 * by the turn's end and off the unit's other side, and read anew it steered back (18° turned at 0.3 of the pace, not 27°).
 */
export const pitInput = (unit: CarState, her: CarState, turning = false): DriveInput => {
  const { r } = axesOf(unit);
  const lat = (her.pos.x - unit.pos.x) * r.x + (her.pos.z - unit.pos.z) * r.z;
  const steer = turning && unit.controls.steer !== 0 ? Math.sign(unit.controls.steer) : lat < 0 ? 1 : -1;
  return { throttle: PIT_THROTTLE, brake: 0, steer, handbrake: false };
};

/** Tessen hunting her at the wheel at level 3 in contact, and unit `u` one of the hunt's on its way, its crew in. */
export const pitHunt = (ctx: SimContext, u: PoliceUnit): boolean => {
  const heat = ctx.state.domain.heat;
  if (!tessenHunts(heat) || heat.searching || heat.level < 3 || ctx.session.carAct) return false;
  if (u.stage !== "respond" || u.crew.length > 0 || u.acts.length > 0) return false;
  // The unit of the road block (stage 6g) is never the PIT's: two of the hunt with PITs, one blocking (§5, level 3).
  const joined = joinedUnits(ctx.state.domain.flags);
  return keptOnHunt(ctx.session.police, u, heat, joined) && !blockRank(ctx.session.police, u, heat, joined);
};

/** May unit `u` with its body start a PIT on her car now (the hunt's level, its crew, her speed, its place, the road)? */
const pitReady = (ctx: SimContext, u: PoliceUnit, body: Car, her: Car): boolean =>
  pitHunt(ctx, u) && pitSpeed(her.car) && atHerCorner(her.car, body.car) && clearAhead(ctx, her.car);

/** Unit `u`'s body and her car at its wheel, or null. */
export const pitCars = (ctx: SimContext, u: PoliceUnit): { body: Car; her: Car } | null => {
  const cars = ctx.world.with("car").entities as Car[];
  const body = cars.find((e) => e.id === u.id);
  const her = ctx.session.driving === null ? undefined : cars.find((e) => e.id === ctx.session.driving);
  return body && her ? { body, her } : null;
};

/** The unit's PIT, its flag rewritten only when the world's pace is not the one over it (`PitPace`), and the pace. */
const pacedPit = (ctx: SimContext, id: EntityId, scale: number): { flag: string; since: number; pace: PitPace } | null => {
  const pit = pitOf(ctx.state.domain.flags, id);
  if (!pit) return null;
  const pace = pit.pace ?? { scale: 1, offset: pit.since };
  if (pace.scale === scale) return { ...pit, pace };
  const lived = pace.scale * ctx.tick - pace.offset;
  const next = { scale, offset: scale * ctx.tick - lived };
  lowerFlag(ctx, pit.flag);
  raiseFlag(ctx, pitFlag(id, pit.since, next));
  return { flag: pitFlag(id, pit.since, next), since: pit.since, pace: next };
};

/**
 * One step of unit `u`'s PIT, after its driver's own controls of the step (`stepUnit`): in its turn into her car the
 * wheel is the PIT's; past it, it drives on after her; its 20 s out, its flag goes, and it may start another. The
 * phase it is in after the step: "free" with no PIT begun (its driver may draw up to her corner, stage 6f).
 */
export const stepPit = (ctx: SimContext, u: PoliceUnit): ReturnType<typeof pitPhase> => {
  const scale = worldTimeScale(ctx);
  const pit = pacedPit(ctx, u.id, scale);
  const phase = pitPhase(pit && (pit.pace.scale * ctx.tick - pit.pace.offset) * ctx.dt);
  if (pit && phase === "free") lowerFlag(ctx, pit.flag);
  delete u.assist;
  if (phase === "wait") return phase;
  const cars = pitCars(ctx, u);
  if (!cars) return phase;
  if (phase === "free") {
    if (!pitReady(ctx, u, cars.body, cars.her)) return phase;
    raiseFlag(ctx, pitFlag(u.id, ctx.tick, scale === 1 ? undefined : { scale, offset: scale * ctx.tick }));
  }
  u.input = pitInput(cars.body.car, cars.her.car, phase === "steer");
  u.assist = PIT_ASSIST;
  return "steer";
};

/** A unit off the street: its PIT's flag goes with it. */
export const forgetPit = (ctx: SimContext, id: EntityId): void => {
  const pit = pitOf(ctx.state.domain.flags, id);
  if (pit) lowerFlag(ctx, pit.flag);
};
