import { type DomainEvents, type EventBus, type RenderPort, WAKE_SCENE } from "@seki/core";
import type { Simulation } from "@seki/sim";

export interface WakeControllerDeps {
  readonly sim: () => Simulation;
  readonly bus: EventBus<DomainEvents>;
  readonly render: RenderPort;
}

/** The knot Mori talks through and the key he stands under (`district-m0.ts`). */
const MORI = { key: "mori", dialogue: "mori" } as const;

/**
 * The new game's first waking (decision of 17.12): Seki lies on the clinic's low mattress while the
 * picture comes back from a blur, then gets up (the renderer's "wake" activity: the "Stand Up" clip and
 * the FPP eye on her head). Till then the player has no control. Once she stands Mori speaks first, as
 * if she had turned to him: his talk opens as a talk with him the player started (`mori.wake_up`).
 */
export class WakeController {
  private seconds: number | null = null;

  constructor(private readonly deps: WakeControllerDeps) {}

  /** True while she lies and gets up: the player's input waits. */
  get holding(): boolean {
    return this.seconds !== null;
  }

  /** Starts the waking on the new game's player. */
  start(): void {
    const player = this.deps.sim().player();
    if (!player) return;
    this.seconds = 0;
    this.deps.render.setActivity?.(player.id, "wake");
  }

  /** Drops a waking under way (a load or the title): no talk follows. */
  reset(): void {
    if (this.seconds === null) return;
    this.seconds = null;
    const player = this.deps.sim().player();
    if (player) this.deps.render.setActivity?.(player.id, null);
  }

  /** One step of the game: on to the end of the scene, then Mori's talk. */
  tick(dt: number): void {
    if (this.seconds === null) return;
    this.seconds += dt;
    if (this.seconds < WAKE_SCENE.total) return;
    this.reset();
    this.moriSpeaks();
  }

  private moriSpeaks(): void {
    const sim = this.deps.sim();
    const mori = sim.world.entities.find((e) => e.key === MORI.key);
    if (!mori || sim.session.dialogueActive) return;
    const session = sim.session;
    session.dialogueActive = true;
    session.talkingTo = mori.id;
    session.focusId = null;
    session.focusPrompt = null;
    this.deps.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
    this.deps.bus.emit("InteractionStarted", { targetId: mori.id, dialogueId: MORI.dialogue, kind: "shop", shopId: "clinic" });
  }
}
