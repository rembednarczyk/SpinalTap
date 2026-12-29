import { type CorpseDeath, ENEMY_TYPES, type KillContext, LOOT_TABLES, type LootGrade, type LootLine, SECOND_HEART_COOLDOWN, contractKind, downFlag, hasFlag, isInstanceDefId, killXp, killedFlag, rollLootFor, secondHeartShare, takeHandWeapon } from "@seki/core";
import { deriveRandom } from "../rng/derive-random";
import type { Entity } from "../world/components";
import type { System } from "../world/context";
import { applyReputationCause, clearContract, dropLoot, lowerFlag, raiseFlag } from "../world/domain-ops";
import { type Body, corpseOf, freshDowned } from "../world/bodies";
import { groundOf } from "../world/ground";
import { inCreationOrder } from "../world/ordering";
import { grantXp, noteFight } from "../world/progression-ops";
import { disturb, isContractTarget, noteTally, offend } from "../world/street";
import { contractTargetKey } from "../world/neutralize";
import { sceneKeyOf } from "../world/street-scenes";
import { solidIndexOf } from "../world/solid-index";
import { groundAt } from "./movement-system";
import { perksOf } from "./perk-system";

/** A body is noticed this far (ADR-0029). */
export const BODY_NOISE = 12;

export const deadFlag = (key: string): string => `dead:${key}`;

/** An enemy whose bag the player already got when she knocked it out (G-918): none again at its death. */
export const lootedFlag = (key: string): string => `looted:${key}`;

type Ctx = Parameters<System["run"]>[0];

/**
 * An enemy's bag, rolled once at death from its own stream (seed + key), so it does not
 * depend on anything that happened before and the main stream is untouched. Levels and traits
 * (ADR-0059) come from a second stream of their own (key + ":grade"), so what the first one
 * draws stays as it was. The pieces are of the enemy's level ±1 by its district's band, kept
 * within the player's ±2; one never graded (none in the game) counts as of the player's level.
 * The table leans towards the player's style (ADR-0059, stage 6); the bag of an enemy she
 * defeated counts towards her bad luck, and lifts a piece to rare when that has run long enough.
 * A dead one's loot stays in its body (`body`, its key, ADR-0119 E3), searched there.
 */
export const dropEnemyLoot = (ctx: Ctx, e: Entity, hers: boolean, at = e.position, death = false, body?: string): LootLine | null => {
  if (!e.enemy || !e.key) return null;
  // Knocked out by her first, it left its bag then (G-918), its weapon in it: one bag an enemy and
  // no second weapon on the ground (ADR-0119 E3), and the mark goes with it. So a save from before v61.
  if (hasFlag(ctx.state.domain.flags, lootedFlag(e.key))) {
    lowerFlag(ctx, lootedFlag(e.key));
    return null;
  }
  const key = `loot:${e.key}`;
  const progression = ctx.state.domain.progression;
  const player = progression.level;
  const grade: LootGrade = { source: e.enemy.level ?? player, player, rng: deriveRandom(ctx.seed, `${key}:grade`) };
  const luck = hers ? { style: progression.style, pity: progression.unlucky } : { style: progression.style };
  const rolled = rollLootFor(LOOT_TABLES[ENEMY_TYPES[e.enemy.type].loot], deriveRandom(ctx.seed, key), grade, luck);
  if (rolled.pity !== undefined && rolled.pity !== progression.unlucky) ctx.state.domain = { ...ctx.state.domain, progression: { ...progression, unlucky: rolled.pity } };
  // At its death the weapon in its hand falls beside it, out of the bag (ADR-0119 E3); a knocked-out
  // one's bag keeps every piece rolled (G-918: knocking out is worth as much as killing).
  // The fists are never an item (ADR-0125 4a): a thug's bare hands leave nothing beside the body.
  const weapon = e.combatant?.weapon;
  if (!death || !weapon || !isInstanceDefId(weapon)) {
    dropLoot(ctx, key, at, rolled.lines, undefined, body);
    return null;
  }
  const split = takeHandWeapon(rolled.lines, weapon, { ...grade, rng: deriveRandom(ctx.seed, `${key}:hand`) });
  dropLoot(ctx, key, at, split.bag, undefined, body);
  return split.weapon;
};

/** How far beside the body the weapon it let fall lies (m), across the way she saw it die. */
export const WEAPON_BESIDE_BODY = 0.6;

/**
 * The weapon in a dead enemy's hand falls beside its body (ADR-0119 E3, the user 13.12): a
 * container of its own ("weapon:<key>"), picked up like a bag, for as long as one. `piece` is
 * the one its bag gave up at its death (`dropEnemyLoot`); none after a knock-out, whose bag holds
 * it. To its side, across the way she saw it die, so not under the body it is searched on; killed in
 * the air, on the floor under that spot, as the body falls to its own (G-2195).
 */
export const dropHandWeapon = (ctx: Ctx, e: Entity, piece: LootLine | null, from: Entity["position"]): void => {
  if (!piece || !e.key) return;
  const dx = e.position.x - from.x;
  const dz = e.position.z - from.z;
  const d = Math.hypot(dx, dz) || 1;
  const [x, z] = [e.position.x - (dz / d) * WEAPON_BESIDE_BODY, e.position.z + (dx / d) * WEAPON_BESIDE_BODY];
  const y = e.fall === undefined ? e.position.y : groundAt(solidIndexOf(ctx.world).collidersNear(x, z, x, z), groundOf(ctx.world), x, z, e.position.y);
  const at = { x, y, z };
  dropLoot(ctx, `weapon:${e.key}`, at, [piece], "weapon");
};

/**
 * Was it not fighting her (ADR-0029)? A body knocked out with no fight (ADR-0065) is saved with
 * that, `wronged` is not: after a load its killing is the murder it is in a game played through (G-334).
 */
const wronged = (e: Entity): boolean => !!e.wronged || (!!e.downed && !e.downed.fought);

/** How the street sees this death (ADR-0070): from behind, of the heat's people, of a job's crew. */
const killContext = (ctx: Ctx, e: Entity): KillContext => ({
  wronged: wronged(e),
  security: !!e.security,
  crew: isContractTarget(ctx, e) || (ctx.session.street2.micro?.attackers.includes(e.id) ?? false),
});

/**
 * An elimination or a protection is won once each of its targets is out: dead, and a mark of an
 * elimination also knocked out (`down:<key>`, decision of 13.12). A protection wave knocked out
 * still counts as standing: it is beaten only dead. Each target is one flag check, so one knocked
 * out and then killed or hidden is still one target. After a death, and after a knock-out.
 */
export const checkContractCleared = (ctx: Ctx): void => {
  const contract = ctx.state.domain.contracts.active;
  if (contract?.status !== "active") return;
  // Only eliminations and protection waves are won by killing; stash guards are optional.
  const kind = contractKind(contract);
  if (kind !== "eliminate" && kind !== "protect") return;
  // Judged by flags, not by the world: targets asleep in an unloaded chunk are still alive.
  const flags = ctx.state.domain.flags;
  const out = (key: string): boolean => flags.includes(deadFlag(key)) || (kind === "eliminate" && flags.includes(downFlag(key)));
  for (let i = 0; i < contract.targets; i++) if (!out(contractTargetKey(contract.id, i))) return;
  clearContract(ctx);
};

/**
 * Second Heart (ADR-0059): a blow that would kill the player leaves her a share of her health
 * instead, once per SECOND_HEART_COOLDOWN seconds. True when it saved her.
 */
const secondHeart = (ctx: Ctx, player: Entity): boolean => {
  const share = secondHeartShare(ctx.state.domain.progression.perks);
  if (share <= 0 || !player.health) return false;
  const s = perksOf(player);
  if (s.secondHeart > 0) return false;
  player.health = { ...player.health, current: Math.max(1, Math.round(player.health.max * share)) };
  s.secondHeart = SECOND_HEART_COOLDOWN;
  return true;
};

/** A character of the street (ADR-0119 §1: one drawn as an enemy or an NPC), not a prop with health. */
const isCharacter = (e: Entity): boolean => e.view?.kind === "enemy" || e.view?.kind === "npc";

/**
 * What is left of `e` (ADR-0119 E1): the corpse of every character's death, with its cause, tick
 * and killer. One knocked out first keeps its body as it was (found, reported); any other gets a
 * fresh one, with where she stood when it died (else where it fell) and whether it fought her.
 */
const corpseFor = (ctx: Ctx, e: Entity, player: Entity | undefined, byPlayer: boolean): Body => {
  const death: CorpseDeath = { cause: e.lastHitCause ?? "unknown", tick: ctx.tick, byPlayer };
  return corpseOf(e, e.downed ?? freshDowned(player?.position ?? e.position, !wronged(e), true), death);
};

/**
 * Turns killed NPCs into corpses (recording it in flags and, when the player did it, in their
 * faction's standing; an enemy leaves its bag whoever killed it) and ends the run when the player
 * flatlines. Every character's death leaves its body lying with the same id (ADR-0119 E1; before
 * it only a takedown's or one killed while knocked out, ADR-0065); `corpseSystem` clears them away.
 */
export const deathSystem: System = {
  name: "death",
  run(ctx) {
    const dead: Entity[] = [];
    for (const e of inCreationOrder(ctx.world.with("health"))) if (e.health.current <= 0) dead.push(e);
    const player = ctx.world.with("player").first;
    const playerId = player?.id;
    for (const e of dead) {
      if (e.player) {
        if (!ctx.session.gameOver && secondHeart(ctx, e)) continue;
        if (!ctx.session.gameOver) {
          ctx.session.gameOver = true;
          ctx.bus.emit("PlayerDied", { entityId: e.id });
        }
        continue;
      }
      const key = e.key ?? sceneKeyOf(ctx, e);
      if (key) {
        raiseFlag(ctx, deadFlag(key));
        // Held down and now dead (killed, hidden away): `dead:` alone stands for it, one neutralization.
        lowerFlag(ctx, downFlag(key));
      }
      const byPlayer = playerId !== undefined && e.lastHitBy === playerId;
      // A character's body stays (ADR-0119), and so one knocked out first (ADR-0065); one stowed
      // knocked out (ADR-0119 E4) died out of the world, so none.
      const corpse = (e.downed || isCharacter(e)) && !e.downed?.hidden ? corpseFor(ctx, e, player, byPlayer) : null;
      // Killing someone who was not fighting is a murder once someone sees it (ADR-0029). The body
      // left lying (below) is that murder's: once reported, it brings no second report.
      // Struck dead by her car, a patrol car's crew sees it too (ADR-0116 stage 8c).
      if (byPlayer && wronged(e)) offend(ctx, "murder", e.position, corpse ? e.id : undefined, e.id, e.lastHitCause === "struck" ? { atWheel: true } : undefined);
      if (byPlayer && !isContractTarget(ctx, e)) noteTally(ctx, (t) => ({ ...t, extraKills: t.extraKills + 1 }));
      disturb(ctx, "body", e.position, BODY_NOISE, e.id);
      if (e.tag) raiseFlag(ctx, killedFlag(e.tag));
      // A death not hers (Hebi shooting Oyaji, a car she does not drive), nor one of nobody's doing (G-1969), is not held against her.
      if (byPlayer && e.faction) applyReputationCause(ctx, { type: "member-killed", faction: e.faction, how: killContext(ctx, e) });
      // A fight of her style (ADR-0059): what dealt the last blow, unless hacked or knocked out first.
      if (byPlayer && e.enemy && e.lastHitStyle) noteFight(ctx, e, e.lastHitStyle);
      // Its loot in its body, searched there (ADR-0119 E3); with no body left, a bag where it died.
      const piece = dropEnemyLoot(ctx, e, byPlayer, e.position, true, corpse && e.key ? e.key : undefined);
      dropHandWeapon(ctx, e, piece, corpse?.downed.playerAt ?? player?.position ?? e.position);
      // An enemy the player took down (ADR-0059), by its level against hers.
      if (byPlayer && e.enemy) {
        const level = ctx.state.domain.progression.level;
        grantXp(ctx, killXp(e.enemy.type, e.enemy.level ?? level, level), "kill");
      }
      ctx.bus.emit("EntityKilled", { entityId: e.id, tag: e.tag ?? null, ...(e.lastHitBy === undefined ? {} : { killerId: e.lastHitBy }) });
      ctx.world.remove(e);
      // Its body stays to be found, carried, hidden (ADR-0065, ADR-0119).
      if (corpse) ctx.world.add(corpse);
    }
    if (dead.length > 0) checkContractCleared(ctx);
  },
};
