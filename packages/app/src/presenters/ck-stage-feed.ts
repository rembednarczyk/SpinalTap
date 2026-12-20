import { type Simulation, type StageAct, stageShow } from "@seki/sim";

/** Where the square before Centrum Kultury is drawn: the engine's `CkStageView` (`renderer.ckStage`). */
export interface CkStageSink {
  set(acts: readonly StageAct[] | null): void;
}

/**
 * What is on on the stage before Centrum Kultury to its view (ADR-0111 stage 3a), each frame: the acts of the
 * programme at the game's clock (`stageShow`, a pure function of the seed and the clock), none at night. The view shows
 * the film's beam and picture while the cinema is on and lights the stage for its acts after dark.
 */
export const feedCkStage = (sink: CkStageSink, sim: Pick<Simulation, "seed" | "clock">): void => {
  sink.set(stageShow(sim.seed, sim.clock)?.acts ?? null);
};
