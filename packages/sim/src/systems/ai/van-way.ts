import type { EntityId, Vec3 } from "@seki/core";
import { TRAFFIC_ROWS } from "../../content/traffic";
import type { LaneWalk, VanPass } from "../../world/activity-types";
import type { VehicleState } from "../../world/components";
import type { SimContext } from "../../world/context";
import { crowdLane, realSeconds } from "../../world/crowd";
import { type LaneGeom, laneGeom } from "../../world/crowd-lanes";
import { BODY, SIDE_MARGIN } from "../traffic-bodies";
import { type Walker, holdLanePlace, rejoinPoint } from "./crowd-walk";
import { type Block, type Way, blockOf, clearWay, offBlock, placeBy, shorterWay, stepRound } from "./van-round";

/*
 * A resident out of a delivery van's way on a pedestrian street (G-2283). Its place on its route runs on with the clock,
 * across the van as well: it pressed against the van's side, the van stood for it, and the two stood for good.
 */

/** A body this near a van's side or nose touches it (m): rule of the game, short of the room walkers pass a van by (`CLEAR`). */
const TOUCH = 0.1;
/** Past the room a van drives by a body at (`BODY` and `SIDE_MARGIN`, `lookAhead`), so it goes on (m). */
const SPARE = 0.05;
const ROOM = BODY + SIDE_MARGIN + SPARE;
/** How much of its step a walker takes back along the van, stepping aside: along a wall behind it, past the van's rear. */
const BACK = 0.6;
/** Run or pushed further than this from the van's side or nose, it has nothing to wait for there (m). */
const LEFT = 2;
/** So long (s) at one place, within so much of it (m), a walker on its way by a van is wedged between it and a wall (G-2307). */
const [WEDGED, HERE] = [1.5, 0.3];
/** A van the player, or a wreck, has held this long stands for good (s): it had its time to go round (`PASS_AFTER`), and people go by it (G-2306). */
const STANDS = 4;
/** How far on a walker's route is read for the van it stands at, and how finely (m): reckoning. */
const [AHEAD, STRIDE] = [4, 0.5];

type Van = { readonly id: EntityId; readonly position: Vec3; readonly yaw: number; readonly vehicle: VehicleState };

const memo = new WeakMap<object, { tick: number; list: Van[] }>();
/** The delivery vans on their streets, once per step for all walkers; not a wreck, which never drives on. */
const vansOf = (ctx: SimContext): readonly Van[] => {
  const known = memo.get(ctx.world);
  if (known && known.tick === ctx.tick) return known.list;
  const list: Van[] = [];
  for (const e of ctx.world.with("vehicle")) if (TRAFFIC_ROWS[e.vehicle.route]?.use === "deliveries" && e.vehicle.damage < 1) list.push(e);
  memo.set(ctx.world, { tick: ctx.tick, list });
  return list;
};

/** Does the van stand for good, the player or a wreck in its way? */
const standing = ({ vehicle: v }: Van): boolean => v.blocked > STANDS && v.v === 0;

/** Does a walker touch the van, and has it to get out of its way? One behind its rear the van drives away from (G-2325), unless it stands for good. */
const touches = (v: Van, self: Walker): boolean => {
  const { fwd, lat } = placeBy(v, self.position);
  const r = (self.body?.radius ?? BODY) + TOUCH;
  return (fwd >= -v.vehicle.half.l || standing(v)) && Math.abs(fwd) < v.vehicle.half.l + r && Math.abs(lat) < v.vehicle.half.w + r && Math.abs(self.position.y - v.position.y) < (self.body?.height ?? 0);
};

/** Where a walker is on its route, or goes back to (m round it): by the clock, as `walkLane` reads it. */
const placeOn = (ctx: SimContext, { rejoin, phase, dir, speed, shift }: LaneWalk): number => rejoin ?? phase + dir * speed * realSeconds(ctx.state.domain.clock) + shift;

/** The first place of a walker's route on from `from` with the block behind it: clear of it there, and for `AHEAD` on. */
const pastBlock = (g: LaneGeom, w: LaneWalk, v: Van, b: Block, from: number): number => {
  let past = 0;
  for (let s = 0; s <= past + AHEAD && s < g.length; s += STRIDE) if (offBlock(b, placeBy(v, rejoinPoint(g, w, from + s * w.dir, 0))) < ROOM) past = s + STRIDE;
  return from + past * w.dir;
};

/**
 * Round a van that stands for the player, and round her, to where the walker's route goes on past them; wedged on the way,
 * round the other way. False once the way there is clear: it walks there as one back to its route does.
 */
const walkRound = (ctx: SimContext, self: Walker, van: Van, by: VanPass): boolean => {
  const w = self.passerby.lane;
  const lane = crowdLane(w.lane);
  if (!lane) return false;
  const g = laneGeom(lane);
  const b = blockOf(van, ctx.world.with("player").first?.position, LEFT, BODY);
  const at = placeBy(van, self.position);
  by.to = pastBlock(g, w, van, b, by.to ?? by.from);
  const to = placeBy(van, rejoinPoint(g, w, by.to, 0));
  if (clearWay(b, at, to, (self.body?.radius ?? BODY) + TOUCH + SPARE)) return false;
  by.way ??= shorterWay(b, at, to);
  const [off, r] = [offBlock(b, at), self.body?.radius ?? BODY];
  const [near, far] = by.close ? [r + SPARE, r + TOUCH] : [ROOM, Infinity];
  const go = stepRound(b, at, by.turned ? (-by.way as Way) : by.way, off < near ? BACK : off > far ? -BACK : 0);
  walk(self, at, go.fwd, go.lat);
  return true;
};

/** Counts how long the walker has not got on: has it just been wedged for `WEDGED`? */
const wedged = (by: VanPass, p: Vec3, dt: number): boolean => {
  if (Math.hypot(p.x - by.x, p.z - by.z) > HERE) [by.x, by.z, by.held] = [p.x, p.z, 0];
  else by.held += dt;
  if (by.held <= WEDGED) return false;
  by.held = 0;
  return true;
};

/** Sets a walker going at its own pace, `fwd` along the van to `lat` across it. */
const walk = (self: Walker, { tx, tz }: { tx: number; tz: number }, fwd: number, lat: number): void => {
  const v = self.passerby.lane.speed / Math.hypot(fwd, lat);
  self.velocity = { x: (tz * lat + tx * fwd) * v, y: 0, z: (-tx * lat + tz * fwd) * v };
  self.yaw = Math.atan2(self.velocity.x, self.velocity.z);
};

/** Done with the van: back to its route, past the van where it was on its way round it, else from where it stands. */
const leave = (self: Walker): void => {
  const w = self.passerby.lane;
  const to = w.by?.to;
  delete w.van;
  delete w.by;
  if (to === undefined) return holdLanePlace(self);
  w.rejoin = to;
  self.passerby.waypoint = null;
};

/**
 * Makes way for a van the walker touches: aside, on the side of the van it is on, until the van has room to drive by, then
 * waiting there until the van is past; then back to its route from where it stands. By a van that stands for the player it
 * does not wait but walks on round it (`walkRound`). Wedged between the van and a wall it goes on before the van's nose,
 * and from there across it. False where no van is in question.
 */
export const makeWayForVan = (ctx: SimContext, self: Walker, dt: number): boolean => {
  const w = self.passerby.lane;
  const vans = vansOf(ctx);
  const van = w.van === undefined ? vans.find((v) => touches(v, self)) : vans.find((v) => v.id === w.van);
  if (!van) {
    if (w.van !== undefined) leave(self);
    return false;
  }
  const at = placeBy(van, self.position);
  const { l, w: half } = van.vehicle.half;
  w.van = van.id;
  const by = (w.by ??= { x: self.position.x, z: self.position.z, held: 0, side: at.lat < 0 ? -1 : 1, turned: false, close: false, from: placeOn(ctx, w) });
  const stands = standing(van);
  if (stands ? !walkRound(ctx, self, van, by) : at.fwd < -l || at.fwd > l + LEFT || Math.abs(at.lat) > half + LEFT) {
    leave(self);
    return false;
  }
  if (stands) {
    // Something by the van in its way: first close by the van past it, then round the other way.
    if (wedged(by, self.position, dt)) [by.turned, by.close] = [by.turned !== by.close, !by.close];
    return true;
  }
  // Beside the van it is on the side it is on: the other is in reach only before its nose.
  if (at.fwd <= l) by.side = at.lat < 0 ? -1 : 1;
  if (at.lat * by.side >= half + ROOM) {
    self.velocity = { x: 0, y: 0, z: 0 };
    self.yaw = Math.atan2(-at.tz * by.side, at.tx * by.side);
    return true;
  }
  if (wedged(by, self.position, dt)) {
    // The other way along the van, and wedged so too from the start again to the other side of it, in reach only before its nose.
    if (by.turned) by.side = by.side === 1 ? -1 : 1;
    by.turned = !by.turned;
  }
  walk(self, at, by.turned ? BACK : -BACK, by.side);
  return true;
};
