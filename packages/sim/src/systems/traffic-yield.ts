import type { EntityId, Vec3 } from "@seki/core";
import { TRAFFIC_ROUTES } from "../content/traffic";
import { pointsAlong } from "../content/traffic-lane";
import type { Entity, VehicleState } from "../world/components";
import type { SimContext } from "../world/context";
import { reactionOf } from "../world/driver-profile";
import { lanePose } from "../world/traffic";
import { BODY, SIDE_MARGIN, bodiesMeet, bodySpan, cannotStop, goesFirst, turnsOut } from "./traffic-bodies";
import { CRAWL, creepBy, safeSpeed } from "./traffic-headway";
import { roomBeforeNarrow } from "./traffic-narrows";
import { roomBeforePlayerCars, roomBeforeStanding } from "./traffic-player-cars";
import { onEntry } from "./traffic-round-entries";
import { paceLettingIn, roomBeforeRound, waitsForRound } from "./traffic-rounds";
import { apart, clearOfAll, waysMeet } from "./traffic-ways";
import { type WreckRules, isWreck, roundWreck, wreckAllowed, wreckInWay, wreckSide } from "./traffic-wrecks";

/*
 * What a vehicle of the street's traffic gives way to and keeps behind (ADR-0050, ADR-0133), out of `traffic-system.ts`
 * (H5): each rule gives the most the vehicle may drive by it (m/s; Infinity: it holds it by nothing), and `lookAhead`
 * alone puts the smallest of them together (`hold`).
 */

export { BODY, SIDE_MARGIN };
export type Vehicle = Entity & { vehicle: VehicleState; velocity: Vec3 };
export type Pose = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };

/** What is in a vehicle's way ahead of it this step (`lookAhead`). */
export interface Ahead {
  /** Fastest it may drive to stop in time (m/s). */
  allowed: number;
  /** The player, or a wreck, is what holds it up, this far to its right (m). */
  player: number | null;
  /** The player, or a wreck, is beside its way, within the room it passes them by, this far to its right (m). */
  beside: number | null;
  /** Bodies other than the player's this step's drive could take it into (G-953), found in the same pass. */
  near: Entity[];
  /** Going round a wreck ahead of it or beside it: how far aside it drives (m, to its right); 0 where there is no room, and it waits. */
  round: number | null;
}

/**
 * Braking (m/s²). Rule of the game: a town car's firm braking (art. 19 ust. 2 pkt 2 PoRD: braking that puts nobody at
 * risk, no number).
 */
export const BRAKE = 6;
/** Further than a vehicle drives and steps aside in a step, round its footprint (m): who it may push out; reckoning. */
const NEAR_MOVE = 1;
/** Gap a vehicle leaves before someone in its way, and before the vehicle ahead, at rest (m): rule of the game, Gipps's s0
 * (art. 19 ust. 2 pkt 3 PoRD gives no number); driving it keeps `safeSpeed`'s gap on top (ADR-0133 point 3). */
export const STOP_GAP = 1.2;
export const FOLLOW_GAP = 2.2;
/**
 * Held up by the player this long, a vehicle goes round her (s). Rule of the game (ADR-0133 point 6: 2.5 s under art. 23
 * ust. 1 pkt 2 PoRD).
 */
export const PASS_AFTER = 2.5;
/**
 * Room a vehicle leaves the player's body going round them, and a wreck's going round it (m): 1 m, as art. 24 ust. 2 PoRD
 * asks passing a cyclist or a column of walkers (art. 23 ust. 1 pkt 2 on going round one standing gives no number; for a
 * wreck, a standing obstacle, a rule of the game by the same measure: ADR-0133 stage P2b).
 */
const PASS_ROOM = 1;

/** The traffic's numbers a wreck on its lane is read by (ADR-0130 §3, `traffic-wrecks.ts`). */
export const WRECK_RULES: WreckRules = { brake: BRAKE, follow: FOLLOW_GAP, margin: SIDE_MARGIN, room: PASS_ROOM };

/** Margin round a crossing vehicle's body the one giving way keeps (m): rule of the game (art. 25 ust. 1 PoRD, no number). */
const CROSS_MARGIN = 0.5;
/** Vehicles heading apart by more than this (its cosine) cross or merge: they take turns (art. 25 ust. 1 and 3 PoRD), not follow. */
export const MERGE_COS = 0.7;
/** How far ahead both look for a crossing (m): far enough to stop from a hurried drive (art. 25 ust. 1 PoRD, no number). */
export const CROSS_LOOK = 25;
/**
 * The gap in the street's traffic one turning out of its lane's end waits for (s): the seconds its turn takes it at `TURN_SPEED`,
 * some 8-12 m of arc and its own length behind it. Rule of the game (art. 25 ust. 1 PoRD, no number).
 */
const TURN_OUT_GAP = 4;

/**
 * Turns at a crossing: where the two vehicles' lines meet ahead of `self`, the one nearer the
 * meeting point goes first (the lower id on a tie; one turning out of its lane's end last, `turnsOut`) and the other stops short of it; a vehicle
 * already over the crossing always goes on and clears it, so two never wait for each other.
 * The most `self` may drive giving way, Infinity where it does not.
 */
const yieldAtCrossing = (self: Vehicle, o: Vehicle, pose: { x: number; z: number; tx: number; tz: number }, ox: number, oz: number): number => {
  const st = self.vehicle;
  const det = ox * pose.tz - pose.tx * oz;
  if (Math.abs(det) < 1e-3) return Infinity;
  const dx = o.position.x - pose.x;
  const dz = o.position.z - pose.z;
  // Distances along each one's heading to where the lines meet.
  const mine = (ox * dz - dx * oz) / det;
  const theirs = (pose.tx * dz - pose.tz * dx) / det;
  const clear = o.vehicle.half.l + st.half.w + CROSS_MARGIN;
  if (mine - st.half.l < CROSS_MARGIN || mine > CROSS_LOOK) return Infinity;
  if (theirs < -clear || theirs > CROSS_LOOK) return Infinity;
  const onIt = Math.abs(theirs) < clear;
  // Already on its way in over a roundabout's lanes it clears them before one that still stops short of it (`goesFirst`, G-2327).
  if (onEntry(st.route, st.s) && !onEntry(o.vehicle.route, o.vehicle.s) && !cannotStop(o, theirs - clear)) return Infinity;
  const nearer = theirs < mine - CROSS_MARGIN || (Math.abs(theirs - mine) <= CROSS_MARGIN && o.id < self.id);
  // One turning out of its lane's end gives way to the one along the street it turns into, nearer or not (G-2288),
  // unless it already stands in that one's way: then the nearer goes, and it clears the street.
  const [out, outO] = [turnsOut(self, mine), turnsOut(o, theirs)];
  const first = out === outO || (out && bodiesMeet(self, 0, o, CROSS_LOOK) !== null) ? nearer : out;
  if (!onIt && !first) return Infinity;
  const gap = mine - st.half.l - o.vehicle.half.w - CROSS_MARGIN;
  return gap <= STOP_GAP ? 0 : Math.sqrt(2 * BRAKE * (gap - STOP_GAP));
};

/** Points every `WAY_STEP` along a vehicle's own route, from `from` to `to` metres ahead of it. */
export const wayAhead = (v: Vehicle, to: number, from = 0): { x: number; z: number }[] => {
  const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
  return pointsAlong(lane.points, v.vehicle.s + from, Math.min(lane.length, v.vehicle.s + to), WAY_STEP, v.vehicle.aside);
};

/** Steps along a vehicle's own route at which `onItsWay` looks for another's body (m): reckoning. */
export const WAY_STEP = 1;
/** How far ahead of another vehicle going its way `onItsWay` reads where it drives next (m): reckoning. */
const MERGE_AHEAD = 6;
/**
 * Room left beside a body on the way ahead (m): two lanes of a narrow roundabout run 2.6 m apart, and squeeze closer at its
 * corners. Rule of the game, measured on the map (art. 23 ust. 1 pkt 2 PoRD gives no number).
 */
const WAY_MARGIN = 0.25;

/**
 * Another vehicle's body on the way ahead along `self`'s route, not along a straight line: round
 * a bend or a junction's arc (ADR-0055) one ahead stands off to the side of the heading, and two
 * lanes merging at a shallow angle never cross the straight lines ahead. Of two that each stand on
 * the other's way, the one further behind gives way (the lower id on a tie), so they never wait for
 * each other. The most `self` may drive behind it, Infinity where it is not on its way.
 */
const onItsWay = (self: Vehicle, o: Vehicle, wayOf: () => readonly { x: number; z: number }[], reach: number): number => {
  const st = self.vehicle;
  const near = reach + o.vehicle.half.l + st.half.w;
  const dx = o.position.x - self.position.x;
  const dz = o.position.z - self.position.z;
  if (Math.abs(dx) > near || Math.abs(dz) > near || dx * dx + dz * dz > near * near) return Infinity;
  const tx = Math.sin(self.yaw);
  const tz = Math.cos(self.yaw);
  const itAhead = dx * tx + dz * tz;
  if (itAhead <= 0) return Infinity;
  const ox = Math.sin(o.yaw);
  const oz = Math.cos(o.yaw);
  const meAhead = -dx * ox - dz * oz;
  if (itAhead <= 0 || meAhead > itAhead || (meAhead === itAhead && self.id < o.id)) return Infinity;
  const width = st.half.w + o.vehicle.half.w + WAY_MARGIN;
  const way = wayOf();
  // Going its way, where it is and where it drives next: two ways closing in at a shallow angle (a
  // lane shifting across into the one beside, where that one turns out, G-075) bring one beside the other.
  const next = ox * tx + oz * tz >= MERGE_COS ? wayAhead(o, MERGE_AHEAD, WAY_STEP) : null;
  // `way[k]` lies `k * WAY_STEP` ahead along the route.
  for (let k = 1; k < way.length && k * WAY_STEP <= reach + o.vehicle.half.l; k++) {
    if (apart(way[k]!, o.position, width) && (next === null || clearOfAll(way[k]!, next, width))) continue;
    const gap = k * WAY_STEP - st.half.l - o.vehicle.half.l * Math.abs(ox * tx + oz * tz) - o.vehicle.half.w * Math.abs(ox * tz - oz * tx);
    // As behind the vehicle ahead, at its speed along its own heading (art. 19 ust. 2 pkt 3 PoRD, Gipps; ADR-0133 point 3).
    return safeSpeed(gap, Math.max(0, o.vehicle.v * (ox * tx + oz * tz)), FOLLOW_GAP, BRAKE, reactionOf(st));
  }
  return Infinity;
};

/** How far ahead a vehicle looks: past its stopping distance and a margin (m). */
export const reachOf = (v: Vehicle): number => v.vehicle.half.l + 4 + (v.vehicle.v * v.vehicle.v) / (2 * BRAKE);

/**
 * How far ahead of `self` at `pose` the vehicle `o` is, when it is the one ahead `self` keeps
 * behind (car following: its leader), or null: ahead within its reach and `o`'s length, across
 * within both widths and a margin (two lanes squeeze together in a sharp bend, and the one behind
 * there gives way).
 */
export const leaderAt = (self: Vehicle, o: Vehicle, pose: Pose, reach: number): number | null => {
  const dx = o.position.x - pose.x;
  const dz = o.position.z - pose.z;
  const fwd = dx * pose.tx + dz * pose.tz;
  if (fwd <= 0 || fwd > reach + o.vehicle.half.l) return null;
  return Math.abs(dx * pose.tz - dz * pose.tx) > self.vehicle.half.w + o.vehicle.half.w + SIDE_MARGIN ? null : fwd;
};

/**
 * Is `o` queued behind `self`: `self` is its leader no further off than the gap it stops at (IDM's
 * jam distance), so the rule of the vehicle ahead holds it until `self` moves on?
 */
const queuedBehind = (o: Vehicle, self: Vehicle): boolean => {
  const fwd = leaderAt(o, self, { x: o.position.x, z: o.position.z, tx: Math.sin(o.yaw), tz: Math.cos(o.yaw) }, reachOf(o));
  return fwd !== null && fwd - o.vehicle.half.l - self.vehicle.half.l <= FOLLOW_GAP;
};

/**
 * Gives way to a vehicle whose body would meet its own (G-744): an oncoming one at a bend, where a
 * body turns at once with its lane and swings across the other, or down a narrow street; one going
 * its way in the lane beside, where one of the two turns out across the other. The one `goesFirst`
 * does not choose waits short of where they meet: the most `self` may drive to, Infinity for the one that goes on.
 */
const giveWayToBody = (self: Vehicle, o: Vehicle, reach: number, queued = false, theirs = reachOf(o), waits: () => boolean = () => false): number => {
  const met = bodiesMeet(self, reach, o, theirs);
  if (!met || goesFirst(self, met.a, o, met.b)) return Infinity;
  // One queued behind it that stops short of where their bodies meet (braking as `drive` does) waits for it to move
  // on: waiting for that one as well, both stood (G-999). One that would still drive into that place does not (G-744).
  if (queued && met.b > 0 && (o.vehicle.v * o.vehicle.v) / (3 * BRAKE) < met.b) return Infinity;
  if (waits()) return Infinity;
  const gap = met.a - WAY_STEP;
  return gap <= 0 ? 0 : Math.sqrt(2 * BRAKE * gap);
};

/**
 * Does the crossing rule hold `o` for `self`, as `lookAhead` reads it from `o`'s lane: `self` crossing
 * its line first, their ways meeting? Then `o` waits for `self`, and `self` waiting for `o`'s body as well,
 * both stood (G-1578: Mełgiewska and Aleja Andersa, seed 1, a whole lane held for a minute).
 */
const heldAtCrossing = (o: Vehicle, self: Vehicle): boolean => {
  const pose = lanePose(TRAFFIC_ROUTES[o.vehicle.route]!, o.vehicle.s, o.vehicle.aside);
  const [sx, sz] = [Math.sin(self.yaw), Math.cos(self.yaw)];
  const along = sx * pose.tx + sz * pose.tz;
  if (along >= MERGE_COS || along <= -0.7) return false;
  const gap = o.vehicle.half.w + self.vehicle.half.w + CROSS_MARGIN;
  return yieldAtCrossing(o, self, pose, sx, sz) < Infinity && waysMeet(wayAhead(o, Math.max(reachOf(o) + 8, CROSS_LOOK)), wayAhead(self, CROSS_LOOK, -self.vehicle.half.l), gap);
};

/**
 * Does `o` stand giving way to the body of `self` crossing its way, as `giveWayToBody` reads it from the crossing
 * (G-1458), the way of `self` clear of it where it stands? Not one still braking: it may not stop short of it.
 */
const standsForBody = (o: Vehicle, self: Vehicle, reach: number): boolean => {
  if (o.vehicle.v > 0 || bodiesMeet(self, reach, o, 0)) return false;
  const met = bodiesMeet(o, reachOf(o), self, CROSS_LOOK);
  return met !== null && !goesFirst(o, met.a, self, met.b);
};

/**
 * Broad phase of `lookAhead` (a bounding-square cull before the narrow phase, Ericson, "Real-Time
 * Collision Detection", ch. 7): is `o` farther from `self` along x or z than any of its rules reads
 * another vehicle? The bound adds them all up: `onItsWay` within its reach, `bodiesMeet` within both
 * reaches and bodies, the crossing within `CROSS_LOOK` of each along its line (and its clearance),
 * the vehicle ahead within the reach and both widths; `slack` is how far the pose lies from the
 * position, and a metre for rounding. Past it none of them changes anything, so none is asked.
 */
const outOfReach = (self: Vehicle, o: Vehicle, reach: number, slack: number): boolean => {
  const r = slack + 1 + 2 * CROSS_LOOK + CROSS_MARGIN + SIDE_MARGIN + reach + reachOf(o) + bodySpan(self.vehicle.half) + bodySpan(o.vehicle.half);
  return Math.abs(o.position.x - self.position.x) > r || Math.abs(o.position.z - self.position.z) > r;
};

/**
 * Puts a rule's limit together with those before it: the smaller holds, of two equal the first, with who makes it (the
 * `player`, or a wreck, this far to its right; null: a vehicle).
 */
const hold = (out: Ahead, allowed: number, player: number | null = null): void => {
  if (allowed < out.allowed) {
    out.allowed = allowed;
    out.player = player;
  }
};

/** Room a van leaves someone staying at their place, driving by at a crawl (m): as passing the player close (`lookAhead`). */
const SEAT_MARGIN = 0.1;
/** How often along its way a van reads its body against one staying at their place (m): reckoning. */
const SEAT_STEP = 0.25;

/**
 * Does a delivery van drive by `b`, a resident sitting or standing at their place (G-2283)? Read off its body along its own
 * line, not straight ahead: on a bend of the street the bench beside it lies before its nose, and it stood there for good.
 */
export const clearsSeat = (st: VehicleState, b: Entity, far: number): boolean => {
  const lane = TRAFFIC_ROUTES[st.route]!;
  if (lane.use !== "deliveries" || !b.passerby || b.passerby.lane || Math.hypot(b.velocity?.x ?? 0, b.velocity?.z ?? 0) > 0) return false;
  const room = BODY + SEAT_MARGIN;
  for (let f = 0; f <= far; f += SEAT_STEP) {
    const p = lanePose(lane, Math.min(lane.length, st.s + f), st.aside);
    const [dx, dz] = [b.position.x - p.x, b.position.z - p.z];
    if (Math.abs(dx * p.tx + dz * p.tz) < st.half.l + room && Math.abs(dx * p.tz - dz * p.tx) < st.half.w + room) return false;
  }
  return true;
};

/** What is in a vehicle's way: anyone with a body in front of it, the vehicle ahead going its way, and crossing traffic with right of way. */
export const lookAhead = (ctx: SimContext, self: Vehicle, live: ReadonlyMap<EntityId, Vehicle>, pose: { x: number; z: number; tx: number; tz: number }): Ahead => {
  const st = self.vehicle;
  const reach = reachOf(self);
  // What it keeps behind it reads past its reaction's way too: at rest `safeSpeed` asks for it (ADR-0133 point 3), its driver's.
  const t = reactionOf(st);
  const far = reach + st.v * t;
  const out: Ahead = { allowed: Infinity, player: null, beside: null, near: [], round: null };
  const passing = st.blocked > PASS_AFTER;
  for (const b of ctx.world.with("body")) {
    const dx = b.position.x - pose.x;
    const dz = b.position.z - pose.z;
    if (Math.abs(dx) > far + 3 || Math.abs(dz) > far + 3) continue;
    const fwd = dx * pose.tx + dz * pose.tz;
    const lat = dx * pose.tz - dz * pose.tx;
    if (!b.player && Math.abs(fwd) < st.half.l + b.body.radius + NEAR_MOVE && Math.abs(lat) < st.half.w + b.body.radius + NEAR_MOVE) out.near.push(b);
    // One behind its rear face it drives away from: a walker pressed against it there, going its way, held it for good (G-2325).
    if (fwd < -st.half.l || fwd > far) continue;
    // Beside its way it is read within its reach as before ADR-0133 P2a, not its reaction's way on (G-1850): there it held a
    // vehicle off the middle of its lane for that much longer, the player still far ahead of it.
    if (b.player && fwd <= reach && Math.abs(lat) < st.half.w + BODY + PASS_ROOM + SIDE_MARGIN) out.beside = lat;
    // Going round her closer than `PASS_ROOM` (down to `PASS_LEAST` by the kerb) it creeps by her (`creepBy`, G-1857).
    if (passing && b.player && Math.abs(lat) < st.half.w + BODY + PASS_ROOM - 0.01) hold(out, creepBy(fwd - st.half.l - BODY, BRAKE), out.player);
    // Passing the player, the vehicle goes by close.
    if (Math.abs(lat) > st.half.w + BODY + (passing && b.player ? 0.1 : SIDE_MARGIN)) continue;
    if (clearsSeat(st, b, far)) {
      hold(out, CRAWL);
      continue;
    }
    // Standing for its stopping way and its reaction's way (art. 19 ust. 2 pkt 3, art. 26 ust. 1 PoRD; ADR-0133 point 3).
    hold(out, safeSpeed(fwd - st.half.l - BODY, 0, STOP_GAP, BRAKE, t), b.player ? lat : null);
  }
  // Its way ahead, far enough for both the vehicles on it and the crossings, read once if needed.
  let way: { x: number; z: number }[] | null = null;
  const mine = () => (way ??= wayAhead(self, Math.max(far + 8, CROSS_LOOK)));
  const slack = Math.abs(pose.x - self.position.x) + Math.abs(pose.z - self.position.z);
  for (const o of live.values()) {
    if (o === self || outOfReach(self, o, far, slack)) continue;
    // Coming through a narrow place: one drives through the whole of it, the other waits before it (G-2375).
    const narrow = isWreck(o.vehicle) ? null : roomBeforeNarrow(self, o, reach, live);
    if (narrow !== null) {
      hold(out, Math.sqrt(2 * BRAKE * narrow));
      continue;
    }
    // A wreck in its way or beside it as it goes round, as the player standing in its lane (ADR-0130 §3).
    if (isWreck(o.vehicle) && wreckInWay(self, o, pose, far, WRECK_RULES)) {
      const lat = wreckSide(o, pose);
      hold(out, wreckAllowed(self, o, pose, WRECK_RULES), lat);
      out.beside ??= lat;
      if (passing) out.round = roundWreck(self, o, pose, live, WRECK_RULES);
      continue;
    }
    // One coming in on the roundabout it goes round waits for it (G-2327).
    if (waitsForRound(o, self)) continue;
    hold(out, paceLettingIn(self, o, live.values(), FOLLOW_GAP));
    const behind = onItsWay(self, o, mine, far);
    // Nor at a merge for one of another lane standing short of its body, giving way to it (G-1597): a trolleybus coming
    // in stood for a car's way on along the lane, the car for the bus's body across it, and the two stood for good.
    if (behind < out.allowed && !(o.vehicle.route !== st.route && standsForBody(o, self, reach))) hold(out, behind);
    const ox = Math.sin(o.yaw);
    const oz = Math.cos(o.yaw);
    const along = ox * pose.tx + oz * pose.tz;
    // Oncoming traffic keeps to its lane, unless their bodies meet; crossing traffic (merging at a
    // roundabout too, from 45 degrees on) takes turns at the crossing.
    if (along < MERGE_COS) {
      if (along <= -0.7) {
        hold(out, giveWayToBody(self, o, reach));
        continue;
      }
      // Crossing round a bend, the other's body may sweep across its lane before their lines meet (G-1458): their bodies
      // read as far ahead of the other as the crossing rule looks, not its stopping distance alone.
      // Turning out of its lane's end it looks as far back along the street as one comes in while it turns (G-2288).
      hold(out, giveWayToBody(self, o, reach, false, turnsOut(self, reach) ? Math.max(CROSS_LOOK, o.vehicle.v * TURN_OUT_GAP) : CROSS_LOOK));
      const crossing = yieldAtCrossing(self, o, pose, ox, oz);
      // Only where their ways meet: read as straight lines they can cross where the ways do not. Nor for one standing on
      // its line short of its body, giving way to it (G-1458): waiting for each other, the two stood for good.
      const held = crossing < out.allowed && waysMeet(mine(), wayAhead(o, CROSS_LOOK, -o.vehicle.half.l), st.half.w + o.vehicle.half.w + CROSS_MARGIN) && !standsForBody(o, self, reach);
      // Not held at the crossing, it gives way to a body: the two lanes of a street come round a sharp bend
      // at right angles, their ways apart, each body swinging out across the corner; read only once one
      // had turned oncoming, it was too late to stop (G-1578). Not to one the crossing holds for it.
      hold(out, held ? crossing : giveWayToBody(self, o, reach, false, reachOf(o), () => heldAtCrossing(o, self)));
      continue;
    }
    // Beside it in another lane going its way: their bodies meet where one turns out across the other.
    if (o.vehicle.route !== st.route) hold(out, giveWayToBody(self, o, reach, queuedBehind(o, self)));
    // Nor behind one of the lane beside, read ahead on its line round a bend, that stands giving way to its body (G-1640):
    // a trolleybus kept behind a delivery van on Andersa's bend, the van stood for the bus's body, and the two stood for good.
    const fwd = leaderAt(self, o, pose, far);
    if (fwd === null || (o.vehicle.route !== st.route && standsForBody(o, self, reach))) continue;
    // Behind it as far as it would take to stop should it brake (art. 19 ust. 2 pkt 3 PoRD, Gipps; ADR-0133 point 3).
    hold(out, safeSpeed(fwd - st.half.l - o.vehicle.half.l, Math.max(0, o.vehicle.v * along), FOLLOW_GAP, BRAKE, t));
  }
  hold(out, Math.sqrt(2 * BRAKE * roomBeforeRound(self, live.values(), FOLLOW_GAP)));
  // The cars with physics, the player's left standing or driven and Tessen's on a call: as the vehicle ahead.
  hold(out, roomBeforePlayerCars(ctx, self.position.y, pose, st.half, far, BRAKE, FOLLOW_GAP, SIDE_MARGIN, t, { points: mine, step: WAY_STEP }));
  hold(out, roomBeforeStanding(ctx, self, far, BRAKE));
  return out;
};
