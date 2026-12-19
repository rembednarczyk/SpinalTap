import { type Contract, type EntityId, contractAlarmFlag, contractItemKey, contractKind, contractTerminalKey, takenFlag } from "@seki/core";
import { EXIT_CAR_PROMPT, TAKE_CAR_PROMPT, canGetOut, carToTake, ownCarToEnter } from "./vehicle-system";
import { BREAK_IN_PROMPT, parkedCarToBreak } from "../world/vehicle/break-in";
import { TAKE_POLICE_PROMPT, policeCarToTake } from "../world/vehicle/police-car";
import { BREACH_DAEMONS } from "../world/street";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { clearContract, raiseFlag } from "../world/domain-ops";
import { takeWholeContainer } from "../world/item-commands";
import { raiseAlarm } from "./contract-system";
import { sabotageGoal, useSabotage } from "./sabotage-system";
import { plantableStation } from "./sabotage-loud";

import { callElevator } from "./elevator-system";
import { forceDoor } from "./door-system";
import { grabLadder } from "./ladder-system";
import { enterCrawl } from "../world/crawl";
import { readHookTerminal } from "../world/hook-tracker";
import { helpPasserBy } from "../world/micro-events";
import { tipArtist } from "../world/stage-tips";
import { STAND_PROMPT, buyTicket, isSeated, standUp } from "../world/cinema-seat";
import { GRAB_PROMPT, TAKEDOWN_PROMPT } from "../world/takedown";
import { CARRY_HOLD_SECONDS, CARRY_PROMPT, DROP_PROMPT, FREEZER_PROMPT, HIDE_PROMPT, NO_ROOM_PROMPT, SEARCH_PROMPT, TRUNK_PROMPT } from "../world/bodies";
import { carryBody } from "./carry-system";
import { lootInBody } from "../world/body-loot";

/** Is this the crate of the running retrieval job, or the data of an infiltration? */
const contractCrate = (ctx: SimContext, crate: Entity): boolean => {
  const contract = ctx.state.domain.contracts.active;
  const kind = contract ? contractKind(contract) : null;
  return contract?.status === "active" && (kind === "retrieve" || kind === "infiltrate") && crate.key === contractItemKey(contract.id);
};

/** The running hack job when this is its terminal. */
const hackTerminal = (ctx: SimContext, terminal: Entity): Contract | null => {
  const contract = ctx.state.domain.contracts.active;
  return contract?.status === "active" && contractKind(contract) === "hack" && terminal.key === contractTerminalKey(contract.id) ? contract : null;
};

/**
 * Would the key do the running job's work with this now (G-910): take its crate, start its hack or
 * open the breach, the sabotage's steps? Such a goal, the nearest thing in reach besides bags, goes
 * before the bags, so the dead of a fight by it do not take the key from the job.
 */
const jobGoal = (ctx: SimContext, e: Entity): boolean => {
  const hack = hackTerminal(ctx, e);
  if (hack) return hack.progress === undefined || !hack.breach;
  return contractCrate(ctx, e) || sabotageGoal(ctx, e);
};

/**
 * Picking up the crate of the running retrieval job, or the data of an infiltration (ADR-0024):
 * it leaves the world and the job is cleared.
 */
const takeContractCrate = (ctx: SimContext, crate: Entity): void => {
  if (!crate.key || !contractCrate(ctx, crate)) return;
  raiseFlag(ctx, takenFlag(crate.key));
  ctx.world.remove(crate);
  ctx.session.focusId = null;
  // G-1092: the stale prompt would come back after a panel closes (app reads `session.focusPrompt`).
  ctx.session.focusPrompt = null;
  ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
  clearContract(ctx);
};

/** The terminal of the running hack job: the key starts the hack and the alarm (ADR-0024). */
const startHack = (ctx: SimContext, terminal: Entity): void => {
  const contract = hackTerminal(ctx, terminal);
  if (!contract || !terminal.key) return;
  // The terminal's network opens (ADR-0029): the HUD plays Breach Protocol and answers with
  // `breach-result`. A breach cut short sends nothing, so the key opens it again until one lands.
  if (!contract.breach) ctx.bus.emit("BreachStarted", { terminalKey: terminal.key, daemons: BREACH_DAEMONS });
  if (contract.progress !== undefined) return;
  const started = { ...contract, progress: 0, away: 0 };
  ctx.state.domain = { ...ctx.state.domain, contracts: { ...ctx.state.domain.contracts, active: started } };
  raiseAlarm(ctx, started);
};

/** The loot in the body `id` (ADR-0119 E3), if it lies with some still in it. */
const searchable = (ctx: SimContext, id: EntityId) => {
  const body = ctx.world.with("downed").entities.find((e) => e.id === id);
  return body ? lootInBody(ctx, body) : null;
};

/** The key on a body with loot in it (ADR-0119 E3): its loot panel opens, as a bag's. */
const searchBody = (ctx: SimContext, id: EntityId): void => {
  const loot = searchable(ctx, id);
  if (!loot) return;
  ctx.session.dialogueActive = true;
  ctx.session.talkingTo = id;
  ctx.session.focusId = null;
  ctx.session.focusPrompt = null;
  ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
  ctx.bus.emit("InteractionStarted", { targetId: id, dialogueId: loot.key, kind: "loot" });
};

/**
 * The key on a body with loot in it (ADR-0119 E3, question 3): a press searches it when let go, a
 * hold of `CARRY_HOLD_SECONDS` picks it up, loot and all. A press not held (a tap shorter than a
 * poll, frames from before the hold) searches at once. `hold` is the last step's; the key let go
 * elsewhere, or the prompt lost, ends it. True when the key went to the body this step.
 */
const searchOrCarry = (ctx: SimContext, id: EntityId | null, hold: SimContext["session"]["bodyHold"]): boolean => {
  const { session, input } = ctx;
  if (id === null) return false;
  if (input.interact) {
    if (input.interactHeld) session.bodyHold = { id, held: 0 };
    else searchBody(ctx, id);
    return true;
  }
  if (hold?.id !== id) return false;
  if (!input.interactHeld) {
    searchBody(ctx, id);
    return true;
  }
  const held = hold.held + ctx.dt;
  // A hair under the threshold counts: steps of 1/60 s add up to 0.4 s with a rounding error.
  if (held < CARRY_HOLD_SECONDS - 1e-6) session.bodyHold = { id, held };
  else carryBody(ctx);
  return true;
};

/**
 * What the interact key does with a body (ADR-0065), if that holds the prompt: with a body on
 * her shoulder always (hide it in reach of a hiding place, else drop it, or say there is no room
 * to: hands full, nothing else), else a takedown or a body to pick up nearer than anything else, the nearer of the two
 * (a tie goes to the takedown). The key takes down and picks up only what the prompt names, so
 * the loser's target is cleared. A takedown under way keeps the key (ADR-0075): the grab offers
 * its choice, and the end chosen offers nothing. A dead enemy with its loot in it is searched
 * first (ADR-0119 E3): a hold of the key or its loot panel picks it up, and once emptied a press does.
 */
const bodyAction = (ctx: SimContext, bestDist: number): { id: EntityId; prompt: string | null } | null => {
  const { session } = ctx;
  if (session.carrying !== null) {
    session.takedownTarget = null;
    session.bodyTarget = null;
    if (session.hideSpot !== null) return { id: session.hideSpot, prompt: session.hideKind === "trunk" ? TRUNK_PROMPT : session.hideKind === "freezer" ? FREEZER_PROMPT : HIDE_PROMPT };
    return { id: session.carrying, prompt: session.dropRoom ? DROP_PROMPT : NO_ROOM_PROMPT };
  }
  const run = session.takedown;
  if (run) {
    session.takedownTarget = null;
    session.bodyTarget = null;
    return { id: run.target, prompt: run.phase === "grab" ? GRAB_PROMPT : null };
  }
  const takedown = session.takedownTarget;
  const body = session.bodyTarget;
  const takingDown = takedown !== null && takedown.distance < bestDist && (body === null || takedown.distance <= body.distance);
  // A tie with the bag a dead body dropped goes to the body: the bag is still there under it.
  const pickingUp = !takingDown && body !== null && body.distance <= bestDist;
  if (!takingDown) session.takedownTarget = null;
  if (!pickingUp) session.bodyTarget = null;
  if (takingDown) return { id: takedown.id, prompt: TAKEDOWN_PROMPT };
  if (!pickingUp) return null;
  return { id: body.id, prompt: searchable(ctx, body.id) ? SEARCH_PROMPT : CARRY_PROMPT };
};

/**
 * Does the job's goal go before a takedown or a body nearer too (G-910)? Only where the fight is on:
 * a station of the loud way, or any goal once the job's alarm is up. Elsewhere, at the core's
 * terminal of the silent way (3 m of reach to their 1.6 m), Seki must still grab a guard from
 * behind or pick up a body by it, so the nearer of the two takes the key as before.
 */
const goalFirst = (ctx: SimContext, goal: Entity): boolean => {
  const contract = ctx.state.domain.contracts.active;
  return plantableStation(ctx, goal) !== null || (!!contract && ctx.state.domain.flags.includes(contractAlarmFlag(contract.id)));
};

/** Vertical reach of the interact key, metres between feet (or the button's base). */
const INTERACT_REACH_Y = 1.6;

type Interactable = Entity & { interactable: NonNullable<Entity["interactable"]> };

/** She stands inside the rectangle an interactable is reached from (ADR-0101). */
const standsIn = (r: NonNullable<Interactable["interactable"]["from"]>, p: Entity["position"]): boolean => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ;

/**
 * The interactable chosen in reach and the distance a takedown or a body must beat. When the
 * nearest of all but the bags is the job's goal, it is chosen and the bags step aside (G-910); a
 * door or a man nearer than the goal leaves the nearest of all chosen, bags with it.
 */
const nearest = (ctx: SimContext, player: Entity): { best: Interactable | null; bestDist: number } => {
  let best: Interactable | null = null;
  let bestDist = Infinity;
  let near: Interactable | null = null;
  let nearDist = Infinity;
  for (const e of ctx.world.with("interactable")) {
    // On a ladder the only way off is up, down or a jump. Nobody talks to someone knocked out.
    if ((e.interactable.kind === "ladder" && player.climb) || e.unconscious) continue;
    const d = Math.hypot(e.position.x - player.position.x, e.position.z - player.position.z);
    // Not through a floor: from the overpass nobody below is in reach (ADR-0020).
    if (Math.abs(e.position.y - player.position.y) > (e.interactable.reachY ?? INTERACT_REACH_Y) || d > e.interactable.radius) continue;
    if (e.interactable.from && !standsIn(e.interactable.from, player.position)) continue;
    if (d < bestDist) {
      best = e;
      bestDist = d;
    }
    if (e.interactable.kind !== "loot" && d < nearDist) {
      near = e;
      nearDist = d;
    }
  }
  if (!near || !jobGoal(ctx, near)) return { best, bestDist };
  return { best: near, bestDist: goalFirst(ctx, near) ? -Infinity : nearDist };
};

/**
 * Tracks the nearest interactable in reach and starts a dialogue on the interact edge; a
 * pickup is taken on the spot instead. A shop opens on any standing: a hostile owner charges
 * more and sells only the basics (ADR-0070). What an NPC on a daily plan offers can change with the hour
 * (see the schedule system). A takedown or a body (ADR-0065) nearer than anything else takes the
 * prompt, unless the job's goal goes first (G-910), and a carried body always does; the app answers its interact key with the `takedown`,
 * `carry-body` or `drop-body` command, so the key does nothing here.
 */
export const interactionSystem: System = {
  name: "interaction",
  run(ctx) {
    const { session, world } = ctx;
    // A hold on a body lasts only while this system follows it from step to step (`searchOrCarry`).
    const hold = session.bodyHold;
    session.bodyHold = null;
    if (session.dialogueActive || session.gameOver) return;
    const player = world.with("player").first;
    if (!player) return;
    // At the wheel (ADR-0097) only the car listens to the key: "Get out" while she can, and the
    // vehicle system gets her out (on a phone the prompt is what puts up the "Use" button).
    if (session.driving !== null) {
      const prompt = canGetOut(ctx) ? EXIT_CAR_PROMPT : null;
      const focusId = prompt ? session.driving : null;
      if (focusId !== session.focusId || prompt !== session.focusPrompt) {
        session.focusId = focusId;
        session.focusPrompt = prompt;
        ctx.bus.emit("InteractionFocusChanged", { targetId: focusId, prompt });
      }
      return;
    }
    // In the cinema's lounger (ADR-0111) the key only stands her up, like "Get out" of the car.
    if (isSeated(ctx)) {
      if (ctx.input.interact) standUp(ctx, player);
      else if (session.focusPrompt !== STAND_PROMPT) {
        session.focusId = null;
        session.focusPrompt = STAND_PROMPT;
        ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: STAND_PROMPT });
      }
      return;
    }
    const { best, bestDist } = nearest(ctx, player);
    const action = bodyAction(ctx, bestDist);
    // Nothing else in reach: a car of her own, else a street car she can take, holds the prompt (the vehicle system takes it).
    const car = !action && !best ? (ownCarToEnter(ctx, player) ?? carToTake(ctx, player)) : null;
    // Then Tessen's patrol car standing empty (ADR-0116 §6), then a parked car she can break into (ADR-0097 §3).
    const police = !action && !best && !car ? policeCarToTake(ctx, player) : null;
    const parked = !action && !best && !car && !police ? parkedCarToBreak(ctx, player) : null;
    const focusId = action ? action.id : (best?.id ?? car?.id ?? police?.id ?? parked?.id ?? null);
    const prompt = action ? action.prompt : (best?.interactable.prompt ?? (car ? TAKE_CAR_PROMPT : police ? TAKE_POLICE_PROMPT : parked ? BREAK_IN_PROMPT : null));
    if (focusId !== session.focusId || prompt !== session.focusPrompt) {
      session.focusId = focusId;
      session.focusPrompt = prompt;
      ctx.bus.emit("InteractionFocusChanged", { targetId: focusId, prompt });
    }
    if (searchOrCarry(ctx, action?.prompt === SEARCH_PROMPT ? action.id : null, hold)) return;
    if (best && !action && ctx.input.interact) {
      const { interactable } = best;
      if (interactable.kind === "elevator") {
        callElevator(ctx, interactable, player);
        return;
      }
      if (interactable.kind === "door") {
        forceDoor(ctx, best);
        return;
      }
      if (interactable.kind === "ladder") {
        if (interactable.ladder) grabLadder(ctx, player, interactable.ladder.key, interactable.ladder.end);
        return;
      }
      if (interactable.kind === "crawl") {
        if (interactable.crawl) enterCrawl(player, interactable.crawl);
        return;
      }
      if (interactable.kind === "pickup") {
        takeContractCrate(ctx, best);
        return;
      }
      // A weapon a dead enemy let fall goes into her bag at once (ADR-0119 E3): no bag to search.
      if (interactable.kind === "loot" && best.lootBag?.style === "weapon") {
        takeWholeContainer(ctx, best.lootBag.key);
        return;
      }
      if (interactable.kind === "terminal") {
        startHack(ctx, best);
        useSabotage(ctx, best);
        return;
      }
      // Wave 2 (ADR-0034): a hook's mail, a passer-by in need.
      if (interactable.kind === "read") {
        readHookTerminal(ctx, best);
        return;
      }
      if (interactable.kind === "help") {
        helpPasserBy(ctx, best);
        return;
      }
      // ADR-0111: a few eddies into a busker's case before Centrum Kultury.
      if (interactable.kind === "tip") {
        tipArtist(ctx, best);
        return;
      }
      // ADR-0111: a ticket from the outdoor cinema's projectionist, and a seat in its lounger.
      if (interactable.kind === "ticket") {
        buyTicket(ctx, player);
        return;
      }
      session.dialogueActive = true;
      session.talkingTo = best.id;
      session.focusId = null;
      session.focusPrompt = null;
      ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
      ctx.bus.emit("InteractionStarted", {
        targetId: best.id,
        dialogueId: interactable.dialogueId,
        kind: interactable.kind,
        ...(interactable.kind === "shop" ? { shopId: interactable.shopId ?? "clinic" } : {}),
        // A ticket kiosk (ADR-0034): the app opens the line map and answers with travel-metro.
        ...(interactable.station ? { station: interactable.station } : {}),
      });
    }
  },
};
