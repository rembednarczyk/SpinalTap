import { BehaviourTree, State } from "mistreevous";

type Agent = ConstructorParameters<typeof BehaviourTree>[1];
import type { EntityId } from "@seki/core";
import type { SimContext, System } from "../../world/context";
import { inCreationOrder } from "../../world/ordering";
import { incapacitated } from "../../world/takedown";
import { atCarDoor } from "../../world/police-crew";
import { onCallCrew } from "../../world/police-on-call";
import { followSchedule } from "../../world/schedule";
import { SEARCH_PERIOD, SEARCH_SWEEP, keepFacing, keptFacing, looksOnTheSpot, sweepAnew, sweepOnTheSpot } from "../../world/look-around";
import { LEVEL_GAP } from "../../world/nav";
import { worldTimeScale } from "../ability-system";
import { SIM_HZ } from "../../step-rate";
import { knockbackVelocity } from "../../world/knockback";
import { chestOf, clearShot, eyeOf } from "../../world/hitscan";
import { GANGER_TREE } from "./ganger-tree";
import { routePose } from "./route";
import { GANGER_SPEED, GangerWalk } from "./ganger-walk";
import { advanceChasePlans } from "./chase-plan";
import { MELEE_REACH_Y, attack, faceTowards, turnTowards } from "./ganger-fight";
import { punchesBareHanded } from "../../world/bare-fists";
import { burstShot, sidestep } from "./ganger-tactic";
import { spreadOut, takeToken } from "./ganger-tokens";
import { Taunt } from "./ganger-taunt";
import { easeCover, fightFromCover, holdsCover, offBalance, seekCover } from "./ganger-cover";
import { type AwarenessState } from "@seki/core";
import {
  AWARENESS_STEP,
  type Ganger,
  NO_VICTIM,
  SEARCH_SECONDS,
  type Perception,
  TRACK_GRACE,
  type VictimPerception,
  awarenessOf,
  forgetDeadVictims,
  gotNowhere,
  perceivePlayer,
  perceiveVictim,
  track,
  victimsOf,
} from "./ganger-perception";
import { footstepNoise, hearNoise } from "./ganger-hearing";

export { GANGER_SPEED, MELEE_CHASE_SPEED, STUCK_TIME } from "./ganger-walk";
export { MELEE_REST } from "./ganger-fight";

/** A gunner's call is heard this far from her (m), and one gunner calls at most once in `BARK_GAP` seconds (ADR-0089 stage 6). */
export const BARK_RANGE = 25;
export const BARK_GAP = 6;

/** A guard on watch sweeps this far either side of its post's facing, once per `WATCH_PERIOD` seconds. */
export const WATCH_SWEEP = 0.7;
const WATCH_PERIOD = 8;
/** Further than this off its route's point a patrolling guard walks back by the level's ways (m). */
const ROUTE_REJOIN = 2;

/** The blackboard the tree's conditions and actions read. Rebound to the current entity each step. */
class GangerAgent {
  ctx: SimContext | null = null;
  self: Ganger | null = null;
  /** Local time scale (the player's overdrive slows gangers down). */
  timeScale = 1;
  /** Seconds this step took off its search (`track`). */
  searched = 0;
  seen: Perception = { player: null, distance: Infinity, visible: false, glimpsed: false };
  target: VictimPerception = NO_VICTIM;
  /** Presentation memory only: the warning cue fires once per ganger, it never feeds back into the state. */
  warned = false;
  /** Where it walks this step and whether it gets anywhere. */
  readonly walk = new GangerWalk(this);
  /** Presentation memory: the awareness last reported (AwarenessChanged with hysteresis). */
  reported: { state: AwarenessState; level: number } = { state: "unaware", level: 0 };
  /** Presentation memory (ADR-0089 stage 6): it was reloading last step, and the tick of its last call. */
  wasReloading = false;
  barkAt = -Infinity;
  /** The thug's challenge (ADR-0125 4b2b2). */
  readonly taunt: Taunt;

  constructor(fighting: boolean) {
    this.taunt = new Taunt(fighting);
  }

  /**
   * A gunner's call in a fight (ADR-0089 stage 6: reloading, moving round her), heard within
   * `BARK_RANGE` of her and no more often than `BARK_GAP` from one gunner. Presentation only.
   */
  private bark(reaction: "reload" | "flank"): void {
    const { ctx, self, seen } = this;
    if (!ctx || !self || seen.distance > BARK_RANGE || ctx.tick - this.barkAt < BARK_GAP * SIM_HZ) return;
    this.barkAt = ctx.tick;
    ctx.bus.emit("NpcReacted", { entityId: self.id, faction: self.faction ?? "hebi", reaction });
  }

  HasLead = (): boolean => !!this.self?.ai.lastKnown;

  /**
   * Half seeing her on its way to a lead or looking around, it stops and keeps its eyes on her, as
   * one at its post does (`HoldPosition`, G-2078): walking on or sweeping, it lost her again before
   * it was sure. Losing her, it goes on with the lead, for the whole sweeps it had left.
   */
  private eyesOnHer(self: Ganger): boolean {
    const { player, glimpsed } = this.seen;
    if (!player || !glimpsed || (self.ai.suspicion ?? 0) <= 0) return false;
    self.velocity = { x: 0, y: 0, z: 0 };
    keepFacing(self, (self.ai.search ?? 0) + this.searched);
    faceTowards(this, player);
    if ((self.ai.search ?? 0) > 0) sweepAnew(self);
    return true;
  }

  /**
   * Walks to the lead and looks around there (told of no way to look, a shot heard or a hit, about
   * the way it faced, G-2066); the search running out sends it back to its post.
   */
  Investigate = (): State => {
    const { self, ctx } = this;
    const lead = self?.ai.lastKnown;
    if (!self || !ctx || !lead) return State.FAILED;
    if (this.eyesOnHer(self)) return State.SUCCEEDED;
    // One that keeps to its floor (G-929) looks round towards a lead off it where it stands, and no further.
    if (self.ai.keepsFloor && (self.ai.search ?? 0) <= 0 && Math.abs(lead.y - self.position.y) >= LEVEL_GAP) self.ai.search = SEARCH_SECONDS;
    if ((self.ai.search ?? 0) > 0) {
      self.velocity = { x: 0, y: 0, z: 0 };
      if (looksOnTheSpot(self)) {
        sweepOnTheSpot(self, this.searched);
        return State.SUCCEEDED;
      }
      // Looks around, centred on the way it came (from its post towards the lead).
      const home = self.ai.home;
      const base = Math.atan2(lead.x - home.x, lead.z - home.z);
      const yaw = base + SEARCH_SWEEP * Math.sin((2 * Math.PI * ctx.tick * ctx.dt) / SEARCH_PERIOD);
      // Come from having its eyes on her it turns back to the sweep (slower than it can turn), not in one step.
      if ((self.ai.search ?? 0) < SEARCH_SECONDS) turnTowards({ self, ctx, timeScale: 1 }, yaw);
      else self.yaw = yaw;
      return State.SUCCEEDED;
    }
    this.walk.pursueTo(lead);
    if (this.walk.nowhere) gotNowhere(self.ai, ctx.dt * this.timeScale);
    // It turns the way it walks (ADR-0069): it goes to look, not backwards with its eyes on its post.
    const v = self.velocity;
    if (Math.hypot(v.x, v.z) > 1e-6) faceTowards(this, { position: { x: self.position.x + v.x, y: self.position.y, z: self.position.z + v.z } });
    return State.SUCCEEDED;
  };

  SeesPlayer = (): boolean => this.seen.visible;
  PlayerAlive = (): boolean => this.seen.player !== null;
  IsAlerted = (): boolean => this.self?.ai.alerted ?? false;
  PlayerInAttackRange = (): boolean => {
    const { self, seen } = this;
    if (!self || !seen.player || seen.distance > self.ai.attackRange) return false;
    // A blade does not reach a floor above or below.
    return !self.combatant?.stats?.melee || Math.abs(seen.player.position.y - self.position.y) <= MELEE_REACH_Y;
  };
  /**
   * Nothing between its eye and the player's chest that stops a shot (ADR-0077): seen through a
   * fence, the player behind it is not a target yet, and the ganger goes round instead of firing
   * into the bars (G-610).
   */
  HasClearShot = (): boolean => {
    const { ctx, self, seen } = this;
    return !!ctx && !!self && !!seen.player && clearShot(ctx.world, eyeOf(self), chestOf(seen.player));
  };
  HasVictim = (): boolean => this.target.victim !== null;
  VictimInAttackRange = (): boolean => !!this.self && this.target.visible && this.target.distance <= this.self.ai.attackRange;

  /** Holds a cover point (ADR-0089 stage 7a) while the player lives. */
  HoldsCover = (): boolean => !!this.self && !!this.seen.player && holdsCover(this.self);
  FightFromCover = (): State => (this.seen.player ? fightFromCover(this, this.walk, this.seen.player) : State.FAILED);

  /** Fires at her; nearer than its weapon's band it steps back as it fires (ADR-0089 stage 2). */
  ShootAtPlayer = (): State => {
    const { self, seen } = this;
    if (!seen.player) return State.FAILED;
    // A cover point in reach first (ADR-0089 stage 7a): it walks there this step.
    if (seekCover(this, seen.player)) return this.FightFromCover();
    const loaded = self?.combatant?.loaded ?? 0;
    const keepOff = self?.ai.keepOff;
    // A gunner fighting the player holds its weapon's band, fires in bursts and only with an
    // attack token (ADR-0089): too near, it steps back; in the band, it steps aside, or without
    // a token round her off the others' line. One shooting a victim does none of it.
    const gunner = !!self && !!this.ctx && keepOff !== undefined && !self.combatant?.stats?.melee;
    const fires = !gunner || takeToken(this.ctx!, self!, seen.player.position);
    const state = attack(this, seen.player, fires);
    // A blow of its fists under way, its gun empty (ADR-0125 stage 4a): it stands through it.
    const punching = !!self && punchesBareHanded(self) && self.melee?.phase !== "idle";
    if (gunner && self && this.ctx && keepOff !== undefined && !punching) {
      if ((self.combatant?.loaded ?? 0) < loaded) burstShot(this.ctx, self);
      const reloading = (self.combatant?.reloading ?? 0) > 0;
      if (reloading && !this.wasReloading) this.bark("reload");
      this.wasReloading = reloading;
      const strode = self.ai.tactic?.stride ?? 0;
      if (seen.distance < keepOff) this.walk.backOff(seen.player.position);
      else if (fires) sidestep(this, this.walk, seen.player.position);
      else {
        spreadOut(this, this.walk, seen.player.position);
        if (strode <= 0 && (self.ai.tactic?.stride ?? 0) > 0) this.bark("flank");
      }
    }
    return state;
  };

  ShootAtVictim = (): State => (this.target.victim ? attack(this, this.target.victim) : State.FAILED);

  /**
   * Goes for its victim as for the player: up the stairs or the escalators when it is on another
   * floor (ADR-0093 O3: Oyaji's shop went up to the food hall on Alchemia's P3; on the hall's floor,
   * the street's level, a walk on this floor reached it).
   */
  ChaseVictim = (): State => {
    const { self, target } = this;
    if (!self || !target.victim) return State.FAILED;
    this.walk.pursueTo(target.victim.position);
    faceTowards(this, target.victim);
    return State.SUCCEEDED;
  };

  /**
   * Goes after the player while it sees them (or just lost them), after the last known position
   * once the trail is cold (ADR-0029).
   */
  ChasePlayer = (): State => {
    const { self, seen } = this;
    if (!self || !seen.player) return State.FAILED;
    const tracking = seen.visible || (self.ai.lost ?? 0) <= TRACK_GRACE || !self.ai.lastKnown;
    // Out of its reach or out of its sight a moment, a gunner takes a cover point in its band from her (ADR-0089 stage 7a).
    if (tracking && seekCover(this, seen.player)) return this.FightFromCover();
    if (this.taunt.step(this, seen)) return State.SUCCEEDED;
    const goal = tracking ? seen.player.position : (self.ai.lastKnown ?? seen.player.position);
    this.walk.pursueTo(goal);
    if (tracking) faceTowards(this, seen.player);
    return State.SUCCEEDED;
  };

  /** A friendly ganger that is not provoked stops and keeps an eye on the player. */
  WatchPlayer = (): State => {
    const { ctx, self, seen } = this;
    if (!ctx || !self || !seen.player) return State.FAILED;
    // A patrol car's crew walks on to its post or its door meanwhile (ADR-0116 stage 5b2): stopped where it first saw her, it never got back in.
    if (onCallCrew(ctx.session.police, self) && Math.hypot(self.ai.home.x - self.position.x, self.ai.home.z - self.position.z) > 0.3) this.walk.walkTo(self.ai.home);
    else {
      self.velocity = { x: 0, y: 0, z: 0 };
      faceTowards(this, seen.player);
    }
    if (!this.warned) {
      this.warned = true;
      ctx.bus.emit("NpcReacted", { entityId: self.id, faction: self.faction ?? "hebi", reaction: "warn" });
    }
    return State.SUCCEEDED;
  };

  /** At its post with nothing left to look at: back to the way it faced before it looked around (G-2079). */
  private turnBack(self: Ganger): void {
    const yaw = keptFacing(self);
    if (yaw === null) return;
    turnTowards(this, yaw);
    if (Math.cos(self.yaw - yaw) > 1 - 1e-12) self.ai.lost = 0;
  }

  /**
   * Holds its post, or walks its daily plan (a night patrol) when it has one. A guard on watch
   * looks around its post. One that half saw something stops and turns towards it instead
   * (ADR-0069), so it is no longer unaware of her; out of its sight it keeps looking the way it
   * saw her last, not after her through the wall (G-294).
   */
  HoldPosition = (): State => {
    const { self, ctx } = this;
    if (!self) return State.FAILED;
    if ((self.ai.suspicion ?? 0) > 0 && this.seen.player) {
      self.velocity = { x: 0, y: 0, z: 0 };
      if (this.seen.glimpsed) faceTowards(this, this.seen.player);
      return State.SUCCEEDED;
    }
    const pose = self.schedule?.pose ?? (self.ai.route && ctx ? routePose(self.ai.route, ctx.tick * ctx.dt) : null);
    if (pose && ctx) {
      // Off its route (after a chase or a search) it walks back round the walls first.
      const off = Math.hypot(pose.position.x - self.position.x, pose.position.z - self.position.z);
      if (self.ai.route && off > ROUTE_REJOIN) this.walk.walkTo(pose.position);
      else followSchedule(self, pose, GANGER_SPEED, ctx.dt * this.timeScale);
      return State.SUCCEEDED;
    }
    const d = Math.hypot(self.ai.home.x - self.position.x, self.ai.home.z - self.position.z);
    if (d > 0.3) this.walk.walkTo(self.ai.home);
    else {
      self.velocity = { x: 0, y: 0, z: 0 };
      this.turnBack(self);
    }
    const watch = self.ai.watch;
    if (watch && ctx && d <= 0.3) self.yaw = watch.yaw + WATCH_SWEEP * Math.sin((2 * Math.PI * ctx.tick * ctx.dt) / (watch.period ?? WATCH_PERIOD) + watch.phase);
    return State.SUCCEEDED;
  };
}

/** AwarenessChanged when the state changes or the level moves by `AWARENESS_STEP` (no spam every tick). */
const report = (ctx: SimContext, g: Ganger, agent: GangerAgent): void => {
  const now = awarenessOf(g.ai);
  const last = agent.reported;
  if (now.state === last.state && Math.abs(now.level - last.level) < AWARENESS_STEP && !(now.level === 0 && last.level > 0)) return;
  agent.reported = now;
  ctx.bus.emit("AwarenessChanged", { observerId: g.id, state: now.state, level: now.level, lastKnown: g.ai.lastKnown ? { ...g.ai.lastKnown } : null });
};

interface Brain {
  readonly tree: BehaviourTree;
  readonly agent: GangerAgent;
}

/** The ganger's tree and blackboard, created on first sight. */
const brainOf = (trees: Map<EntityId, Brain>, { id, ai }: Ganger): Brain => {
  let brain = trees.get(id);
  if (!brain) {
    const agent = new GangerAgent(ai.alerted);
    brain = { agent, tree: new BehaviourTree(GANGER_TREE, agent as unknown as Agent) };
    trees.set(id, brain);
  }
  return brain;
};

/**
 * Runs the tree on what the ganger perceives. Off balance or committed to a swing, it stands
 * where it is and the tree waits.
 */
const think = (ctx: SimContext, g: Ganger, { tree, agent }: Brain, seen: Perception, target: VictimPerception, timeScale: number): void => {
  agent.ctx = ctx;
  agent.self = g;
  agent.seen = seen;
  agent.target = target;
  agent.timeScale = timeScale;
  agent.taunt.follow(g);
  if (g.combatant) g.combatant.engaged = false;
  const m = g.melee;
  if (offBalance(m)) {
    const knock = knockbackVelocity(g);
    g.velocity = { x: knock.x, y: 0, z: knock.z };
    if (g.combatant) g.combatant.engaged = m.stagger === 0;
    // Looking around on the spot waits with the tree: swept no further, its seconds are given back (G-2069).
    if (looksOnTheSpot(g)) g.ai.search = (g.ai.search ?? 0) + agent.searched;
    agent.walk.walking = false;
    agent.walk.checkProgress();
    return;
  }
  agent.walk.walking = false;
  agent.walk.goal = null;
  agent.walk.homeward = false;
  easeCover(ctx, g, timeScale);
  tree.step();
  // Paralysed by `cripple_movement` (ADR-0029): it turns and shoots, but does not walk.
  if ((g.hackFx?.crippled ?? 0) > 0) g.velocity = { x: 0, y: 0, z: 0 };
  agent.walk.checkProgress();
  report(ctx, g, agent);
};

/**
 * Drives every ganger through its behaviour tree. One tree per entity, created lazily.
 * Hebi's stance decides what seeing the player means: hostile and neutral gangers attack on
 * sight (hostile ones from further away), friendly ones only watch until provoked. A ganger
 * sent after an NPC (`ai.victim`) goes for it whatever the stance, and fights the player only
 * when alerted with the player in sight and range.
 */
export const createGangerAiSystem = (): System => {
  const trees = new Map<EntityId, Brain>();
  return {
    name: "ganger-ai",
    run(ctx) {
      const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
      const alive = new Set<EntityId>();
      const timeScale = worldTimeScale(ctx);
      const { reputation, heat } = ctx.state.domain;
      forgetDeadVictims(ctx);
      const victims = victimsOf(ctx);
      // Her steps this step (ADR-0069): heard before anyone looks.
      if (player) hearNoise(ctx, player.position, footstepNoise(player));
      advanceChasePlans(ctx);
      for (const g of inCreationOrder(ctx.world.with("ai", "velocity"))) {
        alive.add(g.id);
        // Knocked out or held in a takedown (ADR-0065), or a patrol car's crew in its clip at the door (ADR-0116 stage 5b2): it sees, hears and does nothing.
        if (incapacitated(ctx, g) || atCarDoor(ctx.session.police, g)) {
          g.velocity = { x: 0, y: 0, z: 0 };
          g.ai.sees = false;
          continue;
        }
        const brain = brainOf(trees, g);
        const seen = perceivePlayer(ctx, g, player, { reputation, heat }, timeScale);
        brain.agent.searched = track(ctx, g, player, seen.visible, ctx.dt * timeScale);
        const victim = g.ai.victim ? (victims.get(g.ai.victim) ?? null) : null;
        think(ctx, g, brain, seen, victim ? perceiveVictim(ctx, g, victim) : NO_VICTIM, timeScale);
      }
      for (const id of [...trees.keys()]) if (!alive.has(id)) trees.delete(id);
    },
  };
};
