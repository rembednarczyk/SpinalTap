import { type EntityId, type EventBus, type DomainEvents, type GameClock, type Vec3, GAME_SECONDS_PER_REAL_SECOND } from "@seki/core";
import { TRAFFIC_RANGE, TRAFFIC_ROUTES, TRAFFIC_ROWS, TURN_SPEED, type TrafficRoute } from "../content/traffic";
import { BOX_SLACK, offBox } from "../content/lane-graph";
import { ownWayRoom } from "../content/traffic-ramp";
import { pointsAlong } from "../content/traffic-lane";
import { bodiesMeet, bodySpan, cannotStop, goesFirst } from "./traffic-bodies";
import { pointsBox } from "./traffic-body-stretches";
import { clearOfCars, roomBeforePlayerCars } from "./traffic-player-cars";
import { giveWayToSirens } from "./traffic-siren";
import { hurryCap, safeSpeed, stopWay } from "./traffic-headway";
import { CIVIL, driverOf, reactionOf } from "../world/driver-profile";
import { nextBend, trafficSignal } from "./traffic-signal";
import { type Ahead, type WreckRules, isWreck, roundPlayer, wreckBefore, wreckInWay } from "./traffic-wrecks";
import type { Entity, PatrolWatch, VehicleState } from "../world/components";
import type { SimContext, System } from "../world/context";
import { ownFloorAt, roadHeightAt } from "../world/drive-surface";
import { VEHICLE_IDS_PER_ROUTE, type VehiclePlan, halfSize, lanePose, timetable, vehicleCount, vehicleId, vehiclePlan } from "../world/traffic";
import { ON_TIME, PATROL_RADIUS, following, freshWatch, patrolBeats, patrolId, patrolPlan, planOf } from "../world/police-patrol";
import { onCall } from "../world/police-unit";
import { worldTimeScale } from "./ability-system";
import { inPlayerView } from "./crime-system";
import { enginePower } from "../world/vehicle/damage";

type Vehicle = Entity & { vehicle: VehicleState; velocity: Vec3 };
/** The traffic's own clock, the one of its timetables, this step's time on it (s), and is the world slowed. */
type TrafficTime = { readonly clock: GameClock; readonly dt: number; readonly slowed: boolean };

/** Steps between looks at which vehicles come and go (a look may cast a ray per vehicle): reckoning, no driver's rule. */
const LOOK_STEPS = 10;
/**
 * Braking and accelerating (m/s²); how hard a vehicle closes on its timetable (1/s). Rules of the game: a town car's firm
 * braking and an easy start (art. 19 ust. 2 pkt 2 PoRD: braking that puts nobody at risk, no number), the timetable the game's.
 */
const BRAKE = 6;
const ACCEL = 2.5;
const GAIN = 0.5;
/** A vehicle slows to `TURN_SPEED` this far before a turn round (m): enough to brake from a main road's speed (art. 19 ust. 1 PoRD). */
const TURN_BRAKE = 12;
/** Most a vehicle drives over its lane's speed to catch up with its timetable, and never over its lane's limit (art. 20 PoRD, `hurryCap`). */
const HURRY = 1.3;
/** Furthest the traffic's clock falls behind the day's (real s): the longest overdrive (4 s, Capacitor 1.4) at 0.3; reckoning. */
const BEHIND_MAX = 4;
/** A body's radius and the margin a vehicle keeps beside it (m): rule of the game, beside one it drives round (art. 23 ust. 1 pkt 2 PoRD, no number). */
const BODY = 0.38;
const SIDE_MARGIN = 0.35;
/** Further than a vehicle drives and steps aside in a step, round its footprint (m): who it may push out; reckoning. */
const NEAR_MOVE = 1;
/** Gap a vehicle leaves before someone in its way, and before the vehicle ahead, at rest (m): rule of the game, Gipps's s0
 * (art. 19 ust. 2 pkt 3 PoRD gives no number); driving it keeps `safeSpeed`'s gap on top (ADR-0133 point 3). */
const STOP_GAP = 1.2;
const FOLLOW_GAP = 2.2;
/** A shot this close frightens a vehicle (m): it stops dead or speeds off for a few seconds (ADR-0133 point 6, panic: rule of the game). */
const PANIC_RADIUS = 45;
const PANIC_SECONDS = { stop: 5, flee: 6 } as const;
const FLEE = 1.7;
/**
 * The player keeping a vehicle stopped: the horn after this long and again every so often, then a way round (s). Rules of
 * the game (ADR-0133 point 6: the horn against art. 29 ust. 2 pkt 2 PoRD, going round her after 2.5 s under art. 23 ust. 1 pkt 2).
 */
const HORN_AFTER = 1;
const HORN_EVERY = 3.5;
const PASS_AFTER = 2.5;
/**
 * Room a vehicle leaves the player's body going round them, and a wreck's going round it (m): 1 m, as art. 24 ust. 2 PoRD
 * asks passing a cyclist or a column of walkers (art. 23 ust. 1 pkt 2 on going round one standing gives no number; for a
 * wreck, a standing obstacle, a rule of the game by the same measure: ADR-0133 stage P2b).
 */
const PASS_ROOM = 1;
/**
 * The least room it leaves the player going round her where `PASS_ROOM` does not fit on the carriageway (m, G-1857): art. 24
 * ust. 2 PoRD asks one walker only for "a safe gap"; half a metre creeping by from a stop, rule of the game (the room before
 * ADR-0133 P2b; waiting instead held 3 Maja's lane behind her 58 vehicle-seconds a minute, 40 before the junctions).
 */
const PASS_LEAST = 0.5;
/** Furthest a vehicle steps aside to pass the player, and how fast (m, m/s): rule of the game, about a lane's width. */
const MAX_ASIDE = 2.8;
const ASIDE_RATE = 1.2;
const BACK_RATE = 0.6;
/** A vehicle this far off its timetable jumps back onto it, out of sight (m): reckoning of the timetable, no driver's rule. */
const RESYNC = 40;
/** Within this share of the radius nobody comes or goes in plain view of the player: reckoning. */
const SEEN_SHARE = 0.6;
/** Across another lane's vehicle, a vehicle appears this far past its side at the least (m): on a parallel lane, not on its line; reckoning. */
const SPAWN_BESIDE = 1.1;
/** How far along both ways a vehicle appearing beside another looks for them closing in (m): reckoning. */
const APPEAR_AHEAD = 12;

/**
 * Is a lane further than `radius` from (x, z) by its bounding box (the quick reject before looking at a lane's vehicles)?
 * First the table's box (`TRAFFIC_ROWS`, held whole, out to the centimetre round the points: it holds them), which reads
 * no tile, so a lane far off, a ghost over part of the map tiles, is passed over unread (ADR-0115 B3c6b2); then, of a lane
 * that box lets through, its points' own box, made on first use. The table's box holds the points' (but for the last
 * bits of a double, `BOX_SLACK`), so it never passes over a lane the points' box keeps: the answer is the points' box's,
 * on any map, and the points are read only of lanes this near, which the traffic's ring holds whole (`pointsBox`).
 */
const beyond = (route: number, x: number, z: number, radius: number): boolean =>
  offBox(TRAFFIC_ROWS[route]!.box, x, z) > radius + BOX_SLACK || offBox(pointsBox(route), x, z) > radius;

/** Integer hash of an id and a tick, for a reaction the shot does not draw from the shared randomness. */
const coin = (id: EntityId, tick: number): boolean => ((Math.imul(id, 2654435761) ^ Math.imul(tick + 1, 40503)) >>> 7) % 2 === 0;

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * `flat(a, b) >= d`, read from one axis first: `Math.hypot` is never under the larger of its two
 * legs, so a leg as long as `d` decides it without the root (the same answer, a cheaper question).
 */
const apart = (a: { x: number; z: number }, b: { x: number; z: number }, d: number): boolean =>
  Math.abs(a.x - b.x) >= d || Math.abs(a.z - b.z) >= d || flat(a, b) >= d;

/**
 * Height a vehicle drives at over (x, z): the ground and the lift of the carriageway the renderer
 * draws there (`SURFACE_LIFT`, G-130), on a bridge that of its deck's paving; down Alchemia's ramp the ramp's.
 */
const roadY = (ctx: SimContext, lane: TrafficRoute, x: number, z: number): number =>
  // On a set piece's own carriageway (Alchemia's ramp and P-1), its floor.
  (lane.ownWay ? ownFloorAt(x, z) : null) ?? roadHeightAt(ctx.streamer.ground, x, z);

/** A vehicle of `plan` on its lane at arc length `s`, at the clock's time: unkeyed, unsaved, bodiless (it drives itself); a patrol with its watch. */
const vehicleEntity = (ctx: SimContext, plan: VehiclePlan, id: EntityId, s: number, patrol?: PatrolWatch): Vehicle => {
  const { route, index } = plan;
  const lane = TRAFFIC_ROUTES[route]!;
  const pose = lanePose(lane, s);
  const at = { x: pose.x, y: roadY(ctx, lane, pose.x, pose.z), z: pose.z };
  // Who drives it (ADR-0133 point 5): its own draw, the lane's and its own as they were.
  const driver = driverOf(ctx.seed, TRAFFIC_ROWS[route]!.id, lane.use, index, patrol !== undefined);
  return {
    id,
    position: at,
    prevPosition: at,
    yaw: pose.yaw,
    prevYaw: pose.yaw,
    pitch: 0,
    view: { kind: "vehicle", model: plan.model, tint: plan.tint },
    velocity: { x: pose.tx * plan.speed, y: 0, z: pose.tz * plan.speed },
    vehicle: { route, index, guest: false, half: halfSize(plan.model), s, v: plan.speed, aside: 0, blocked: 0, horn: 0, panic: null, patrol: patrol ?? null, damage: 0, signal: 0, bend: null, driver },
  };
};

/** The traffic's numbers a wreck on its lane is read by (ADR-0130 §3, `traffic-wrecks.ts`). */
const WRECK_RULES: WreckRules = { brake: BRAKE, follow: FOLLOW_GAP, margin: SIDE_MARGIN, room: PASS_ROOM, passAfter: PASS_AFTER };
/** And going round the player on the street, no further aside than `MAX_ASIDE` (G-1857, `roundPlayer`). */
const PLAYER_RULES = { ...WRECK_RULES, body: BODY, most: MAX_ASIDE, least: PASS_LEAST };

/** Margin round a crossing vehicle's body the one giving way keeps (m): rule of the game (art. 25 ust. 1 PoRD, no number). */
const CROSS_MARGIN = 0.5;
/** Vehicles heading apart by more than this (its cosine) cross or merge: they take turns (art. 25 ust. 1 and 3 PoRD), not follow. */
const MERGE_COS = 0.7;
/** How far ahead both look for a crossing (m): far enough to stop from a hurried drive (art. 25 ust. 1 PoRD, no number). */
const CROSS_LOOK = 25;
/** Along its own lane, the stretch within which another of the lane is read by arc length, not as another lane's (m); reckoning. */
const SAME_STRETCH = 2 * CROSS_LOOK;

/**
 * Turns at a crossing: where the two vehicles' lines meet ahead of `self`, the one nearer the
 * meeting point goes first (the lower id on a tie) and the other stops short of it; a vehicle
 * already over the crossing always goes on and clears it, so two never wait for each other.
 * Lowers `out.allowed` when `self` has to give way.
 */
const yieldAtCrossing = (self: Vehicle, o: Vehicle, pose: { x: number; z: number; tx: number; tz: number }, ox: number, oz: number, out: Ahead): void => {
  const st = self.vehicle;
  const det = ox * pose.tz - pose.tx * oz;
  if (Math.abs(det) < 1e-3) return;
  const dx = o.position.x - pose.x;
  const dz = o.position.z - pose.z;
  // Distances along each one's heading to where the lines meet.
  const mine = (ox * dz - dx * oz) / det;
  const theirs = (pose.tx * dz - pose.tz * dx) / det;
  const clear = o.vehicle.half.l + st.half.w + CROSS_MARGIN;
  if (mine - st.half.l < CROSS_MARGIN || mine > CROSS_LOOK) return;
  if (theirs < -clear || theirs > CROSS_LOOK) return;
  const onIt = Math.abs(theirs) < clear;
  const first = theirs < mine - CROSS_MARGIN || (Math.abs(theirs - mine) <= CROSS_MARGIN && o.id < self.id);
  if (!onIt && !first) return;
  const gap = mine - st.half.l - o.vehicle.half.w - CROSS_MARGIN;
  const allowed = gap <= STOP_GAP ? 0 : Math.sqrt(2 * BRAKE * (gap - STOP_GAP));
  if (allowed < out.allowed) {
    out.allowed = allowed;
    out.player = null;
  }
};

/** Points every `WAY_STEP` along a vehicle's own route, from `from` to `to` metres ahead of it. */
const wayAhead = (v: Vehicle, to: number, from = 0): { x: number; z: number }[] => {
  const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
  return pointsAlong(lane.points, v.vehicle.s + from, Math.min(lane.length, v.vehicle.s + to), WAY_STEP, v.vehicle.aside);
};

/**
 * Do two vehicles' ways ahead come within `gap` of each other? The crossing rule reads both ways
 * as straight lines; on a junction's arc (ADR-0055) a stopped vehicle on the lane beside the one
 * being turned into lies across that line, but not across the way.
 */
const waysMeet = (a: readonly { x: number; z: number }[], b: readonly { x: number; z: number }[], gap: number): boolean => a.some((p) => b.some((q) => !apart(p, q, gap)));

/** Steps along a vehicle's own route at which `onItsWay` looks for another's body (m): reckoning. */
const WAY_STEP = 1;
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
 * each other.
 */
const onItsWay = (self: Vehicle, o: Vehicle, wayOf: () => readonly { x: number; z: number }[], reach: number, out: Ahead): void => {
  const st = self.vehicle;
  const near = reach + o.vehicle.half.l + st.half.w;
  const dx = o.position.x - self.position.x;
  const dz = o.position.z - self.position.z;
  if (Math.abs(dx) > near || Math.abs(dz) > near || dx * dx + dz * dz > near * near) return;
  const tx = Math.sin(self.yaw);
  const tz = Math.cos(self.yaw);
  const itAhead = dx * tx + dz * tz;
  if (itAhead <= 0) return;
  const ox = Math.sin(o.yaw);
  const oz = Math.cos(o.yaw);
  const meAhead = -dx * ox - dz * oz;
  if (itAhead <= 0 || meAhead > itAhead || (meAhead === itAhead && self.id < o.id)) return;
  const width = st.half.w + o.vehicle.half.w + WAY_MARGIN;
  const way = wayOf();
  // Going its way, where it is and where it drives next: two ways closing in at a shallow angle (a
  // lane shifting across into the one beside, where that one turns out, G-075) bring one beside the other.
  const at = ox * tx + oz * tz >= MERGE_COS ? [o.position, ...wayAhead(o, MERGE_AHEAD, WAY_STEP)] : [o.position];
  // `way[k]` lies `k * WAY_STEP` ahead along the route.
  for (let k = 1; k < way.length && k * WAY_STEP <= reach + o.vehicle.half.l; k++) {
    if (at.every((p) => apart(way[k]!, p, width))) continue;
    const gap = k * WAY_STEP - st.half.l - o.vehicle.half.l * Math.abs(ox * tx + oz * tz) - o.vehicle.half.w * Math.abs(ox * tz - oz * tx);
    // As behind the vehicle ahead, at its speed along its own heading (art. 19 ust. 2 pkt 3 PoRD, Gipps; ADR-0133 point 3).
    const allowed = safeSpeed(gap, Math.max(0, o.vehicle.v * (ox * tx + oz * tz)), FOLLOW_GAP, BRAKE, reactionOf(st));
    if (allowed < out.allowed) {
      out.allowed = allowed;
      out.player = null;
    }
    return;
  }
};

/** How far ahead a vehicle looks: past its stopping distance and a margin (m). */
const reachOf = (v: Vehicle): number => v.vehicle.half.l + 4 + (v.vehicle.v * v.vehicle.v) / (2 * BRAKE);

type Pose = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };

/**
 * How far ahead of `self` at `pose` the vehicle `o` is, when it is the one ahead `self` keeps
 * behind (car following: its leader), or null: ahead within its reach and `o`'s length, across
 * within both widths and a margin (two lanes squeeze together in a sharp bend, and the one behind
 * there gives way).
 */
const leaderAt = (self: Vehicle, o: Vehicle, pose: Pose, reach: number): number | null => {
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
 * does not choose waits short of where they meet.
 */
const giveWayToBody = (self: Vehicle, o: Vehicle, reach: number, out: Ahead, queued = false, theirs = reachOf(o), waits: () => boolean = () => false): void => {
  const met = bodiesMeet(self, reach, o, theirs);
  if (!met || goesFirst(self, met.a, o, met.b)) return;
  // One queued behind it that stops short of where their bodies meet (braking as `drive` does) waits for it to move
  // on: waiting for that one as well, both stood (G-999). One that would still drive into that place does not (G-744).
  if (queued && met.b > 0 && (o.vehicle.v * o.vehicle.v) / (3 * BRAKE) < met.b) return;
  if (waits()) return;
  const gap = met.a - WAY_STEP;
  const allowed = gap <= 0 ? 0 : Math.sqrt(2 * BRAKE * gap);
  if (allowed < out.allowed) {
    out.allowed = allowed;
    out.player = null;
  }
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
  const held: Ahead = { allowed: Infinity, player: null, beside: null, near: [], round: null };
  yieldAtCrossing(o, self, pose, sx, sz, held);
  const gap = o.vehicle.half.w + self.vehicle.half.w + CROSS_MARGIN;
  return held.allowed < Infinity && waysMeet(wayAhead(o, Math.max(reachOf(o) + 8, CROSS_LOOK)), wayAhead(self, CROSS_LOOK, -self.vehicle.half.l), gap);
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
    if (fwd < -st.half.l - BODY || fwd > far) continue;
    // Beside its way it is read within its reach as before ADR-0133 P2a, not its reaction's way on (G-1850): there it held a
    // vehicle off the middle of its lane for that much longer, the player still far ahead of it.
    if (b.player && fwd <= reach && Math.abs(lat) < st.half.w + BODY + PASS_ROOM + SIDE_MARGIN) out.beside = lat;
    // Passing the player, the vehicle goes by close.
    if (Math.abs(lat) > st.half.w + BODY + (passing && b.player ? 0.1 : SIDE_MARGIN)) continue;
    // Standing for its stopping way and its reaction's way (art. 19 ust. 2 pkt 3, art. 26 ust. 1 PoRD; ADR-0133 point 3).
    const allowed = safeSpeed(fwd - st.half.l - BODY, 0, STOP_GAP, BRAKE, t);
    if (allowed < out.allowed) {
      out.allowed = allowed;
      out.player = b.player ? lat : null;
    }
  }
  // Its way ahead, far enough for both the vehicles on it and the crossings.
  // Its way ahead, far enough for both the vehicles on it and the crossings, read once if needed.
  let way: { x: number; z: number }[] | null = null;
  const mine = () => (way ??= wayAhead(self, Math.max(far + 8, CROSS_LOOK)));
  const slack = Math.abs(pose.x - self.position.x) + Math.abs(pose.z - self.position.z);
  for (const o of live.values()) {
    if (o === self || outOfReach(self, o, far, slack)) continue;
    // A wreck in its way or beside it as it goes round, as the player standing in its lane (ADR-0130 §3).
    if (isWreck(o.vehicle) && wreckInWay(self, o, pose, far, live, WRECK_RULES, out)) continue;
    const [held, by] = [out.allowed, out.player];
    onItsWay(self, o, mine, far, out);
    // Nor at a merge for one of another lane standing short of its body, giving way to it (G-1597): a trolleybus coming
    // in stood for a car's way on along the lane, the car for the bus's body across it, and the two stood for good.
    if (out.allowed < held && o.vehicle.route !== st.route && standsForBody(o, self, reach)) [out.allowed, out.player] = [held, by];
    const ox = Math.sin(o.yaw);
    const oz = Math.cos(o.yaw);
    const along = ox * pose.tx + oz * pose.tz;
    // Oncoming traffic keeps to its lane, unless their bodies meet; crossing traffic (merging at a
    // roundabout too, from 45 degrees on) takes turns at the crossing.
    if (along < MERGE_COS) {
      if (along <= -0.7) {
        giveWayToBody(self, o, reach, out);
        continue;
      }
      // Crossing round a bend, the other's body may sweep across its lane before their lines meet (G-1458): their bodies
      // read as far ahead of the other as the crossing rule looks, not its stopping distance alone.
      giveWayToBody(self, o, reach, out, false, CROSS_LOOK);
      const allowed = out.allowed;
      const player = out.player;
      yieldAtCrossing(self, o, pose, ox, oz, out);
      // Only where their ways meet: read as straight lines they can cross where the ways do not. Nor for one standing on
      // its line short of its body, giving way to it (G-1458): waiting for each other, the two stood for good.
      if (out.allowed < allowed && (!waysMeet(mine(), wayAhead(o, CROSS_LOOK, -o.vehicle.half.l), st.half.w + o.vehicle.half.w + CROSS_MARGIN) || standsForBody(o, self, reach))) {
        out.allowed = allowed;
        out.player = player;
      }
      // Not held at the crossing, it gives way to a body: the two lanes of a street come round a sharp bend
      // at right angles, their ways apart, each body swinging out across the corner; read only once one
      // had turned oncoming, it was too late to stop (G-1578). Not to one the crossing holds for it.
      if (out.allowed === allowed) giveWayToBody(self, o, reach, out, false, reachOf(o), () => heldAtCrossing(o, self));
      continue;
    }
    // Beside it in another lane going its way: their bodies meet where one turns out across the other.
    if (o.vehicle.route !== st.route) giveWayToBody(self, o, reach, out, queuedBehind(o, self));
    // Nor behind one of the lane beside, read ahead on its line round a bend, that stands giving way to its body (G-1640):
    // a trolleybus kept behind a delivery van on Andersa's bend, the van stood for the bus's body, and the two stood for good.
    const fwd = leaderAt(self, o, pose, far);
    if (fwd === null || (o.vehicle.route !== st.route && standsForBody(o, self, reach))) continue;
    // Behind it as far as it would take to stop should it brake (art. 19 ust. 2 pkt 3 PoRD, Gipps; ADR-0133 point 3).
    const allowed = safeSpeed(fwd - st.half.l - o.vehicle.half.l, Math.max(0, o.vehicle.v * along), FOLLOW_GAP, BRAKE, t);
    if (allowed < out.allowed) {
      out.allowed = allowed;
      out.player = null;
    }
  }
  // The player's cars with physics, left standing or driven: as the vehicle ahead.
  const room = roomBeforePlayerCars(ctx, self.position.y, pose, st.half, far, BRAKE, FOLLOW_GAP, SIDE_MARGIN, t);
  if (room < out.allowed) {
    out.allowed = room;
    out.player = null;
  }
  return out;
};

/**
 * Pushes a body out of a vehicle's footprint (no knock-down yet: the vehicle has stopped before it,
 * ADR-0050): the player's, and a passer-by's who stepped out within its stopping distance (G-953).
 * Not one a floor above or below (the car park over P-1): as the movement's push between bodies.
 */
const pushOut = (who: Entity, v: Vehicle, driving = false): void => {
  // At the wheel (ADR-0097) her body is in her car: the car's own collision keeps them apart.
  if (who.player && driving) return;
  if (!who.player && Math.abs(who.position.y - v.position.y) >= (who.body?.height ?? 0)) return;
  const st = v.vehicle;
  const tx = Math.sin(v.yaw);
  const tz = Math.cos(v.yaw);
  const dx = who.position.x - v.position.x;
  const dz = who.position.z - v.position.z;
  const fwd = dx * tx + dz * tz;
  const lat = dx * tz - dz * tx;
  const r = who.body?.radius ?? BODY;
  const inFwd = st.half.l + r - Math.abs(fwd);
  const inLat = st.half.w + r - Math.abs(lat);
  if (inFwd <= 0 || inLat <= 0) return;
  const p = who.position;
  who.position =
    inLat < inFwd
      ? { x: p.x + tz * Math.sign(lat || 1) * inLat, y: p.y, z: p.z - tx * Math.sign(lat || 1) * inLat }
      : { x: p.x + tx * Math.sign(fwd || 1) * inFwd, y: p.y, z: p.z + tz * Math.sign(fwd || 1) * inFwd };
};

/**
 * The street's traffic (ADR-0050): keeps the vehicles of the lanes round the player at the
 * number the hour and the density ask for (Tessen's patrols at every density, G-1147), drives
 * each along its lane towards where its
 * timetable says it should be, stops it before anyone in its way and behind the vehicle ahead,
 * sounds the horn at the player and goes round them, and frightens it with a shot. Vehicles
 * come and go out of the player's sight; they are never saved and use no shared randomness.
 */
export const createTrafficSystem = (): System => {
  const live = new Map<EntityId, Vehicle>();
  const shots: Vec3[] = [];
  let bus: EventBus<DomainEvents> | null = null;
  let wait = 0;
  let last: Vec3 | null = null;
  let behind = 0;
  return {
    name: "traffic",
    run(ctx) {
      const range = TRAFFIC_RANGE[ctx.traffic];
      if (ctx.bus !== bus) {
        bus = ctx.bus;
        bus.on("Disturbance", (d) => {
          if (d.kind === "gunshot") shots.push(d.at);
        });
      }
      for (const [id, e] of live) if (!ctx.world.has(e)) live.delete(id);
      const step = trafficStep(behind, ctx.dt, worldTimeScale(ctx));
      behind = step.behind;
      const time: TrafficTime = { clock: { seconds: ctx.state.domain.clock.seconds - behind * GAME_SECONDS_PER_REAL_SECOND }, dt: step.dt, slowed: step.slowed };
      const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
      const focus = player?.position ?? null;
      // A new game, a load, a metro ride or a teleport: the street fills at once.
      const fresh = focus !== null && (last === null || flat(focus, last) > 40);
      last = focus;
      wait -= 1;
      if (wait <= 0 || fresh) {
        wait = LOOK_STEPS;
        comeAndGo(ctx, live, player, range.radius, fresh, time.clock);
      }
      const near = shots.splice(0);
      for (const v of [...live.values()].sort((a, b) => a.id - b.id)) drive(ctx, live, v, player, near, time);
    },
  };
};

/**
 * One step on the traffic's clock (G-1015): how far it is behind the day's after the step and the
 * step's time on it (s). Slowed with the world (the overdrive, the scanner, ADR-0010), it falls
 * behind by the time it lost, so a car keeps to its timetable without a jump, but never further than
 * `BEHIND_MAX`: past that a car falls behind its timetable as in a hold-up (and while slowed does not
 * hurry after it, G-1018), back on it out of sight or by its hurry once the world is unslowed.
 * Unslowed, it runs at a car's hurry till it is the day's again, and the street is as if unslowed.
 * Never saved, as the vehicles: a load in the window or the catching up puts them on the day's.
 */
const trafficStep = (behind: number, dt: number, scale: number): { behind: number; dt: number; slowed: boolean } => {
  if (scale < 1) return { behind: Math.min(BEHIND_MAX, behind + dt * (1 - scale)), dt: dt * scale, slowed: true };
  const gain = Math.min(behind, dt * (HURRY - 1));
  return { behind: behind - gain, dt: dt + gain, slowed: false };
};

/** How far from the player a vehicle drives (m): a patrol at every density of the traffic (G-1147), a lane's as far as the density's. */
const radiusOf = (ctx: SimContext, st: Pick<VehicleState, "patrol">): number => (st.patrol ? PATROL_RADIUS : TRAFFIC_RANGE[ctx.traffic].radius);

/** Would the player see a vehicle come or go at `p`? */
const watched = (ctx: SimContext, player: Entity | null, p: Vec3, radius: number): boolean =>
  player !== null && flat(p, player.position) < radius * SEEN_SHARE && inPlayerView(ctx, player, p);

const remove = (ctx: SimContext, live: Map<EntityId, Vehicle>, v: Vehicle): void => {
  ctx.world.remove(v);
  live.delete(v.id);
  // Gone without a fall: the renderer takes it out as it does an unloaded chunk's.
  ctx.streamer.streamedOut.add(v.id);
};

/**
 * Vehicles that should drive near the player come, the others go (out of sight): as many as the
 * day's hour asks for, each where its timetable puts it on the traffic's `clock`.
 */
const comeAndGo = (ctx: SimContext, live: Map<EntityId, Vehicle>, player: Entity | null, radius: number, fresh: boolean, clock: GameClock): void => {
  const focus = player?.position;
  const day = ctx.state.domain.clock;
  for (const v of [...live.values()]) {
    const far = !focus || flat(v.position, focus) > radiusOf(ctx, v.vehicle) * 1.1;
    // A patrol keeps its beat at every hour (ADR-0116 stage 4); a lane's vehicle past the hour's count goes.
    const spare = !v.vehicle.patrol && v.vehicle.index >= vehicleCount(ctx.seed, v.vehicle.route, ctx.traffic, day);
    // A wreck goes as one past the hour's count, out of her sight (ADR-0130 §3); its place on the timetable comes back whole.
    if (far || ((spare || isWreck(v.vehicle)) && !watched(ctx, player, v.position, radius))) remove(ctx, live, v);
  }
  if (!player) return;
  const come = (plan: VehiclePlan, id: EntityId, patrol?: PatrolWatch): void => {
    if (!live.has(id)) admit(ctx, live, player, patrol ? PATROL_RADIUS : radius, fresh, plan, id, timetable(plan, clock).s, patrol);
  };
  const { x, z } = player.position;
  TRAFFIC_ROWS.forEach((_, route) => {
    if (radius <= 0 || beyond(route, x, z, radius)) return;
    const count = Math.min(VEHICLE_IDS_PER_ROUTE, vehicleCount(ctx.seed, route, ctx.traffic, day));
    for (let i = 0; i < count; i++) come(vehiclePlan(ctx.seed, route, i), vehicleId(route, i));
  });
  // A patrol out on a call (ADR-0116 stage 5a) is off its beat till it is back. One whose beat's box (the table's) lies
  // further than `PATROL_RADIUS` would not come (`admit`: its place on its lane is in the box), so it is passed over
  // before its timetable and its lane are read (ADR-0115 B3c6b2): over part of the tiles its lane may be a ghost.
  for (const { unit, route } of patrolBeats()) {
    if (onCall(ctx.session.police, unit) || offBox(TRAFFIC_ROWS[route]!.box, x, z) > PATROL_RADIUS + BOX_SLACK) continue;
    come(patrolPlan(ctx.seed, unit), patrolId(unit), freshWatch(unit));
  }
};

/**
 * Brings a vehicle of `plan` in at arc length `s` of its lane (spawn-point validation): within the
 * radius, out of the player's sight, where its lane has room, no vehicle going its way stands within its stopping way
 * (`freeFor`) and no body nor car with physics stands in its way.
 */
const admit = (ctx: SimContext, live: Map<EntityId, Vehicle>, player: Entity, radius: number, fresh: boolean, plan: VehiclePlan, id: EntityId, s: number, patrol?: PatrolWatch): void => {
  const focus = player.position;
  const lane = TRAFFIC_ROUTES[plan.route]!;
  const pose = lanePose(lane, s);
  if (flat(pose, focus) > radius) return;
  if (!fresh && watched(ctx, player, { x: pose.x, y: focus.y, z: pose.z }, radius)) return;
  if (crowded(live, plan.route, s, lane)) return;
  const v = vehicleEntity(ctx, plan, id, s, patrol);
  const t = reactionOf(v.vehicle);
  if (tooLateFor(live, v) || !freeFor(live, v, pose, v.vehicle.v, false) || wreckBefore(live, v, pose, WRECK_RULES) || !clearOfBodies(ctx, pose, v.vehicle.half, v.vehicle.v, t)) return;
  if (!clearOfCars(ctx, v.position.y, pose, v.vehicle.half, v.vehicle.v, BRAKE, STOP_GAP, SIDE_MARGIN, t)) return;
  live.set(v.id, ctx.world.add(v) as Vehicle);
  ctx.streamer.streamedOut.delete(v.id);
};

/**
 * Is `o` on the same stretch of the lane as arc length `s` (within `SAME_STRETCH` along it either way)?
 * One of the same lane farther along its way is another stretch: where the lane comes back across
 * itself (G-1059: route 77 by the market crosses its own way), it is read as another lane's vehicle.
 */
const sameStretch = (o: Vehicle, route: number, s: number, length: number): boolean => {
  if (o.vehicle.route !== route) return false;
  const gap = Math.abs(o.vehicle.s - s);
  return Math.min(gap, length - gap) < SAME_STRETCH;
};

/**
 * Is there a vehicle too close to arc length `s` of the lane for another to appear there: one
 * of the lane itself, one crossing its way within `CROSS_LOOK` (it could not stop in time
 * for a vehicle that turned up at the crossing), or one beside it that reaches into its way
 * (G-075: 3 Maja's left lane shifts across into the lane its right one turns out of)?
 */
const crowded = (live: ReadonlyMap<EntityId, Vehicle>, route: number, s: number, lane: TrafficRoute): boolean => {
  const at = lanePose(lane, s);
  let ahead: { x: number; z: number }[] | null = null;
  for (const o of live.values()) {
    if (o.vehicle.route === route) {
      const gap = Math.abs(o.vehicle.s - s);
      if (gap < o.vehicle.half.l + 9 || gap > lane.length - 9) return true;
    }
    if (!sameStretch(o, route, s, lane.length)) {
      const across = Math.abs(Math.sin(o.yaw) * at.tx + Math.cos(o.yaw) * at.tz) < 0.7;
      if (across && flat(o.position, at) < CROSS_LOOK) return true;
      // One of another lane on the same line its way (a trolleybus on a car lane, lanes meeting at a
      // junction, ADR-0055) keeps it as far as one of its own lane would; one beside it does not.
      const [ox, oz] = [Math.sin(o.yaw), Math.cos(o.yaw)];
      const [dx, dz] = [at.x - o.position.x, at.z - o.position.z];
      if (Math.abs(dx * ox + dz * oz) < o.vehicle.half.l + 9 && Math.abs(dx * oz - dz * ox) < o.vehicle.half.w + SPAWN_BESIDE) return true;
      // Turned across its way (in a turn beside it), the other's body reaches out wider than its width.
      const along = Math.abs(ox * at.tx + oz * at.tz);
      const reach = o.vehicle.half.w * along + o.vehicle.half.l * Math.sqrt(Math.max(0, 1 - along * along));
      if (Math.abs(dx * at.tx + dz * at.tz) < o.vehicle.half.l + 9 && Math.abs(dx * at.tz - dz * at.tx) < reach + SPAWN_BESIDE) return true;
      // Nor one beside it whose way closes in on its own just ahead: they would meet before either could give way.
      if (flat(o.position, at) < APPEAR_AHEAD + o.vehicle.half.l + 9) {
        ahead ??= pointsAlong(lane.points, s, Math.min(lane.length, s + APPEAR_AHEAD), WAY_STEP);
        const theirs = wayAhead(o, APPEAR_AHEAD);
        if (ahead.some((p) => theirs.some((q) => !apart(p, q, o.vehicle.half.w + SPAWN_BESIDE)))) return true;
      }
    }
  }
  return false;
};

/**
 * Would a vehicle appearing as `v` meet the body of another before either could stop, where `crowded` reads lanes and
 * not bodies? Any way the other goes: an oncoming one in a sharp bend, beside one turning (G-744); one going its way in
 * the lane beside, whose body swings out over its own as it turns (G-1666: 3 Maja's two lanes by Żołnierzy Niepodległej,
 * the two appearing side by side) or across whose way its lane turns at once (G-1648: off Rondo Cybulskiego, 5 m on from
 * where a car came at 11 m/s, its tail swung into a car of the lane beside crawling past).
 */
const tooLateFor = (live: ReadonlyMap<EntityId, Vehicle>, v: Vehicle): boolean =>
  [...live.values()].some((o) => {
    if (sameStretch(o, v.vehicle.route, v.vehicle.s, TRAFFIC_ROWS[v.vehicle.route]?.length ?? 0)) return false;
    const met = bodiesMeet(v, reachOf(v), o, reachOf(o));
    return met !== null && (cannotStop(v, met.a) || cannotStop(o, met.b));
  });

/**
 * Are a vehicle's footprint at `at` and the way it stands in ahead of it (`stopWay`, G-1849) clear of bodies, the
 * player's and passers-by's (spawn-point validation)? One appearing round a body pushed it out of
 * its footprint (G-951: out of the player's sight, so nothing else held it back); one appearing
 * just behind it could not stop short of it. It comes at the next look, once they are clear.
 */
const clearOfBodies = (ctx: SimContext, at: { x: number; z: number; tx: number; tz: number }, half: VehicleState["half"], v: number, reaction: number): boolean => {
  const ahead = half.l + STOP_GAP + stopWay(v, BRAKE, reaction);
  for (const b of ctx.world.with("body")) {
    const r = b.body.radius;
    const dx = b.position.x - at.x;
    const dz = b.position.z - at.z;
    if (Math.abs(dx) > ahead + r || Math.abs(dz) > ahead + r) continue;
    const fwd = dx * at.tx + dz * at.tz;
    const lat = dx * at.tz - dz * at.tx;
    if (Math.abs(lat) < half.w + r + SIDE_MARGIN && fwd > -half.l - r - SIDE_MARGIN && fwd < ahead + r) return false;
  }
  return true;
};

/**
 * Is the place a vehicle would jump back onto its timetable at `speed` free: no other vehicle as close as `crowded` lets one
 * appear by, nor one going its way ahead of it within its reaction's and braking way (`stopWay`), as the rule of the vehicle
 * ahead brakes it? Landing at 11 m/s 11 m behind a car stood on Mełgiewska's way off the roundabout, it drove into it
 * (G-1647); within its reaction's way it braked hard at once (G-1849, art. 19 ust. 2 pkt 3 PoRD). Appearing (`admit`, `near`
 * false: `crowded` reads the rest) as well: on Ruska at 11 m/s 7 m behind one standing, it drove into it (ADR-0133 P2b2).
 */
const freeFor = (live: ReadonlyMap<EntityId, Vehicle>, self: Vehicle, at: Pose, speed: number, near = true): boolean => {
  const reach = self.vehicle.half.l + FOLLOW_GAP + stopWay(speed, BRAKE, reactionOf(self.vehicle));
  const ahead = (o: Vehicle) => Math.sin(o.yaw) * at.tx + Math.cos(o.yaw) * at.tz >= MERGE_COS && leaderAt(self, o, at, reach) !== null;
  return [...live.values()].every((o) => o === self || ((!near || flat(o.position, at) >= o.vehicle.half.l + 9) && !ahead(o)));
};

/**
 * May `v` jump back onto its timetable at `back`, driving there at `speed` (spawn-point validation, as
 * `admit`)? Out of the player's sight where it leaves and where it lands, onto no other vehicle (a queue
 * held up ahead, a junction, would stack its vehicles in one place), round no body (G-951) and in no car
 * with physics (G-1187: it landed in her car left in its lane, and in a patrol car on a call she watched).
 * Otherwise it drives on after its timetable and tries again on the next step.
 */
const mayLand = (ctx: SimContext, live: ReadonlyMap<EntityId, Vehicle>, v: Vehicle, player: Entity | null, back: Pose, speed: number): boolean => {
  const st = v.vehicle;
  const radius = radiusOf(ctx, st);
  if (watched(ctx, player, v.position, radius) || !freeFor(live, v, back, speed) || !clearOfBodies(ctx, back, st.half, speed, reactionOf(st))) return false;
  const y = roadY(ctx, TRAFFIC_ROUTES[st.route]!, back.x, back.z);
  return clearOfCars(ctx, y, back, st.half, speed, BRAKE, STOP_GAP, SIDE_MARGIN, reactionOf(st)) && !watched(ctx, player, { x: back.x, y, z: back.z }, radius);
};

/** One step of one vehicle: its timetable, what is in its way, a shot, the player; then on along the lane. */
const drive = (ctx: SimContext, live: Map<EntityId, Vehicle>, v: Vehicle, player: Entity | null, shots: readonly Vec3[], time: TrafficTime): void => {
  const st = v.vehicle;
  const lane = TRAFFIC_ROUTES[st.route]!;
  const plan = planOf(ctx.seed, st);
  const dt = time.dt;
  const tt = timetable(plan, time.clock);
  // A wreck stands where it stopped (ADR-0130 §3): no timetable, no fright, no horn, no step aside.
  const wreck = st.damage >= 1;
  // A guest has no timetable on the lane it drives on as one (G-1008): it keeps the lane's pace; nor a patrol keeping behind the player.
  let lag = st.guest || following(st) ? 0 : tt.s - st.s;
  if (lag > lane.length / 2) lag -= lane.length;
  if (lag < -lane.length / 2) lag += lane.length;
  // Held up past half its lane it read as that far ahead of its timetable, and stood on where it was, on a crossing too
  // (G-1597): no car gets far ahead of it (it lands on it, or only hurries after it), so it is that far behind.
  if (lag < -RESYNC) lag += lane.length;
  if (!wreck && !st.guest && !following(st) && Math.abs(tt.s - st.s) < ON_TIME) [st.s, lag] = [tt.s, 0];
  // Far off its timetable (the clock skipped ahead, a long hold-up): back on it where nobody sees.
  const turning = () => lane.turns?.some(([a, b]) => st.s > a - TURN_BRAKE && st.s < b) === true;
  const back = !st.guest && Math.abs(lag) > RESYNC ? lanePose(lane, tt.s) : null;
  if (back && !wreck && mayLand(ctx, live, v, player, back, Math.min(st.v, tt.v))) {
    st.s = tt.s;
    lag = 0;
    // It lands at the speed of where it lands: braking from its old speed would take it through a turn round fast.
    st.v = Math.min(st.v, tt.v, turning() ? TURN_SPEED : Infinity);
  }
  // Slowed, a car drives its timetable's pace and never hurries after it (G-1018): a scanner held past
  // BEHIND_MAX runs the timetable on at the day's pace, and hurrying after it drove the car at 0.78, not 0.6.
  const chase = time.slowed ? Math.min(0, lag) : lag;
  // Never over its lane's limit, a bold driver's share over it (art. 20 PoRD, ADR-0133 question 2: `hurryCap`).
  let want = st.guest ? plan.speed : Math.max(0, Math.min(hurryCap(plan.speed, HURRY, lane.use, st.driver ?? CIVIL), tt.v + GAIN * chase));
  if (turning()) want = Math.min(want, TURN_SPEED);
  // A patrol's crew does not take fright at a shot (its call comes in stage 5 of ADR-0116).
  if (!wreck && !st.panic && !st.patrol && shots.some((p) => flat(p, v.position) < PANIC_RADIUS)) {
    const kind = coin(v.id, ctx.tick) ? "stop" : "flee";
    st.panic = { kind, left: PANIC_SECONDS[kind] };
  }
  if (st.panic) {
    want = st.panic.kind === "stop" ? 0 : plan.speed * FLEE;
    st.panic.left -= dt;
    if (st.panic.left <= 0) st.panic = null;
  }
  // A patrol keeping behind the player drives no faster than its watch lets it (`patrolWatchSystem`).
  if (st.patrol) want = Math.min(want, st.patrol.cap);
  // Hit past `WEAK_FROM` its engine leaves it the less of its pace, a wreck's none (ADR-0130 §3).
  want *= enginePower(st.damage);
  const pose = lanePose(lane, st.s, st.aside);
  // Tessen's cars with their sirens on (ADR-0116 stage 5c): one coming up behind, over to the right; one crossing its way, a stop short of it.
  const pull = giveWayToSirens(ctx, lane, st.s, lanePose(lane, st.s), v.position.y, st.half, MAX_ASIDE);
  if (pull) want = Math.min(want, pull.cap);
  const ahead = lookAhead(ctx, v, live, pose);
  st.horn = Math.max(0, st.horn - dt);
  if (ahead.player !== null && ahead.allowed < 0.5) st.blocked += dt;
  // Going round the player, it keeps going round until past them: a step aside that just clears
  // them would otherwise end the pass, and back in the lane it is held up again (a van stood so).
  else if (!(st.blocked > PASS_AFTER && ahead.beside !== null)) st.blocked = Math.max(0, st.blocked - dt);
  if (!wreck && st.blocked > HORN_AFTER && st.horn <= 0 && ahead.player !== null) {
    st.horn = HORN_EVERY;
    ctx.bus.emit("VehicleHorned", { vehicleId: v.id, at: { ...v.position } });
  }
  let target = 0;
  const by = ahead.player ?? ahead.beside;
  // Down Alchemia's ramp and on P-1 only as far aside as its walls leave room (null on the street).
  const room = ownWayRoom(lane, st.s, st.half.w);
  // Round a wreck as far as its way round has room, else waiting in its lane (ADR-0130 §3, `traffic-wrecks.ts`).
  if (st.blocked > PASS_AFTER && ahead.round !== null) target = ahead.round;
  // Round the player on the side away from them, as far as it takes, where it has room (G-1857, `roundPlayer`).
  else if (st.blocked > PASS_AFTER && by !== null && player) target = roundPlayer(v, player, by, pose, live, PLAYER_RULES, room);
  else if (pull) target = pull.aside;
  const rate = (target !== 0 ? ASIDE_RATE : BACK_RATE) * dt;
  if (!wreck && (st.blocked > PASS_AFTER || by === null)) st.aside += Math.max(-rate, Math.min(rate, target - st.aside));
  // Never through a wall, even when the room narrows under it.
  const here = room && ownWayRoom(lane, st.s, st.half.w, 0);
  if (here) st.aside = Math.max(here[0], Math.min(here[1], st.aside));
  const goal = Math.min(want, ahead.allowed);
  st.v += Math.max(-BRAKE * 1.5 * dt, Math.min(ACCEL * dt, goal - st.v));
  if (wreck || (goal <= 0 && st.v < 0.05)) st.v = 0;
  st.s += st.v * dt;
  // A ring's end is its start: on round it (the pocket south of the deptak, T-324); a guest leaves it there unseen (G-1008).
  if (lane.ring && st.s >= lane.length) {
    st.s -= lane.length;
    if (st.guest && !watched(ctx, player, v.position, radiusOf(ctx, st))) return remove(ctx, live, v);
  }
  if (st.s >= lane.length) {
    // The end of the lane: gone out of sight, round to its start again (held while the player watches).
    const end = lanePose(lane, lane.length);
    if (!watched(ctx, player, { x: end.x, y: v.position.y, z: end.z }, radiusOf(ctx, st))) {
      remove(ctx, live, v);
      return;
    }
    // Where its lane runs on into another's, on along it as a guest: held on its end it would stand in that lane's way (G-1008).
    // In her sight always on into it, as over the whole city (k1583 D6): the traffic's ring holds that route whole
    // `LOAD_AHEAD` before its lane comes within range (ADR-0115 B3c6d2); one not whole is a ghost's error naming it.
    if (lane.then) [st.route, st.s, st.guest] = [lane.then.route, lane.then.s + (st.s - lane.length), true];
    else [st.s, st.v] = [lane.length - 0.01, 0];
  }
  const on = TRAFFIC_ROUTES[st.route]!;
  const next = lanePose(on, st.s, st.aside);
  const y = roadY(ctx, on, next.x, next.z);
  // Over the step's real time: the way it is seen to go, slowed or not.
  v.velocity = { x: (next.x - v.position.x) / ctx.dt, y: 0, z: (next.z - v.position.z) / ctx.dt };
  v.position = { x: next.x, y, z: next.z };
  v.yaw = next.yaw;
  // Its indicators for the picture (ADR-0134 stage 3): read off where it is now, the drive does not read them. Its next
  // bend is found once as it comes onto the stretch before it, then only read (a search every step cost the traffic).
  st.bend = nextBend(on, st.s, st.bend ?? null);
  st.signal = trafficSignal({ lane: on, plan, s: st.s, v: st.v, pullOver: pull?.aside ?? null, clock: time.clock, wreck, timetabled: !st.guest && !st.patrol, next: st.bend });
  if (player) pushOut(player, v, ctx.session.driving !== null);
  for (const b of ahead.near) pushOut(b, v);
};
