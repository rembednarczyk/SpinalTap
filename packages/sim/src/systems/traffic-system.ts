import { type EntityId, type EventBus, type DomainEvents, type GameClock, type Vec3, GAME_SECONDS_PER_REAL_SECOND } from "@seki/core";
import { TRAFFIC_RANGE, TRAFFIC_ROUTES, TURN_SPEED } from "../content/traffic";
import { ownWayRoom } from "../content/traffic-ramp";
import { giveWayToSirens } from "./traffic-siren";
import { hurryCap, turnBrakeWay } from "./traffic-headway";
import { comeAndGo, mayLand, radiusOf, remove, roadY, watched } from "./traffic-spawn";
import { flat } from "./traffic-ways";
import { CIVIL } from "../world/driver-profile";
import { nextBend, trafficSignal } from "./traffic-signal";
import { roundPlayer } from "./traffic-wrecks";
import { BODY, BRAKE, PASS_AFTER, type Vehicle, WRECK_RULES, lookAhead } from "./traffic-yield";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { lanePose, timetable } from "../world/traffic";
import { ON_TIME, following, planOf } from "../world/police-patrol";
import { worldTimeScale } from "./ability-system";
import { enginePower } from "../world/vehicle/damage";

/** The traffic's own clock, the one of its timetables, this step's time on it (s), and is the world slowed. */
type TrafficTime = { readonly clock: GameClock; readonly dt: number; readonly slowed: boolean };

/** Steps between looks at which vehicles come and go (a look may cast a ray per vehicle): reckoning, no driver's rule. */
const LOOK_STEPS = 10;
/**
 * Accelerating (m/s²); how hard a vehicle closes on its timetable (1/s). Rules of the game: an easy start, the timetable the
 * game's.
 */
const ACCEL = 2.5;
const GAIN = 0.5;
/** A vehicle slows to `TURN_SPEED` at least this far before a turn round (m), from over 15 m/s further, at its braking (`turnBrakeWay`, art. 19 ust. 1 PoRD). */
const TURN_BRAKE = 12;
/** Most a vehicle drives over its lane's speed to catch up with its timetable, and never over its lane's limit (art. 20 PoRD, `hurryCap`). */
const HURRY = 1.3;
/** Furthest the traffic's clock falls behind the day's (real s): the longest overdrive (4 s, Capacitor 1.4) at 0.3; reckoning. */
const BEHIND_MAX = 4;
/** A shot this close frightens a vehicle (m): it stops dead or speeds off for a few seconds (ADR-0133 point 6, panic: rule of the game). */
const PANIC_RADIUS = 45;
const PANIC_SECONDS = { stop: 5, flee: 6 } as const;
const FLEE = 1.7;
/**
 * The player keeping a vehicle stopped: the horn after this long and again every so often (s), then a way round
 * (`PASS_AFTER`). Rules of the game (ADR-0133 point 6: the horn against art. 29 ust. 2 pkt 2 PoRD).
 */
const HORN_AFTER = 1;
const HORN_EVERY = 3.5;
/** Furthest a vehicle steps aside to pass the player, and how fast (m, m/s): rule of the game, about a lane's width. */
const MAX_ASIDE = 2.8;
const ASIDE_RATE = 1.2;
const BACK_RATE = 0.6;
/** A vehicle this far off its timetable jumps back onto it, out of sight (m): reckoning of the timetable, no driver's rule. */
const RESYNC = 40;

/** Integer hash of an id and a tick, for a reaction the shot does not draw from the shared randomness. */
const coin = (id: EntityId, tick: number): boolean => ((Math.imul(id, 2654435761) ^ Math.imul(tick + 1, 40503)) >>> 7) % 2 === 0;

/** The traffic's numbers going round the player on the street, no further aside than `MAX_ASIDE` (G-1857, `roundPlayer`). */
const PLAYER_RULES = { ...WRECK_RULES, body: BODY, most: MAX_ASIDE };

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
  const before = turnBrakeWay(st.v, TURN_SPEED, BRAKE * 1.5, TURN_BRAKE);
  const turning = () => lane.turns?.some(([a, b]) => st.s > a - before && st.s < b) === true;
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
  // A turn round is driven at `TURN_SPEED`, fleeing too: its way is laid out for that speed.
  if (turning()) want = Math.min(want, TURN_SPEED);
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
