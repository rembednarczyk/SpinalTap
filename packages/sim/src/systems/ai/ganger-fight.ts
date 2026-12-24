import { State } from "mistreevous";
import { type MeleeProfile, angleTo, normalize, strikeOf, sub } from "@seki/core";
import type { Entity } from "../../world/components";
import { FIST_REACH, NPC_FISTS, punchesBareHanded } from "../../world/bare-fists";
import { chestOf, eyeOf } from "../../world/hitscan";
import { readyToFire } from "../../world/player-weapon";
import { NPC_CRIT, fireShot, npcSpreadOf } from "../combat-system";
import { startSwing } from "../melee-system";
import { holdsFire } from "./fire-discipline";
import type { GangerBinding } from "./ganger-walk";

/* How a ganger turns to and attacks whoever it fights: a gun burst or a melee swing (ADR-0019). */

/** Pause after a melee swing's recovery before the next one, plus up to `MELEE_REST_JITTER`. */
export const MELEE_REST = 0.45;
const MELEE_REST_JITTER = 0.4;
const TURN_RATE = 6;
/** A melee fighter reaches no higher or lower than this (a brawler under the footbridge cannot hit it). */
export const MELEE_REACH_Y = 1.2;

/** Turns the ganger towards the target (or a point), no faster than its turn rate. */
export const faceTowards = (at: GangerBinding, { position }: Pick<Entity, "position">): void => {
  if (at.self) turnTowards(at, Math.atan2(position.x - at.self.position.x, position.z - at.self.position.z));
};

/** Turns towards `desired` (rad), the short way, at most `TURN_RATE`. */
export const turnTowards = ({ self, ctx, timeScale }: GangerBinding, desired: number): void => {
  if (!self || !ctx) return;
  let delta = (desired - self.yaw) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  const maxTurn = TURN_RATE * ctx.dt * timeScale;
  self.yaw += Math.max(-maxTurn, Math.min(maxTurn, delta));
};

/**
 * Starts the NPC's next swing of `profile` (the first two of the combo in turn) and rests after it.
 * A fist fighter kicks the player who stands in her guard (ADR-0125 4b1): the same blow as hers.
 */
const swing = (at: GangerBinding, profile: MeleeProfile, target: Entity): void => {
  const { ctx, self } = at;
  const m = self?.melee;
  const c = self?.combatant;
  if (!ctx || !self || !m || !c) return;
  // Alternate the first two swings of the combo, so the blows read differently.
  const strike = (m.strike + 1) % Math.min(2, profile.combo.length);
  const move = profile.kick && target.player && target.melee?.guard ? "kick" : undefined;
  startSwing(ctx, self.id, m, profile, strike, profile.npcWindup, move);
  c.cooldown = profile.npcWindup + strikeOf(profile, strike, move).recovery + MELEE_REST + ctx.rng.next() * MELEE_REST_JITTER;
};

/** Faces `target` well inside the arc of `profile` (the swing's telegraph starts only then). */
const facesTarget = (self: Entity, target: Entity, profile: MeleeProfile): boolean =>
  Math.abs(angleTo({ x: self.position.x, z: self.position.z, yaw: self.yaw }, target.position.x, target.position.z)) <= profile.arc * 0.5;

/** Is the player within the fists' reach of `self`, on its level? */
const withinFists = (self: Entity, target: Entity): boolean =>
  Math.hypot(target.position.x - self.position.x, target.position.z - self.position.z) <= FIST_REACH && Math.abs(target.position.y - self.position.y) <= MELEE_REACH_Y;

/**
 * A gunner whose magazine ran dry punches the player within its fists' reach (ADR-0125 stage 4a),
 * with the same blow as hers (`melee-system`): the punch cuts the reload short, which starts again
 * once the blow is over. True while it brawls: a blow under way, or her in reach.
 */
export const punchBareHanded = (at: GangerBinding, target: Entity): boolean => {
  const { self } = at;
  const c = self?.combatant;
  const m = self?.melee;
  const fists = NPC_FISTS.melee;
  if (!self || !c || !m || !fists || !target.player || !punchesBareHanded(self)) return false;
  const busy = m.phase !== "idle";
  if (!busy && !withinFists(self, target)) return false;
  // It stands through the blow, facing her.
  self.velocity = { x: 0, y: 0, z: 0 };
  faceTowards(at, target);
  c.engaged = true;
  if (!busy && m.stagger === 0 && c.cooldown <= 0 && !c.holstered && c.drawing <= 0 && facesTarget(self, target, fists)) {
    c.reloading = 0;
    swing(at, fists, target);
  }
  return true;
};

/**
 * Stands, faces the target and swings or fires once ready; `fire` false holds a gun's fire (no attack token, ADR-0089),
 * as Tessen's guard holds it with one of theirs or a civilian on the line (`holdsFire`, G-1531).
 */
export const attack = (at: GangerBinding, target: Entity, fire = true): State => {
  const { ctx, self } = at;
  if (!ctx || !self) return State.FAILED;
  // Its gun empty and her within its fists' reach: a punch instead (ADR-0125 stage 4a).
  if (punchBareHanded(at, target)) return State.SUCCEEDED;
  self.velocity = { x: 0, y: 0, z: 0 };
  faceTowards(at, target);
  const combatant = self.combatant;
  if (combatant) combatant.engaged = true;
  const melee = combatant?.stats?.melee;
  if (melee && combatant && self.melee) {
    // Swing once it faces the target well inside the arc; the windup telegraphs the blow.
    const m = self.melee;
    if (m.phase === "idle" && m.stagger === 0 && facesTarget(self, target, melee) && readyToFire(combatant, combatant.loaded)) swing(at, melee, target);
    return State.SUCCEEDED;
  }
  if (fire && combatant && readyToFire(combatant, combatant.loaded)) {
    const origin = eyeOf(self);
    const chest = chestOf(target);
    if (holdsFire(ctx.world, self, target.id, origin, chest)) return State.SUCCEEDED;
    const dir = normalize(sub(chest, origin));
    fireShot(ctx, { shooter: self, origin, dir, spread: npcSpreadOf(ctx, self), ...NPC_CRIT }, ctx.rng);
    // Stagger the next burst so the two gangers do not fire in lockstep.
    combatant.cooldown += ctx.rng.next() * 0.5;
  }
  return State.SUCCEEDED;
};
