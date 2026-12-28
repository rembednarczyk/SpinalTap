import type { RenderSync, Simulation } from "@seki/sim";

/**
 * The world of a simulation drawn at `alpha` between its last two steps, for every page that shows one (ADR-0144): all
 * that `RenderSync.sync` takes, in one place, so a page does not draw a grab, a metro ride, a chunk left behind or a
 * crashed parked car otherwise than the game. With map tiles missing, `contentIn` tells where the city can be read.
 */
export const drawWorld = (view: RenderSync, sim: Simulation, alpha: number, contentIn?: (at: { readonly x: number; readonly z: number }) => boolean): void => {
  const { session } = sim;
  view.sync(sim.world, alpha, sim.streamer.streamedOut, sim.domain, session.takedown, session.passenger, session.street.parkedDamage, contentIn);
};
