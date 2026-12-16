import {
  TESSEN_HUNT,
  type Vec3,
  isTessenHuntRollFlag,
  isTessenSquadFlag,
  tessenHuntActive,
  tessenHuntFlag,
  tessenHuntRollFlag,
  tessenHuntUntil,
  tessenSquadDelaySeconds,
  tessenSquadDue,
  tessenSquadFlag,
  tessenSquadSize,
} from "@seki/core";
import { CLINIC_WAKE_SPOT } from "../content/interiors";
import { TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import type { LanePoint } from "../content/lane-graph";
import { deriveRandom } from "../rng/derive-random";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { lowerFlag, raiseFlag } from "../world/domain-ops";
import { driveHeightAt } from "../world/drive-surface";
import { lanePointsNear } from "../world/police-lanes";
import { poseOn } from "../world/police-driver";
import { CREW_SIZE } from "../world/police-crew";
import { securityKey } from "../world/reinforcements";
import {
  TESSEN_HUNT_CAR_PREFIX,
  TESSEN_HUNT_TRIES,
  TESSEN_SQUAD_BACK_PREFIX,
  isTessenHuntLeftFlag,
  tessenHuntCarFlag,
  tessenHuntCars,
  tessenHuntLeftFlag,
  tessenHuntStretch,
  tessenHuntTries,
  tessenHuntTryFlag,
  tessenSquadBack,
  tessenSquadComing,
  tessenSquadOut,
} from "../world/tessen-squad";
import { worldTimeScale } from "./ability-system";
import { huntCar } from "./police-call-system";
import { TRACK_GRACE } from "./ai/ganger-perception";
import { GANGER_SPEED } from "./ai/ganger-walk";
import { WIDE_WINDOW, outsideWindow } from "./ai/nav-field";
import { SAME_FLOOR, chaseDetour, followDetour, straightWalk } from "./ai/steering";
import { heightApart } from "../world/ground";

/**
 * Tessen's hunt in the city after W-3's loud way (ADR-0082 §3.7, stage 3b): for three game days, on
 * entering a district and every 6 game hours in it, a squad of 2-3 Tessen guards comes for Seki on
 * her trail; one squad at a time. Since ADR-0116 stage 6b2 (the user's decision of 13.12) it comes by
 * car: a patrol car of Tessen's for each two of it drives to the nearest lane's point within 140 m of
 * her, never within 60 m of the clinic, that a walk leads to her from, and its crew walks to her on
 * her trail (`police-call-system`); no man of Tessen's comes in on foot out of nowhere. The crew is
 * the security's reinforcements (ADR-0029) and the car's: saved with them, and back in the car once
 * they lost her. The roll is a flag of the district and the stretch of the day, so a load rolls the
 * same; its draw comes from the seed and the flag. The roll only puts the squad on its way, as a
 * flag the HUD warns of; it comes 20-40 s later (G-911). One on its way waits for a lane as long as
 * waiting is refused past its tick (#682). Then it is gone, and the next roll warns her as any does
 * (G-934): the roll's next try in the stretch, up to `TESSEN_HUNT_TRIES`, each with a draw of its own
 * (G-937). A squad gone back (G-922) is only a save's from before stage 6b2: it comes by car.
 */

/** The crew gets out this far at most from the car's middle (its doors): the window its walk is planned in is this much smaller. */
const DOORS = 1.4;
/** A lane's point this far from her at most: the car parks round the corner, not across the city. */
const MAX_DISTANCE = 140;
/**
 * The window a chase plans its way round the blocks in, round her (G-922): its edge in by the doors, so each of the
 * crew is in it.
 */
const PLANNED = { ...WIDE_WINDOW, half: WIDE_WINDOW.half - DOORS };
/**
 * A chase gives up a lead it has not reached in `GIVE_UP` s, some 60 m on (G-922): the crew lost her before it got
 * half way from a lane far off. While one gets nearer its trail, for twice the walk from where its car parked to the
 * lead by the crow (140 m at most), its time without her stays a second past the tracking's grace (checked once a
 * second, so it never follows her through walls); standing, pressed against a wall or that time over, it gives up as
 * any chase does, and walks back to its car.
 */
const TRAIL_DETOUR = 2;
const TRAIL_FRESH = TRACK_GRACE + 1;

/**
 * May a chase from `from` get to her at `to` (G-922)? On her floor, by a straight walk or in the window its way round
 * the blocks is planned in. Off it, or in a closed cell, the crew finds no way and gives up as any chase does.
 */
const mayWalk = (ctx: SimContext, from: Vec3, to: Vec3): boolean =>
  heightApart(ctx.world, to, from) <= SAME_FLOOR && (!outsideWindow(PLANNED, from, to) || straightWalk(ctx.world, from, to));

/**
 * The flags of the entries no way led from to a squad on foot (G-922, before stage 6b2): `tessen-hunt-wayless:...`.
 * No squad comes in at an entry any more; a save's are dropped.
 */
const WAYLESS_PREFIX = "tessen-hunt-wayless:";

/**
 * Where the hunt's cars go for her (ADR-0116 stage 6b2), she 60 m from the clinic at least: the nearest lane's point
 * within 140 m of her that its crew may walk to her from (in the window its way is planned in, `mayWalk`); null with
 * none (the clinic, a roof, the Old Town's heart over 96 m from a lane). Its chunk may be unloaded, as where a car of
 * the heat's hunt parks (stage 6b): the crew gets out by the car. No lane within 60 m of the clinic leads to her from
 * 60 m off it (the sonde of 16.12: those by it lie on another floor or past a wall), so none is kept off it.
 */
const huntGoal = (ctx: SimContext, player: Entity): LanePoint | null => {
  const me = player.position;
  // At the clinic she is let be: its crew would walk in on her there (the squad on foot found no entry by it, G-934).
  if (Math.hypot(me.x - CLINIC_WAKE_SPOT.x, me.z - CLINIC_WAKE_SPOT.z) < TESSEN_HUNT.clinicClear) return null;
  for (const near of lanePointsNear(me.x, me.z, MAX_DISTANCE)) {
    const p = pointAt(TRAFFIC_ROUTES[near.route]!.points, near.s);
    const at = { x: p.x, y: driveHeightAt(ctx.streamer.ground, p.x, p.z), z: p.z };
    if (mayWalk(ctx, at, me)) return { route: near.route, s: near.s };
  }
  return null;
};

/**
 * The squad of `size` comes by car (the user's decision of 13.12): a car for each two of it (`CREW_SIZE`, the coupé's
 * seats), to `goal`, each the hunt's by its flag; false with none free, and the squad waits as for an entry before.
 */
const sendCars = (ctx: SimContext, player: Entity, goal: LanePoint, size: number): boolean => {
  const ids: number[] = [];
  for (let i = 0; i < Math.ceil(size / CREW_SIZE); i++) {
    const u = huntCar(ctx, player, goal);
    if (u) ids.push(u.id);
  }
  for (const id of ids) raiseFlag(ctx, tessenHuntCarFlag(id));
  return ids.length > 0;
};

/** A car of the hunt gone back to its beat, or off its call, is the hunt's no more: who of its crew stayed is the heat's (`crime-system`). */
const dropCars = (ctx: SimContext): void => {
  const units = ctx.session.police.units;
  for (const id of tessenHuntCars(ctx.state.domain.flags))
    if (!units.some((u) => u.id === id && u.stage !== "return")) lowerFlag(ctx, tessenHuntCarFlag(id));
};

/**
 * Did this step's walk (from the step's start, `prevPosition`) take `g` on along its way to `lead`
 * at half its pace at least? Its way round the blocks when it keeps one, which leads away from the
 * lead round a hall's corner too, else straight there. Pressed against a wall it walks, but does
 * not get on.
 */
const getsOn = (ctx: SimContext, g: Entity, lead: Vec3): boolean => {
  const was = g.prevPosition;
  const chase = g.walk?.chase;
  const way = chase ? chaseDetour(ctx.world, g.position, chase) : null;
  const next = chase ? way && followDetour(way, g.position) : lead;
  if (!was || !next) return false;
  const [x, z] = [next.x - g.position.x, next.z - g.position.z];
  const d = Math.hypot(x, z);
  const on = ((g.position.x - was.x) * x + (g.position.z - was.z) * z) / Math.max(d, 1e-6);
  return d > 1e-6 && on >= 0.5 * GANGER_SPEED * ctx.dt * worldTimeScale(ctx);
};

/**
 * The crews of the hunt's cars getting on along their way to where she was keep her trail (G-922). None while
 * Tessen's heat is up: the crews are the heat's then, led by the crime system (ADR-0029).
 */
const keepTrail = (ctx: SimContext): void => {
  const heat = ctx.state.domain.heat;
  if (heat.level > 0 && heat.faction === "tessen") return;
  const cars = tessenHuntCars(ctx.state.domain.flags);
  for (const u of ctx.session.police.units) {
    if (!cars.includes(u.id) || u.crew.length === 0) continue;
    const parked = poseOn(u.path, u.path.length);
    for (const g of ctx.world.with("security", "ai").entities) {
      const lead = g.ai.lastKnown;
      if (!lead || !g.ai.alerted || g.downed || !u.crew.includes(securityKey(g.security))) continue;
      const walk = Math.min(Math.hypot(lead.x - parked.x, lead.z - parked.z), MAX_DISTANCE) / GANGER_SPEED;
      if ((ctx.tick - g.security.since) * ctx.dt <= TRAIL_DETOUR * walk && getsOn(ctx, g, lead)) g.ai.lost = Math.min(g.ai.lost ?? 0, TRAIL_FRESH);
    }
  }
};

/**
 * The flags of a squad that did not come in when it should (G-934): gone back, past the stretch of
 * the day it went back in, with the entries it found no way from (a save of v44 keeps no stretch:
 * of one past); on its way, once it is no longer coming (past its tick and the lateness waiting is
 * refused for, #682), and its roll is left with it: its next try (G-937), or the next roll, of the
 * stretch or the district she is in once its own was spent, puts the next one on its way, with its
 * warning (the user's decision of 17.11).
 */
const dropStale = (ctx: SimContext): void => {
  const { flags, clock } = ctx.state.domain;
  const stretch = tessenHuntStretch(clock);
  const due = tessenSquadDue(flags);
  const back = tessenSquadBack(flags);
  if (due && !tessenSquadComing(flags, ctx.tick)) {
    lowerFlag(ctx, due.flag);
    for (const f of flags.filter((f) => isTessenHuntRollFlag(f) && !isTessenHuntLeftFlag(f))) {
      lowerFlag(ctx, f);
      raiseFlag(ctx, tessenHuntLeftFlag(f));
    }
  }
  if (back && back.stretch !== stretch) lowerFlag(ctx, back.flag);
  for (const f of flags) if (f.startsWith(WAYLESS_PREFIX)) lowerFlag(ctx, f);
  dropCars(ctx);
};

/** One step of the hunt: its end, the squad on its way coming in, and the roll of the district and the stretch of the day. */
export const tessenHuntSystem: System = {
  name: "tessen-hunt",
  run(ctx) {
    const { flags, clock } = ctx.state.domain;
    const until = tessenHuntUntil(flags);
    if (until === null) return;
    if (!tessenHuntActive(flags, clock)) {
      lowerFlag(ctx, tessenHuntFlag(until));
      const hunt = (f: string) => isTessenHuntRollFlag(f) || isTessenSquadFlag(f) || f.startsWith(TESSEN_SQUAD_BACK_PREFIX) || f.startsWith(WAYLESS_PREFIX) || f.startsWith(TESSEN_HUNT_CAR_PREFIX);
      for (const f of flags.filter(hunt)) lowerFlag(ctx, f);
      return;
    }
    // Once a second is often enough to look for a lane.
    const rate = Math.round(1 / ctx.dt);
    if (ctx.tick % rate !== 0 || ctx.session.gameOver) return;
    dropStale(ctx);
    keepTrail(ctx);
    const player = ctx.world.with("player").first;
    const district = player ? ctx.streamer.districtAt(player.position) : null;
    if (!player || !district) return;
    const now = ctx.state.domain.flags;
    const out = tessenSquadOut(ctx.world, now);
    // The squad on its way, or gone back (a save from before stage 6b2), counts as the one out: it comes by car where she is by then, once none is out.
    const due = tessenSquadDue(now);
    const back = tessenSquadBack(now);
    if (due || back) {
      const goal = !out && (back || (due && ctx.tick >= due.tick)) ? huntGoal(ctx, player) : null;
      if (!goal || !sendCars(ctx, player, goal, back?.size ?? due?.size ?? TESSEN_HUNT.squadMin)) return;
      for (const f of [due?.flag, back?.flag]) if (f) lowerFlag(ctx, f);
      return;
    }
    const key = tessenHuntRollFlag(district, clock);
    const tries = tessenHuntTries(now, key);
    // A try is spent until it is left (G-937); left as often as it may be tried, the stretch's roll is spent.
    if (tries && (!tries.left || tries.spent >= TESSEN_HUNT_TRIES)) return;
    const roll = tessenHuntTryFlag(key, tries?.spent ?? 0);
    // One squad at a time: the roll goes by while one is out.
    const at = out ? null : huntGoal(ctx, player);
    if (!out && !at) return;
    for (const f of now.filter(isTessenHuntRollFlag)) lowerFlag(ctx, f);
    raiseFlag(ctx, roll);
    if (!at) return;
    const draw = deriveRandom(ctx.seed, roll);
    const size = tessenSquadSize(draw.next());
    raiseFlag(ctx, tessenSquadFlag(size, ctx.tick + tessenSquadDelaySeconds(draw.next()) * rate));
  },
};
