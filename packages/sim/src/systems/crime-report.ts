import {
  CRIME_HEAT,
  type CrimeKind,
  type EntityId,
  type FactionId,
  type HeatState,
  HEAT_SEARCH_SECONDS,
  INTIMIDATED_SECONDS,
  type Vec3,
  type WitnessChannel,
  reportCrime,
} from "@seki/core";
import type { Entity, WitnessCall } from "../world/components";
import type { SimContext } from "../world/context";
import { breakInReported } from "../world/vehicle/break-in";
import { inCreationOrder } from "../world/ordering";
import { noteAlarm } from "../world/street";
import { applyReputationCause, raiseFlag } from "../world/domain-ops";
import { FIRED_FLAG, tessenOn } from "../world/police-chase";
import { incapacitated } from "../world/takedown";
import { scare } from "./ai/civilian-ai-system";
import { aimedAt } from "./civilian-witness";
import { tipOff } from "./gang-witness";

/*
 * A crime reaching the security (ADR-0029; out of `crime-system.ts`, G-1397): the report and its heat, what it costs the
 * street, and the civilians' calls that make it. Who saw what is `crime-system.ts`'s.
 */

/** The security of a reported crime's district this close to it comes to look. */
export const REPORT_LEAD_RADIUS = 50;
/**
 * Whose security a place belongs to: Tessen's in every district (ADR-0116 question 3, user's
 * decision 13.12). The Hebi stay a gang with territories (ADR-0091) and answer no witness's call.
 */
export const securityAt = (_ctx: SimContext, _at: Vec3): FactionId => "tessen";

export const setHeat = (ctx: SimContext, heat: HeatState, force = false): void => {
  const before = ctx.state.domain.heat;
  if (heat === before && !force) return;
  ctx.state.domain = { ...ctx.state.domain, heat };
  if (force || heat.level !== before.level || heat.searching !== before.searching) {
    ctx.bus.emit("HeatChanged", {
      level: heat.level,
      previous: before.level,
      searching: heat.searching,
      lastKnown: heat.lastKnown ? { ...heat.lastKnown } : null,
      searchLeft: heat.searchLeft,
      ...(heat.faction ? { faction: heat.faction } : {}),
    });
  }
};

/** A crime reached the security: CrimeReported, the heat, and its people nearby go to look. */
export const report = (
  ctx: SimContext,
  crime: CrimeKind,
  channel: WitnessChannel,
  witnessId: EntityId,
  offenderId: EntityId,
  at: Vec3,
  victim?: EntityId,
  car: { readonly followsBreakIn?: true; readonly brokenCar?: EntityId } = {},
): void => {
  ctx.bus.emit("CrimeReported", { crime, channel, witnessId, offenderId, at: { ...at } });
  chargeStreet(ctx, crime, victim);
  const faction = securityAt(ctx, at);
  const before = ctx.state.domain.heat;
  const next = reportCrime(before, crime, faction, at);
  // The theft of a car she broke into carries the break-in on (ADR-0116 stage 8d2): no higher than a theft alone brings it.
  const held = !!car.followsBreakIn && before.level >= CRIME_HEAT[crime] && next.level > before.level;
  setHeat(ctx, held ? { ...next, level: before.level, searchLeft: HEAT_SEARCH_SECONDS[before.level], cooldown: before.cooldown } : next, true);
  // A car's break-in reported: its theft later carries it on (stage 8d2).
  if (crime === "carBreakIn" && car.brokenCar !== undefined) breakInReported(ctx, car.brokenCar);
  noteAlarm(ctx);
  // Her shot reported to Tessen (a witness calls some seconds after it): she fired, its cars may fire back (ADR-0116 stage 6c2).
  if ((crime === "gunfire" || crime === "driveBy") && tessenOn(ctx.state.domain.heat)) raiseFlag(ctx, FIRED_FLAG);
  const hunting = ctx.state.domain.heat.faction;
  if (hunting) sendSecurity(ctx, hunting, at);
};

/**
 * What a report costs the street (ADR-0070): one per incident (ADR-0029). Each reported assault
 * costs its own; the murder of a victim whose assaults were reported costs only the rest of a
 * murder (at most down to nothing), and its victim's account is then settled: the calls still
 * phoning in its assaults are dropped, as when its corpse is found (G-455).
 */
const chargeStreet = (ctx: SimContext, crime: CrimeKind, victim: EntityId | undefined): void => {
  const charged = ctx.session.street.charged;
  const before = victim === undefined ? 0 : (charged.get(victim) ?? 0);
  const civilians = ctx.state.domain.reputation.civilians;
  applyReputationCause(ctx, { type: "crime-reported", crime, charged: before });
  if (victim === undefined) return;
  if (crime === "murder") {
    charged.delete(victim);
    dropVictimCalls(ctx, victim);
  } else charged.set(victim, before + ctx.state.domain.reputation.civilians - civilians);
};

/** The security of `faction` within `REPORT_LEAD_RADIUS` of `at` goes to look there. */
export const sendSecurity = (ctx: SimContext, faction: FactionId, at: Vec3): void => {
  tipOff(ctx, faction, at, REPORT_LEAD_RADIUS, at);
};

/**
 * The takedown of someone knocked out has reached the security (ADR-0065): its body brings no
 * second call. A corpse is its murder's (G-334, G-447): an assault's report (the knock-out of one
 * finished later, a lethal takedown phoned in by a bystander) leaves it to be found.
 */
export const bodyReported = (ctx: SimContext, crime: CrimeKind, body: EntityId | undefined): void => {
  if (body === undefined) return;
  for (const b of ctx.world.with("downed")) if (b.id === body && (crime === "murder" || !b.downed.dead)) b.downed.reported = true;
};

/** The body was reported by whoever found it (ADR-0065): the calls about its takedown are not needed. */
export const dropBodyCalls = (ctx: SimContext, body: EntityId): void => {
  for (const c of ctx.world.with("civilian")) if (c.civilian.crowd?.call?.body === body) c.civilian.crowd.call = null;
};

/** Cancels the calls about deeds done to `victim`, its murder reported (G-455). */
const dropVictimCalls = (ctx: SimContext, victim: EntityId): void => {
  for (const c of ctx.world.with("civilian")) {
    const mind = c.civilian.crowd;
    if (mind?.call && (mind.call.victim === victim || mind.call.body === victim)) mind.call = null;
  }
};

/** Cancels the other calls about an incident that has just been reported. */
const dropCalls = (ctx: SimContext, incident: number): void => {
  for (const c of ctx.world.with("civilian")) if (c.civilian.crowd?.call?.incident === incident) c.civilian.crowd.call = null;
};
/** Calls in progress: cut off by the player's aim or a knock-out, through after WITNESS_CALL_SECONDS. */
export const runCalls = (ctx: SimContext, player: Entity | null, dt: number): void => {
  for (const c of inCreationOrder(ctx.world.with("civilian"))) {
    const mind = c.civilian.crowd;
    // Knocked out mid-call (ADR-0065): the phone goes quiet. Held in a takedown it waits on how
    // the hold ends: out cold it is cut off, broken free it carries on (G-141).
    if (incapacitated(ctx, c)) {
      if (c.unconscious && mind?.call) mind.call = null;
      continue;
    }
    // Only someone already shaken (a call, a scare) is scared off the phone: a calm passer-by walks on.
    if (player && mind && (mind.call || mind.state !== "calm") && aimedAt(player, c)) {
      scare(ctx, c, "cowering", player.position);
      const m = c.civilian.crowd;
      if (m) {
        m.call = null;
        m.scared = INTIMIDATED_SECONDS;
      }
      continue;
    }
    const call = mind?.call;
    if (!call) continue;
    call.left -= dt;
    if (call.left > 0) continue;
    callThrough(ctx, c.id, call, player);
  }
};

const callThrough = (ctx: SimContext, witnessId: EntityId, call: WitnessCall, player: Entity | null): void => {
  dropCalls(ctx, call.incident);
  report(ctx, call.crime, "civilian", witnessId, player?.id ?? 0, call.at, call.victim, call);
  bodyReported(ctx, call.crime, call.body);
};

/**
 * Calls in progress before a save (G-240): the crowd is not saved (ADR-0029), so each call goes
 * through now, as at its end, in the game saved from and in the loaded one alike; a save is no
 * way out of a report. One knocked out has none; one held in a takedown still has it (G-141).
 */
export const settleCalls = (ctx: SimContext): void => {
  const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
  for (const c of inCreationOrder(ctx.world.with("civilian"))) {
    const call = c.civilian.crowd?.call;
    if (call && !c.unconscious) callThrough(ctx, c.id, call, player);
  }
};
