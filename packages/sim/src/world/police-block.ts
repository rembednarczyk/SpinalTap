import { type EntityId, type HeatState, bodySpec } from "@seki/core";
import { LANE_GRAPH, TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import { onRoad } from "../content/lublin/roads";
import { inBuilding } from "../content/lublin/places";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { CHASE_LANE, CHASE_SECONDS, joinedUnits, tessenHunts } from "./police-chase";
import { lanePointsNear } from "./police-lanes";
import { REPLAN, runs, wayFrom } from "./police-pursuit";
import { SIREN_SPEED } from "./police-siren";
import type { PoliceDispatch, PoliceUnit } from "./police-unit";
import { lowerFlag, raiseFlag } from "./domain-ops";
import type { CarState } from "./vehicle/state";

/*
 * The road block of Tessen's hunt (ADR-0116 §5, stage 6g): at level 3, her at the wheel, one unit of the level (the third
 * by id, never the PIT's) drives by A* to a junction on her lane 120–250 m before her, out of her sight, and stands across
 * her lane there, its crew out behind it as behind cover; the traffic stops before it by its own rule for the cars with
 * physics (`roomBeforePlayerCars`). Pattern: GTA's road blocks, set on the player's way ahead out of the camera's view.
 * Differences: her way is foreseen as her lane, on along its route (a turn off it gives the block up), and the car is turned
 * across only out of her sight (the LOD's rule for a body coming or going, `watched`). The block is a flag of the domain,
 * `<id>@<route>@<s>`, read again each `REPLAN`: gone once she passed it, left her lane or the hunt stopped being its, so no
 * state of it outlives its reason, and a save loads into the same block.
 */

type Car = Entity & { car: CarState };
type Flat = { readonly x: number; readonly z: number };
type LaneAt = { readonly route: number; readonly s: number };

/** The level from which the hunt blocks her way, and the rank (by id among the level's units, `keptOnHunt`'s order) of the unit that does. */
export const BLOCK_LEVEL = 3;
export const BLOCK_RANK = 2;
/** The block's junction lies this far along her lane before her (m, §5). */
export const BLOCK_AHEAD = { least: 120, most: 250 } as const;
/** Its crew stands this far past the car's far side (m), the car between them and her. */
export const COVER_GAP = 1;
/** At its block its driver turns its car square across the lane, to within this (rad, some 6°), the wheel over this much per radian off it. */
export const SQUARE = 0.1;
const TURN_GAIN = 4;
/** Its stop (`arrive`, 1 s) once square: as long as a call's. */
const ARRIVE_AFTER = 1;
/** Her heading is read from her speed from this much on (m/s); slower, from her car's facing. */
const MOVING = 1;

export const BLOCK_PREFIX = "tessen-block:";
export const blockFlag = (id: EntityId, at: LaneAt): string => `${BLOCK_PREFIX}${id}@${at.route}@${at.s.toFixed(1)}`;

/** Unit `id`'s block: its flag and its place on the lane, or null. */
export const blockOf = (flags: readonly string[], id: EntityId): { flag: string; route: number; s: number } | null => {
  const head = `${BLOCK_PREFIX}${id}@`;
  const flag = flags.find((f) => f.startsWith(head));
  if (flag === undefined) return null;
  const [route, s] = flag.slice(head.length).split("@").map(Number);
  return { flag, route: route!, s: s! };
};

/**
 * Is `u` the hunt's blocking unit: Tessen hunting her at `BLOCK_LEVEL` or more, and `u` the one of rank `BLOCK_RANK` of the
 * level's units out (by id, those that joined on seeing her apart, as `keptOnHunt`)? Its role holds while it is: never the PIT's.
 */
export const blockRank = (d: PoliceDispatch, u: PoliceUnit, heat: HeatState, joined: readonly number[] = []): boolean => {
  if (!tessenHunts(heat) || heat.level < BLOCK_LEVEL || u.stage === "return" || joined.includes(u.id)) return false;
  return (
    d.units
      .filter((o) => o.stage !== "return" && !joined.includes(o.id))
      .sort((a, b) => a.id - b.id)
      .indexOf(u) === BLOCK_RANK
  );
};

/** The lane's point and heading at `at`. */
export const laneAt = (at: LaneAt): { x: number; z: number; tx: number; tz: number } => pointAt(TRAFFIC_ROUTES[at.route]!.points, at.s);

/** The junctions of `route` from `from` on, `BLOCK_AHEAD` along it: its nodes where a link turns off it or another route's comes in, nearest first. */
export const junctionsAhead = (route: number, from: number): number[] => {
  const out: number[] = [];
  for (const n of LANE_GRAPH.along(route)) {
    const s = LANE_GRAPH.node(n).s - from;
    if (s < BLOCK_AHEAD.least || s > BLOCK_AHEAD.most) continue;
    const off = LANE_GRAPH.out(n).some((e) => e.arc !== null);
    if (off || LANE_GRAPH.into(n).some((e) => LANE_GRAPH.node(e.to).route !== route)) out.push(LANE_GRAPH.node(n).s);
  }
  return out.sort((a, b) => a - b);
};

/** The block's car across the lane at `p` (heading `tx`, `tz`): its corners, its length across the lane. */
export const acrossCorners = (p: { x: number; z: number; tx: number; tz: number }): Flat[] => {
  const h = bodySpec("tessen-hover").half;
  const [ax, az] = [p.tz, -p.tx];
  return [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([i, j]) => ({
    x: p.x + ax * h.z * i! + p.tx * h.x * j!,
    z: p.z + az * h.z * i! + p.tz * h.x * j!,
  }));
};

/** Room for the car across the lane at `p`: every corner of it on the carriageway, none in a building (`pullOver`'s test). */
export const roomAcross = (p: { x: number; z: number; tx: number; tz: number }, on = onRoad, wall = inBuilding): boolean =>
  acrossCorners(p).every((c) => on(c.x, c.z) && !wall(c.x, c.z));

/** Where its crew stands: `COVER_GAP` past the car's far side, along her lane from her (the car between). */
export const coverOf = (p: { x: number; z: number; tx: number; tz: number }): Flat => {
  const by = bodySpec("tessen-hover").half.x + COVER_GAP;
  return { x: p.x + p.tx * by, z: p.z + p.tz * by };
};

/**
 * Her car at its wheel, her lanes (those running her way within `CHASE_LANE` of her, nearest first: a lane two routes
 * share is each's) and her speed. Null with none.
 */
const herLanes = (ctx: SimContext): { car: Car; lanes: LaneAt[]; speed: number } | null => {
  const id = ctx.session.driving;
  const car = id === null ? undefined : (ctx.world.with("car").entities.find((e) => e.id === id) as Car | undefined);
  if (!car) return null;
  const v = car.car.vel;
  const speed = Math.hypot(v.x, v.z);
  const heading = speed >= MOVING ? v : { x: Math.sin(car.yaw), z: Math.cos(car.yaw) };
  const lanes = lanePointsNear(car.car.pos.x, car.car.pos.z, CHASE_LANE).filter((q) => runs(q, heading));
  return lanes.length > 0 ? { car, lanes, speed } : null;
};

/**
 * Does a unit `cost` seconds of way off its block (at its routes' speeds, `LanePath.cost`) get there before her, `metres`
 * short of it at `speed`: with its siren on (`SIREN_SPEED`), sooner than she at hers (at `MOVING` at least)?
 */
export const beforeHer = (cost: number, metres: number, speed: number): boolean => cost / SIREN_SPEED < metres / Math.max(speed, MOVING);

/** The seconds of the unit's way left (at its routes' speeds). */
const costLeft = (u: PoliceUnit): number => u.path.cost * Math.max(0, 1 - u.along / Math.max(u.path.length, 1e-9));

/** May the unit block her now: the hunt's blocking unit, Tessen in contact, her at the wheel. */
const blockHunt = (ctx: SimContext, u: PoliceUnit): boolean => {
  const heat = ctx.state.domain.heat;
  if (heat.searching || ctx.session.driving === null || ctx.session.carAct) return false;
  return blockRank(ctx.session.police, u, heat, joinedUnits(ctx.state.domain.flags));
};

/**
 * The unit's way to a block: the first junction ahead of her (`junctionsAhead`) out of her sight (`seen`), with room across
 * the lane, whose way from where the unit is (A*, `wayFrom`) gets it there before her. Null with none.
 */
export const wayToBlock = (
  u: PoliceUnit,
  here: Flat,
  her: { lane: LaneAt; speed: number },
  seen: (p: Flat) => boolean,
  room = roomAcross,
): { at: LaneAt; way: PoliceUnit["path"] } | null => {
  for (const s of junctionsAhead(her.lane.route, her.lane.s)) {
    const at = { route: her.lane.route, s };
    const p = laneAt(at);
    if (seen(p) || !room(p)) continue;
    const way = wayFrom(u, here, at, u.stage === "respond" ? u.along : u.path.length);
    if (way && beforeHer(way.cost, s - her.lane.s, her.speed)) return { at, way };
  }
  return null;
};

/** Is the car across its lane (its heading within 45° of the lane's square)? */
export const isAcross = (yaw: number, p: { tx: number; tz: number }): boolean => Math.abs(Math.sin(yaw) * p.tx + Math.cos(yaw) * p.tz) < Math.SQRT1_2;

/** The stages a unit sets off to a block from: its crew in (`afterHerCar`'s). */
const SETS_OFF = new Set<PoliceUnit["stage"]>(["respond", "arrive", "dismount", "engage"]);
/** The stages it stands at its block in. */
const STANDS = new Set<PoliceUnit["stage"]>(["arrive", "dismount", "engage"]);

/**
 * One step of the road block for unit `u` at `here`, before the hunt after her car (`afterHerCar`): "set" when it set off
 * to a block now (a new way, its crew's place behind the car the call's), "hold" while its block stands (the column's way
 * is not its), null when it blocks nothing. Each `REPLAN` the block is read again: gone once she is past it, off its lane,
 * there before the unit, or the hunt no longer the unit's to block.
 */
export const stepBlock = (ctx: SimContext, u: PoliceUnit, here: Flat, seen: (p: Flat) => boolean): "set" | "hold" | null => {
  const mine = blockOf(ctx.state.domain.flags, u.id);
  const replan = ctx.tick % Math.max(1, Math.round(REPLAN / ctx.dt)) === 0;
  const her = replan && blockHunt(ctx, u) ? herLanes(ctx) : null;
  if (mine) {
    // Her lane the block's, and it there before her (past it, she is there before it: `beforeHer` reads a negative way).
    const on = her?.lanes.find((q) => q.route === mine.route);
    if (replan && !(her && on && beforeHer(costLeft(u), mine.s - on.s, her.speed))) {
      lowerFlag(ctx, mine.flag);
      return null;
    }
    return "hold";
  }
  if (!her || !SETS_OFF.has(u.stage) || u.crew.length > 0 || u.acts.length > 0) return null;
  const block = wayToBlock(u, here, { lane: her.lanes[0]!, speed: her.speed }, seen);
  if (!block) return null;
  const cover = coverOf(laneAt(block.at));
  u.call = {
    at: { x: cover.x, y: ctx.state.domain.heat.lastKnown?.y ?? 0, z: cover.z },
    kind: "secure",
    seconds: CHASE_SECONDS,
  };
  if (u.stage !== "respond") [u.stuck, u.aside, u.blocked] = [0, 0, 0];
  [u.stage, u.path, u.along, u.left] = ["respond", block.way, 0, 0];
  raiseFlag(ctx, blockFlag(u.id, block.at));
  return "set";
};

/** How much the car's heading `yaw` is off the nearest square across the lane at `p` (rad, -π/2..π/2; positive: it must turn right). */
export const offAcross = (yaw: number, p: { tx: number; tz: number }): number => {
  const d = Math.atan2(p.tx, p.tz) + Math.PI / 2 - yaw;
  return Math.atan2(Math.sin(2 * d), Math.cos(2 * d)) / 2;
};

/** The wheel of its driver turning its car square across the lane at `p` (positive turns left), or null within `SQUARE` of it. */
export const acrossSteer = (yaw: number, p: { tx: number; tz: number }): number | null => {
  const off = offAcross(yaw, p);
  return Math.abs(off) <= SQUARE ? null : Math.max(-1, Math.min(1, -TURN_GAIN * off));
};

/**
 * Its driver at its block turns its car across her lane where it stands, after the step's own controls (`stepUnit`'s
 * parked ones): the air brake on (it holds the car where it stands, `PARKED_INPUT`), the wheel over (a hover car turns at a standstill, §3 pkt 6), less of it as it comes square.
 * Its crew gets out once it is square (`arrive` held meanwhile).
 */
export const turnAcross = (ctx: SimContext, u: PoliceUnit): void => {
  const mine = blockOf(ctx.state.domain.flags, u.id);
  const body = mine && STANDS.has(u.stage) ? ctx.world.with("car").entities.find((e) => e.id === u.id) : undefined;
  const steer = mine && body ? acrossSteer(body.yaw, laneAt(mine)) : null;
  if (steer === null) return;
  u.input = { throttle: 0, brake: 0, steer, handbrake: true };
  // Its stop lasts while it turns, and its second after: its crew gets out of a car standing square.
  if (u.stage === "arrive") u.left = Math.max(u.left, ARRIVE_AFTER);
};

/** Does unit `id` stand at (or drive to) its block: its crew gets out there and it keeps its place while the block holds. */
export const blocking = (flags: readonly string[], id: EntityId): boolean => blockOf(flags, id) !== null;

/**
 * Does `u` keep its crew by its car: at its posts behind it while the block holds, or back to its doors at `remount`? The
 * heat's search sends no one of it anywhere then: after its lead the crew walked 18 m off the carriageway and the car
 * waited `CREW_WAIT` for it (G-1837).
 */
export const keepsCrew = (flags: readonly string[], u: PoliceUnit): boolean => u.stage === "remount" || blocking(flags, u.id);

/** A unit off the street: its block's flag goes with it. */
export const forgetBlock = (ctx: SimContext, id: EntityId): void => {
  const b = blockOf(ctx.state.domain.flags, id);
  if (b) lowerFlag(ctx, b.flag);
};
