import type { EntityId } from "@seki/core";
import { onRoad } from "../content/lublin/roads";
import type { Entity, VehicleState } from "../world/components";
import { reactionOf } from "../world/driver-profile";
import { roundWithin } from "./traffic-aside";
import { safeSpeed } from "./traffic-headway";

/*
 * The traffic behind a wreck standing on its lane (ADR-0130 §3, the user's decision 2 of 18.12: "it stands, they go
 * round it, it goes"). A wreck holds the vehicle behind it as the player standing in its lane does: it sounds the horn
 * and, past the time it waits before going round, steps aside round it where the carriageway has room and nobody comes
 * along the way it takes (passing a standing vehicle, art. 23 ust. 1 pkt 2 PoRD, on its left first: `docs/prawo-drogowe.md`);
 * else it waits. The player standing in its lane it goes round by the same check (G-1857, `roundPlayer`). Out of
 * `traffic-system.ts` for its 500 lines (ADR-0031).
 */

type Vehicle = Entity & { vehicle: VehicleState };
type Pose = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };

/** The traffic's own numbers a wreck is read by (`traffic-yield.ts`). */
export interface WreckRules {
  /** Braking it stops at, and the gap it keeps behind the vehicle ahead (m/s², m). */
  readonly brake: number;
  readonly follow: number;
  /** Margin beside another vehicle's body, and the room it leaves passing one standing (m). */
  readonly margin: number;
  readonly room: number;
}

/** The traffic's numbers going round the player (`roundPlayer`): a wreck's, her body's half width and the furthest aside (m). */
export interface PlayerRules extends WreckRules {
  readonly body: number;
  readonly most: number;
}

/** A vehicle of the traffic past its wreck's worth of damage (ADR-0130 §3). */
export const isWreck = (st: Pick<VehicleState, "damage">): boolean => st.damage >= 1;

/** Heading within this (its cosine) of the wreck's, it is behind it, not crossing its way (`MERGE_COS`): reckoning. */
const SAME_WAY = 0.7;
/**
 * The least room it leaves the player going round her where `PlayerRules.room` (1 m) does not fit on the carriageway (m,
 * G-1857): art. 24 ust. 2 PoRD asks one walker only for "a safe gap"; half a metre, creeping by her (`creepBy`), rule of the
 * game (the room before ADR-0133 P2b; waiting instead held 3 Maja's lane behind her 58 vehicle-seconds a minute, 40 before
 * the junctions).
 */
const PASS_LEAST = 0.5;
/** Once this far aside towards one side (m), it goes round on that side without asking again (art. 22 ust. 1 PoRD, rule of the game for the number). */
const COMMITTED = 0.3;
/** The furthest aside it goes round a wreck (m): into the next lane, a lane being 2.75–3.5 m wide (art. 23 ust. 1 pkt 2 PoRD, rule of the game). */
const ROUND_MAX = 3.5;
/** Steps along the way round at which the carriageway is asked for (m), and the room its outer side keeps from the kerb: reckoning, rule of the game. */
const ROAD_STEP = 1.5;
const KERB = 0.2;
/**
 * Seconds of an oncoming vehicle's drive the way round keeps clear of: stepping aside, starting off and past the wreck
 * (art. 23 ust. 1 pkt 2 PoRD: going round, no oncoming one put at risk; rule of the game for the number).
 */
const ONCOMING_SECONDS = 6;

/** `o`'s place ahead of `pose` along it and across it, to its right (m). */
const placeOf = (o: Entity, pose: Pose): { fwd: number; lat: number } => {
  const dx = o.position.x - pose.x;
  const dz = o.position.z - pose.z;
  return { fwd: dx * pose.tx + dz * pose.tz, lat: dx * pose.tz - dz * pose.tx };
};

/** Where the way round what stands `fwd` ahead of `self` (`long` its half length) ends: `self` that far ahead, its tail past it (m). */
const endOf = (self: Vehicle, at: { fwd: number; long: number }, rules: WreckRules): number => at.fwd + at.long + self.vehicle.half.l + rules.follow;

/** Is the way round to `end`, `c` to the right of `pose`, on the carriageway along its whole length (its outer side short of the kerb)? */
const onCarriageway = (self: Vehicle, pose: Pose, end: number, c: number): boolean => {
  const st = self.vehicle;
  const edge = c + Math.sign(c) * (st.half.w + KERB);
  for (let f = -st.half.l; f <= end; f += ROAD_STEP) if (!onRoad(pose.x + pose.tx * f + pose.tz * edge, pose.z + pose.tz * f - pose.tx * edge)) return false;
  return true;
};

/**
 * Is the way round to `end`, `c` to the right of `pose`, clear of every other vehicle but `skip` (the wreck)? One going
 * its way behind it as far as it takes to stop for it, one oncoming as far as it drives while `self` goes round, any
 * other where the way round runs.
 */
const othersClear = (self: Vehicle, skip: Vehicle | null, pose: Pose, end: number, c: number, live: ReadonlyMap<EntityId, Vehicle>, rules: WreckRules): boolean => {
  const st = self.vehicle;
  for (const q of live.values()) {
    if (q === self || q === skip) continue;
    const at = placeOf(q, pose);
    const h = q.vehicle.half;
    if (Math.abs(at.lat - c) >= st.half.w + h.w + rules.margin) continue;
    const along = Math.sin(q.yaw) * pose.tx + Math.cos(q.yaw) * pose.tz;
    const stop = (q.vehicle.v * q.vehicle.v) / (2 * rules.brake);
    const from = along > 0 ? -(st.half.l + h.l + rules.follow + stop) : -(st.half.l + h.l);
    const to = end + h.l + (along < 0 ? q.vehicle.v * ONCOMING_SECONDS : 0);
    if (at.fwd > from && at.fwd < to) return false;
  }
  return true;
};

/**
 * How far aside `self` drives going round the wreck in its way (`wreckInWay`): on the side it has already
 * stepped to; else on its left if the way round there is free, then on its right; else 0, and it waits in its lane.
 */
export const roundWreck = (self: Vehicle, wreck: Vehicle, pose: Pose, live: ReadonlyMap<EntityId, Vehicle>, rules: WreckRules): number => {
  const st = self.vehicle;
  const at = placeOf(wreck, pose);
  const clear = st.half.w + wreck.vehicle.half.w + rules.room;
  const [left, right] = [st.aside + at.lat - clear, st.aside + at.lat + clear];
  if (st.aside < -COMMITTED) return left;
  if (st.aside > COMMITTED) return right;
  const end = endOf(self, { fwd: at.fwd, long: wreck.vehicle.half.l }, rules);
  for (const t of [left, right]) if (Math.abs(t) <= ROUND_MAX && onCarriageway(self, pose, end, t - st.aside) && othersClear(self, wreck, pose, end, t - st.aside, live, rules)) return t;
  return 0;
};

/**
 * How far aside `self` drives going round the player `her`, standing in its lane or beside its way `by` m to its right of
 * `pose` (G-1857), no further than `rules.most`. Down Alchemia's ramp and on P-1 (`room`, `ownWayRoom`) as far as its walls
 * let it, leaving her `rules.room`. On the street on the carriageway only, its outer side short of the kerb (art. 23 ust. 1
 * pkt 2 PoRD, as round a wreck), leaving her `rules.room` (1 m, art. 24 ust. 2 PoRD by analogy) where that fits, else
 * `PASS_LEAST`: on the side of her it is on, else on her other side; once stepped to a side, on along it without asking
 * again; before that only where nobody comes along the way round, as round a wreck. Else 0, and it waits in its lane.
 * A delivery van besides only where the way round is `clear` of what stands on its street (G-2285), else no further aside.
 */
export const roundPlayer = (self: Vehicle, her: Entity, by: number, pose: Pose, live: ReadonlyMap<EntityId, Vehicle>, rules: PlayerRules, room: readonly [number, number] | null, clear: ((to: number, end: number) => boolean) | null = null): number => {
  const st = self.vehicle;
  const most = (t: number) => Math.max(-rules.most, Math.min(rules.most, t));
  const lat = st.aside + by;
  const away = by >= 0 ? -1 : 1;
  const round = (side: number, gap: number) => lat + side * (st.half.w + rules.body + gap);
  if (room) return most(roundWithin(room, most(round(away, rules.room)), round(-away, rules.room), rules.most));
  const end = endOf(self, { fwd: placeOf(her, pose).fwd, long: rules.body }, rules);
  // On a side: its 1 m where it is on the carriageway, else half a metre, else none (one the furthest aside leaves short of her too).
  const onSide = (side: number): number | null => {
    for (const gap of [rules.room, PASS_LEAST]) {
      const t = most(round(side, gap));
      if (Math.abs(t - lat) >= st.half.w + rules.body + PASS_LEAST - 1e-9 && onCarriageway(self, pose, end, t - st.aside) && (!clear || clear(t, end))) return t;
    }
    return null;
  };
  if (Math.abs(st.aside) > COMMITTED) return onSide(Math.sign(st.aside)) ?? (clear ? st.aside : most(round(Math.sign(st.aside), PASS_LEAST)));
  for (const side of [away, -away]) {
    const t = onSide(side);
    if (t !== null && othersClear(self, null, pose, end, t - st.aside, live, rules)) return t;
  }
  return 0;
};

/** `o`'s place ahead of `pose` along it (m), and across it, to its right (`wreckSide`): the two of `placeOf`, asked on the hot path. */
const aheadOf = (o: Entity, pose: Pose): number => (o.position.x - pose.x) * pose.tx + (o.position.z - pose.z) * pose.tz;
export const wreckSide = (o: Entity, pose: Pose): number => (o.position.x - pose.x) * pose.tz - (o.position.z - pose.z) * pose.tx;

/**
 * Is a wreck `o` going `self`'s way in its way or beside it while it goes round (ADR-0130 §3)? It then holds `self` as the
 * vehicle ahead does (`wreckAllowed`) and is named as the player standing in its lane would be (`wreckSide`), so `self`
 * sounds its horn and, held past the time it waits, goes round it (`roundWreck`). A wreck off its way is read as any other
 * vehicle.
 */
export const wreckInWay = (self: Vehicle, o: Vehicle, pose: Pose, reach: number, rules: WreckRules): boolean => {
  const st = self.vehicle;
  const w = o.vehicle.half;
  if (Math.sin(o.yaw) * pose.tx + Math.cos(o.yaw) * pose.tz < SAME_WAY) return false;
  const fwd = aheadOf(o, pose);
  const clear = st.half.w + w.w + rules.room;
  return !(fwd <= -(st.half.l + w.l + rules.follow) || fwd > reach + w.l || Math.abs(wreckSide(o, pose)) > clear + rules.margin);
};

/** The most `self` may drive behind the wreck `o` in its way (m/s), Infinity beside it or past it. */
export const wreckAllowed = (self: Vehicle, o: Vehicle, pose: Pose, rules: WreckRules): number => {
  const st = self.vehicle;
  const w = o.vehicle.half;
  const fwd = aheadOf(o, pose);
  if (!(fwd > 0 && Math.abs(wreckSide(o, pose)) <= st.half.w + w.w + rules.margin)) return Infinity;
  // A wreck stands: kept behind as anything standing, its stopping way and its reaction's way (ADR-0133 point 3).
  return safeSpeed(fwd - st.half.l - w.l, 0, rules.follow, rules.brake, reactionOf(st));
};

/**
 * Would a vehicle appearing as `v` at `pose` stand in a wreck or not stop short of it (spawn-point validation, as
 * `clearOfCars` for her cars): a wreck going its way within its footprint or its stopping distance ahead of it?
 */
export const wreckBefore = (live: ReadonlyMap<EntityId, Vehicle>, v: Vehicle, pose: Pose, rules: WreckRules): boolean => {
  const st = v.vehicle;
  const ahead = st.half.l + rules.follow + (st.v * st.v) / (2 * rules.brake);
  for (const o of live.values()) {
    if (!isWreck(o.vehicle)) continue;
    const w = o.vehicle.half;
    const at = placeOf(o, pose);
    if (Math.abs(at.lat) < st.half.w + w.w + rules.margin && at.fwd > -(st.half.l + w.l + rules.margin) && at.fwd < ahead + w.l) return true;
  }
  return false;
};
