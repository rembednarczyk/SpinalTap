import { type GameCommand, METRO_PASS_FLAG, type MetroStationId, debit, hasFlag, metroFare, metroRefusal, metroRideSeconds } from "@seki/core";
import { type MetroStationDef, kioskAt, metroStation } from "../content/metro";
import type { Entity } from "./components";
import type { SimContext, System } from "./context";
import { clearFocus, closeTalk } from "./focus";
import { atEase, endOnFoot } from "./on-foot";

/**
 * The metro (ADR-0032, ADR-0034). A ticket bought at a kiosk takes the player off the street:
 * the player entity leaves the world (nobody sees, hears or shoots a rider) and waits in the
 * session as the passenger, already placed on the destination platform, so the streamer brings
 * that district in while the ride lasts. The clock runs on. At `arriveTick` the player comes up
 * on the platform. The ride is in the domain, so a save made in the carriage loads in it.
 */

const PLAYER_KEY = "player";

/** The player in the world or riding; null if neither (a test world without one). */
export const playerOrPassenger = (ctx: SimContext): Entity | null => ctx.world.with("player").first ?? ctx.session.passenger;

/** Takes the player off the street onto the destination platform, out of the world. */
const park = (ctx: SimContext, player: Entity, to: MetroStationDef): void => {
  ctx.world.remove(player);
  player.position = { ...to.arrival };
  player.prevPosition = { ...to.arrival };
  player.yaw = to.arrivalYaw;
  player.prevYaw = to.arrivalYaw;
  player.velocity = { x: 0, y: 0, z: 0 };
  endOnFoot(player);
  atEase(player);
  ctx.session.passenger = player;
  // The focus only, and the HUD hears of it from `travelMetro`: a ride found under way (a load) ends no talk and says nothing.
  clearFocus(ctx.session);
};

/** Buys the ticket at the kiosk the player stands at and starts the ride, or says why not. */
export const travelMetro = (ctx: SimContext, cmd: Extract<GameCommand, { type: "travel-metro" }>): void => {
  const domain = ctx.state.domain;
  const player = ctx.world.with("player").first;
  if (ctx.session.gameOver || (!player && !ctx.session.passenger)) return;
  const from = player ? kioskAt(player.position) : null;
  const pass = hasFlag(domain.flags, METRO_PASS_FLAG);
  const refusal = metroRefusal({
    from: from?.id ?? null,
    to: cmd.to,
    riding: domain.metro.ride !== null,
    eddies: domain.wallet.eddies,
    contract: domain.contracts.active !== null,
    heat: domain.heat.level,
    pass,
  });
  if (refusal || !from || !player) {
    ctx.bus.emit("MetroRefused", { reason: refusal ?? "not-at-kiosk", to: cmd.to });
    return;
  }
  const fare = metroFare(from.id, cmd.to, pass);
  // A pass rides for nothing: no charge, no change of the wallet.
  const paid = fare > 0 ? debit(domain.wallet, fare) : { ok: true as const, wallet: domain.wallet };
  if (!paid.ok) return;
  const seconds = metroRideSeconds(from.id, cmd.to);
  const arriveTick = ctx.tick + Math.round(seconds / ctx.dt);
  ctx.state.domain = { ...domain, wallet: paid.wallet, metro: { ride: { from: from.id, to: cmd.to, arriveTick } } };
  if (fare > 0) ctx.bus.emit("EddiesChanged", { balance: paid.wallet.eddies, delta: -fare });
  // The line map is a talk with the kiosk; `park` clears the focus.
  closeTalk(ctx.session);
  park(ctx, player, metroStation(cmd.to));
  ctx.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
  ctx.bus.emit("MetroDeparted", { from: from.id, to: cmd.to, seconds });
};

/** Brings the passenger up on the platform. */
const arrive = (ctx: SimContext, passenger: Entity, station: MetroStationId): void => {
  const at = metroStation(station);
  passenger.position = { ...at.arrival };
  passenger.prevPosition = { ...at.arrival };
  ctx.session.passenger = null;
  ctx.world.add(passenger);
  ctx.state.domain = { ...ctx.state.domain, metro: { ride: null } };
  ctx.bus.emit("MetroArrived", { station });
};

/**
 * Runs before streaming: a game loaded mid-ride takes its freshly built player off the street
 * again; a ride that is due ends with the player on the destination platform.
 */
export const metroSystem: System = {
  name: "metro",
  run(ctx) {
    const ride = ctx.state.domain.metro.ride;
    if (!ride) return;
    const inWorld = ctx.world.with("player").first;
    if (inWorld?.key === PLAYER_KEY) park(ctx, inWorld, metroStation(ride.to));
    const passenger = ctx.session.passenger;
    if (passenger && ctx.tick >= ride.arriveTick) arrive(ctx, passenger, ride.to);
  },
};
