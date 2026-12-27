import type { TurnSignal } from "@seki/core";

/**
 * Her car's indicator stalk as the keys move it (ADR-0134 stage 4): the presses gathered between two `take` calls, kept
 * out of the input frame (no field of the contract, nothing in the simulation, the replays or the save). The app hands
 * them to the renderer, which keeps the indicators' state and puts them out after a turn (`own-car-lamps.ts`).
 */
export class SignalStalk {
  private pending: TurnSignal = 0;

  /** A poll's press (`signalPressed`): the last one since `take` wins, none keeps the one before. */
  feed(side: TurnSignal): void {
    if (side !== 0) this.pending = side;
  }

  /** The press since the last call, 0 none. */
  take(): TurnSignal {
    const side = this.pending;
    this.pending = 0;
    return side;
  }
}
