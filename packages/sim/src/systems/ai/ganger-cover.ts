import { State } from "mistreevous";
import type { World } from "miniplex";
import type { CoverPoint } from "../../content/cover-points";
import type { SimContext } from "../../world/context";
import { difficultyOf } from "../../world/difficulty";
import type { CoverTactic, Entity, MeleeState } from "../../world/components";
import { NPC_CROUCH_EYE_HEIGHT, NPC_EYE_HEIGHT, chestOf, clearShot, eyeOf } from "../../world/hitscan";
import { readyToFire } from "../../world/player-weapon";
import { attack, faceTowards } from "./ganger-fight";
import { burstShot, novice, tacticOf } from "./ganger-tactic";
import { takeToken } from "./ganger-tokens";
import type { GangerBinding, GangerWalk } from "./ganger-walk";

/*
 * Cover, peek, burst (ADR-0089 stage 7a, variant C): a gunner that sees the player looks for a
 * free cover point of its world (`WorldStreamer.cover`, W-3's by hand) in its weapon's band from her,
 * one that hides it crouched and gives it her chest standing. There it crouches, stands up for a
 * burst only with an attack token (stage 4), and crouches again for its pause and its reload. It
 * leaves the point when she goes out of its band or round its side. Every choice is drawn from
 * `ctx.rng` when it is made.
 */

/** It looks for points no farther than this from itself (m): the airlocks' wave sees the first bay's from the door. */
export const COVER_REACH = 15;
/** The nearest this many free points in reach are tried, two shot lines each. */
export const COVER_CANDIDATES = 8;
/** No more than this many gunners of a world look for a point in one step. */
export const COVER_DECISIONS = 2;
/** With no point found it fights in the open this long before it looks again (s). */
export const COVER_RETRY = 2;
/** She stands no more than this off a point's facing for it to cover her (85°: a belt is long). */
const COVER_ARC = (85 * Math.PI) / 180;
/** Past this (95°) she is behind the cover's line, and it leaves; nearer, a crouched line to her (`covers`) tells. */
const FLANKED = (95 * Math.PI) / 180;
/** A point no more than this far ahead of the gunner along its facing (m): it does not cross its cover to get there. */
const SAME_SIDE = 0.5;
/** Out of its band by more than this (m) it leaves the point. */
const BAND_SLACK = 2;
/** It gives up walking to a point after this long (s). */
const GO_LIMIT = 6;
/** Its feet this near the point, it is there (m). */
const AT_POINT = 0.35;
/** It hides 0.8-1.4 s between bursts, shorter under more pressure. */
export const HIDE_MIN = 0.8;
const HIDE_SPAN = 0.6;
/** Standing up with no line to her this long, the point is no good: it leaves (s). */
const PEEK_BLIND = 1;
/** A gunner crouches or stands up in this long (s). */
export const COVER_CROUCH_TIME = 0.3;
/** Standing up past this, its eye is over a low cover: it may fire. */
export const STOOD = 0.3;

/** Shot lines the cover choices of a world have cast, and its decisions this step, for the budget's test. */
const tally = new WeakMap<World<Entity>, { rays: number; tick: number; decisions: number }>();
const tallyOf = (ctx: SimContext) => {
  let t = tally.get(ctx.world);
  if (!t) tally.set(ctx.world, (t = { rays: 0, tick: ctx.tick, decisions: 0 }));
  if (t.tick !== ctx.tick) [t.tick, t.decisions] = [ctx.tick, 0];
  return t;
};
export const coverRays = (world: World<Entity>): number => tally.get(world)?.rays ?? 0;

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const apart = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** How far her bearing from the point is off its facing (radians). */
const offFacing = (p: CoverPoint, her: { x: number; z: number }): number => apart(Math.atan2(her.x - p.at.x, her.z - p.at.z), p.facing);
/** How far `at` stands ahead of the point along its facing (m): past the cover, on her side. */
const ahead = (p: CoverPoint, at: { x: number; z: number }): number => (at.x - p.at.x) * Math.sin(p.facing) + (at.z - p.at.z) * Math.cos(p.facing);
const inBand = (self: Entity, d: number, slack: number): boolean => d >= (self.ai?.keepOff ?? 0) - slack && d <= (self.ai?.attackRange ?? 0) + slack;

/** The points other living gunners hold. */
const heldPoints = (world: World<Entity>, self: Entity): Set<string> => {
  const held = new Set<string>();
  for (const g of world.with("ai")) {
    const p = g.ai.tactic?.cover?.point;
    if (g !== self && p && (g.health?.current ?? 0) > 0 && !g.unconscious) held.add(p);
  }
  return held;
};

/** Is her chest out of the shot line of a gunner crouched at the point? One shot line. */
const hides = (ctx: SimContext, p: CoverPoint, her: Entity): boolean => {
  tallyOf(ctx).rays += 1;
  return !clearShot(ctx.world, { ...p.at, y: p.at.y + NPC_CROUCH_EYE_HEIGHT }, chestOf(her));
};

/** Does the point hide a crouched gunner from her chest and give it her chest standing? Two shot lines. */
const covers = (ctx: SimContext, p: CoverPoint, her: Entity): boolean => {
  if (!hides(ctx, p, her)) return false;
  const t = tallyOf(ctx);
  const chest = chestOf(her);
  t.rays += 1;
  return clearShot(ctx.world, { ...p.at, y: p.at.y + NPC_EYE_HEIGHT }, chest);
};

/** Holds a point: walking to it, behind it or over it. */
export const holdsCover = (self: Entity): boolean => {
  const c = self.ai?.tactic?.cover;
  return !!c?.point && c.phase !== "wait";
};

/** Leaves its point: it fights in the open and looks again in `COVER_RETRY`, standing up as it goes. */
const leave = (c: CoverTactic): void => {
  delete c.point;
  c.phase = "wait";
  c.timer = COVER_RETRY;
};

/**
 * A gunner fighting the player in the open looks for a cover point, as one of the world's
 * `COVER_DECISIONS` this step and not while it waits; found, it walks there. A look takes a
 * decision only with a point on its side in its band from her (shot lines to cast), and makes its
 * tactic only when it finds one: a look that found none made it, and its draw from `ctx.rng`,
 * before it first fired, and the fight went another way than stage 4's (corridor S, seeds 77, 79).
 */
export const seekCover = (at: GangerBinding, her: Entity): boolean => {
  const { ctx, self } = at;
  if (!ctx || !self || !self.ai.burst || self.ai.keepOff === undefined || self.combatant?.stats?.melee || novice(self)) return false;
  if (self.ai.tactic?.cover) return holdsCover(self);
  const near = ctx.streamer.cover.points.filter((p) => Math.abs(p.at.y - self.position.y) < 1.5 && flat(p.at, self.position) <= COVER_REACH);
  // No point in reach (the city, stage 7a): its fight is stage 4's, its tactic made when it first fires, not here.
  if (near.length === 0) return false;
  const fit = near.filter((p) => p.low && ahead(p, self.position) <= SAME_SIDE && inBand(self, flat(p.at, her.position), 0) && offFacing(p, her.position) <= COVER_ARC);
  if (fit.length > 0) {
    const tal = tallyOf(ctx);
    if (tal.decisions >= COVER_DECISIONS) return false;
    tal.decisions += 1;
  }
  const held = heldPoints(ctx.world, self);
  const point = fit
    .filter((p) => !held.has(p.id))
    .sort((a, b) => flat(a.at, self.position) - flat(b.at, self.position) || (a.id < b.id ? -1 : 1))
    .slice(0, COVER_CANDIDATES)
    .find((p) => covers(ctx, p, her));
  // None found: a gunner that has fought waits `COVER_RETRY` to look again, one that has not looks again next step.
  if (!point && !self.ai.tactic) return false;
  const t = tacticOf(ctx, self)!;
  t.cover = point ? { point: point.id, phase: "go", timer: 0, crouch: 0 } : { phase: "wait", timer: COVER_RETRY, crouch: 0 };
  return !!point;
};

/** Its hide between bursts, from `ctx.rng`. */
const hideTime = (ctx: SimContext): number => (HIDE_MIN + ctx.rng.next() * HIDE_SPAN) / difficultyOf(ctx).npcPressure;

/**
 * A step of the fight from its point: walk there, crouch behind it, stand up for a burst with an
 * attack token, crouch again; she out of its band or round its side, it leaves.
 */
export const fightFromCover = (at: GangerBinding, walk: GangerWalk, her: Entity): State => {
  const { ctx, self, timeScale } = at;
  const c = self?.ai.tactic?.cover;
  const p = ctx && c?.point ? ctx.streamer.cover.of(c.point) : undefined;
  if (!ctx || !self || !c || !p) {
    if (c) leave(c);
    return State.FAILED;
  }
  const dt = ctx.dt * timeScale;
  if (!inBand(self, flat(p.at, her.position), BAND_SLACK) || offFacing(p, her.position) > FLANKED) {
    leave(c);
    return State.FAILED;
  }
  if (c.phase === "go") {
    c.timer += dt;
    if (c.timer > GO_LIMIT) {
      leave(c);
      return State.FAILED;
    }
    if (flat(self.position, p.at) > AT_POINT) {
      walk.walkTo(p.at);
      faceTowards(at, her);
      return State.SUCCEEDED;
    }
    [c.phase, c.timer] = ["hide", hideTime(ctx)];
  }
  if (c.phase === "hide") {
    attack(at, her, false);
    c.timer = Math.max(0, c.timer - dt);
    // It comes up for its burst only loaded, rested and with a token.
    const combatant = self.combatant;
    if (c.timer > 0 || !combatant || !readyToFire(combatant, combatant.loaded) || !takeToken(ctx, self, her.position)) return State.SUCCEEDED;
    // Seen crouched, she has gone round it: the point is no good.
    if (!hides(ctx, p, her)) {
      leave(c);
      return State.FAILED;
    }
    [c.phase, c.timer] = ["peek", 0];
  }
  // Peek: standing up, it keeps its token and fires once its eye is over the cover.
  const sees = c.crouch <= STOOD && clearShot(ctx.world, eyeOf(self), chestOf(her));
  c.timer = sees ? 0 : c.timer + dt;
  if (c.timer > PEEK_BLIND) {
    leave(c);
    return State.FAILED;
  }
  const loaded = self.combatant?.loaded ?? 0;
  const up = c.crouch <= STOOD;
  const fires = up && takeToken(ctx, self, her.position);
  attack(at, her, fires && sees);
  const shot = (self.combatant?.loaded ?? 0) < loaded;
  if (shot) burstShot(ctx, self);
  // Up, the burst done, out of rounds or its token lost: down again.
  const done = shot && self.ai.tactic?.shots === (self.ai.burst ?? 1);
  if (up && (!fires || done || (self.combatant?.reloading ?? 0) > 0)) [c.phase, c.timer] = ["hide", hideTime(ctx)];
  return State.SUCCEEDED;
};

/**
 * Off balance (staggered) or committed to a swing: the ganger stands where it is, its tree and
 * crouch wait (`think`), and its cover in the picture with them (G-1498).
 */
export const offBalance = (m: MeleeState | undefined): m is MeleeState => !!m && (m.stagger > 0 || m.phase !== "idle");

/**
 * Each step before its tree: the crouch eases to its phase's (crouched hiding, else standing) and
 * its `posture` mirrors it, for its hitboxes, eye and look; a wait counts down, and once over and
 * stood up the cover state goes.
 */
export const easeCover = (ctx: SimContext, g: Entity, timeScale: number): void => {
  const c = g.ai?.tactic?.cover;
  if (!c) return;
  // Out of the fight (it gave her up, or came to after a takedown): it leaves its point and stands up.
  if (!g.ai!.alerted && c.phase !== "wait") leave(c);
  const dt = ctx.dt * timeScale;
  const goal = c.phase === "hide" ? 1 : 0;
  const rate = dt / COVER_CROUCH_TIME;
  c.crouch = c.crouch < goal ? Math.min(goal, c.crouch + rate) : Math.max(goal, c.crouch - rate);
  if (c.phase === "wait") c.timer = Math.max(0, c.timer - dt);
  if (c.phase === "wait" && c.timer <= 0 && c.crouch <= 0) {
    delete g.ai!.tactic!.cover;
    if (g.posture) ctx.world.removeComponent(g, "posture");
    return;
  }
  postureFor(ctx.world, g, c.crouch);
};

/** Gives `g` the crouch `amount` as its posture (made when it has none, as on a load). */
export const postureFor = (world: World<Entity>, g: Entity, amount: number): void => {
  if (g.posture) {
    g.posture.amount = amount;
    g.posture.crouched = amount > 0.5;
    return;
  }
  world.addComponent(g, "posture", { crouched: amount > 0.5, amount, prevAmount: amount, sprinting: false, aiming: false, aim: 0, prevAim: 0 });
};
