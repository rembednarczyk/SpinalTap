import type { InputFrame } from "@seki/core";
import { SEARCH_PROMPT } from "@seki/sim";
import type { SimRef } from "./shared";

/**
 * Bodies (ADR-0065, stage 3): the interact key, or the touch "Use" button, with a body on the
 * player's shoulder becomes `drop-body` (the simulation hides it when a hiding place is in
 * reach), and on a body the simulation offers `carry-body`; both queued for the very step that
 * reads the key. The simulation checks the body and the hiding place again. A dead enemy with its
 * loot in it (ADR-0119 E3) is searched by the key instead: the simulation opens its loot panel.
 */
export class CarryController {
  constructor(private readonly sim: SimRef) {}

  /** Called with each step's input, before the step, while the player is in control. */
  input(frame: InputFrame): void {
    if (!frame.interact) return;
    const { carrying, bodyTarget, takedown, focusPrompt } = this.sim().session;
    if (carrying !== null) this.sim().enqueue({ type: "drop-body" });
    else if (bodyTarget !== null && takedown === null && focusPrompt !== SEARCH_PROMPT) this.sim().enqueue({ type: "carry-body" });
  }
}
