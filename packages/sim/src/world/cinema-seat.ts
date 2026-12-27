import { debit } from "@seki/core";
import { CINEMA_SEAT, type StageRole, STAGE_CHUNK, cinemaShowKey } from "../content/ck-stage";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { clearFocus } from "./focus";
import { atEase, endOnFoot, inFlight } from "./on-foot";
import { lockAttack } from "./takedown";

/**
 * The outdoor cinema before Centrum Kultury (ADR-0111 §4, stage 2b2): the projectionist sells a
 * ticket, and the player sits in her lounger of the audience until she stands up or the film ends.
 * Patterns: a smart object (The Sims: the projectionist tells her what to do there, as the busker of
 * the tips does) and her sitting as a state of the player (State, "Game Programming Patterns": Seated
 * holds her still, any step, jump or the interact key leaves it). Unlike the book's state objects the
 * state is plain data in the session, read by the systems that need it, as her car seat is (ADR-0097);
 * it is not saved (a loaded game stands her by the lounger), nor the ticket (ADR: no save changes past
 * the wallet).
 */

/** What a seat of the cinema costs (eddies). */
export const TICKET_EDDIES = 10;

/** Prompts: buy a ticket, take her seat again with one, stand up from it. */
export const TICKET_PROMPT = "prompt.ticket";
export const SEAT_PROMPT = "prompt.ticket.seat";
export const STAND_PROMPT = "prompt.seat.stand";

/** How near its place the projectionist is selling, not still walking to it (m), as the busker's. */
const AT_PLACE = 0.6;

/** Is she sitting in the cinema's lounger? */
export const isSeated = (ctx: SimContext): boolean => ctx.session.street2.seated !== undefined;

/**
 * Keeps the ticket offered at the square's passer-by `e` while it is the cinema's projectionist at its
 * place: "Buy a ticket" when she can pay for it, "Take your seat" with this show's ticket in her pocket;
 * nothing without either (no prompt that does nothing, as the tips). `role` is its stop of the programme.
 */
export const syncCinemaTicket = (ctx: SimContext, e: Entity, role: StageRole | null): void => {
  const p = e.passerby;
  if (!p || p.chunk !== STAGE_CHUNK) return;
  const show = cinemaShowKey(ctx.seed, ctx.state.domain.clock);
  const selling = role !== null && role.spot.id === "ck-projectionist" && show !== null && Math.hypot(e.position.x - role.spot.at.x, e.position.z - role.spot.at.z) < AT_PLACE;
  const held = selling && ctx.session.street2.ticket === show;
  const prompt = !selling ? null : held ? SEAT_PROMPT : ctx.state.domain.wallet.eddies >= TICKET_EDDIES ? TICKET_PROMPT : null;
  const current = e.interactable?.kind === "ticket" ? e.interactable.prompt : null;
  if (prompt === current || (e.interactable && current === null)) return;
  if (current !== null) ctx.world.removeComponent(e, "interactable");
  if (prompt !== null) ctx.world.addComponent(e, "interactable", { kind: "ticket", dialogueId: "", prompt, radius: 1.8 });
};

/** Clears the prompt she had in focus (she sits down or stands up). */
const dropPrompt = (ctx: SimContext): void => {
  clearFocus(ctx.session);
  ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
};

/** She sits in her lounger: at its place, facing the picture, still. */
const sitDown = (ctx: SimContext, player: Entity, show: string): void => {
  ctx.session.street2.seated = { show, seat: CINEMA_SEAT.id };
  player.position = { ...CINEMA_SEAT.at };
  player.prevPosition = { ...CINEMA_SEAT.at };
  player.velocity = { x: 0, y: 0, z: 0 };
  player.yaw = player.prevYaw = CINEMA_SEAT.yaw;
  player.activity = "sit";
  // Leaving her last state (State, "Game Programming Patterns"): the player control skips the posture
  // while she sits, so a sprint, crouch or aim she bought the ticket in would hang on in the lounger, and the
  // movement does not: a pull-up went on and took her off it (G-1976).
  endOnFoot(player);
  atEase(player);
  dropPrompt(ctx);
};

/** The interact key at the projectionist: pays for the show unless she has its ticket, and sits her down; nothing without the eddies, nor in the air (G-1974). */
export const buyTicket = (ctx: SimContext, player: Entity): void => {
  const show = cinemaShowKey(ctx.seed, ctx.state.domain.clock);
  if (show === null || inFlight(player)) return;
  if (ctx.session.street2.ticket !== show) {
    const domain = ctx.state.domain;
    const r = debit(domain.wallet, TICKET_EDDIES);
    if (!r.ok) return;
    ctx.state.domain = { ...domain, wallet: r.wallet };
    ctx.bus.emit("EddiesChanged", { balance: r.wallet.eddies, delta: -TICKET_EDDIES });
    ctx.session.street2.ticket = show;
  }
  sitDown(ctx, player, show);
};

/** She stands up where she sat. */
export const standUp = (ctx: SimContext, player: Entity): void => {
  delete ctx.session.street2.seated;
  delete player.activity;
  lockAttack(ctx);
  dropPrompt(ctx);
};

/**
 * Holds her in the lounger for the player control (true while she sits): a step or a jump stands her
 * up, and so does the end of the film (nobody keeps her there by force); the interact key is the
 * interaction's ("Stand up").
 */
export const holdSeated = (ctx: SimContext, player: Entity): boolean => {
  const seated = ctx.session.street2.seated;
  if (!seated) return false;
  const { input } = ctx;
  if (input.moveX !== 0 || input.moveZ !== 0 || input.jump || cinemaShowKey(ctx.seed, ctx.state.domain.clock) !== seated.show) {
    standUp(ctx, player);
    return false;
  }
  player.velocity = { x: 0, y: 0, z: 0 };
  return true;
};
