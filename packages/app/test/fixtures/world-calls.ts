import type { ActivityId, ActivityOptions, AppearanceDescriptor, CameraMode, DespawnReason, EffectDescriptor, EntityId, RenderPort, Transform, ViewDescriptor } from "@seki/core";
import { daylight, secondOfDay } from "@seki/core";
import { RenderSync, type Simulation, WORLD_SCENERY_CATALOG } from "@seki/sim";

/**
 * What a page of the game hands the renderer of its world, call by call (ADR-0144): a recording `RenderPort` and the
 * measure it is held to, `PlainWorld`. The game's session is compared with it, and so will be the arena's page.
 */

/** A view as text, once per descriptor: the scenery's are the city's own objects, thousands a start. */
const viewTexts = new WeakMap<object, string>();
const textOf = (view: ViewDescriptor): string => {
  let text = viewTexts.get(view);
  if (text === undefined) viewTexts.set(view, (text = JSON.stringify(view)));
  return text;
};

/** The effects that tell of the world itself: the light, and the weapon a character holds (`RenderSync`). */
const WORLD_EFFECTS: ReadonlySet<EffectDescriptor["kind"]> = new Set(["time-of-day", "weapon"]);

/**
 * Every call for the world, as text and in order, so a later change of an object handed over does not change what was
 * recorded. Left out, as they come from parts of the game a page may go without: the camera's mode (the flow of a
 * game), the sky and the metro car (their controllers) and the effects but `WORLD_EFFECTS`.
 */
export class WorldCalls implements RenderPort {
  calls: string[] = [];

  /** The calls so far, taken off the record. */
  take(): string[] {
    const { calls } = this;
    this.calls = [];
    return calls;
  }
  spawn(id: EntityId, view: ViewDescriptor, t: Transform) {
    this.calls.push(`spawn ${id} ${textOf(view)} ${JSON.stringify(t)}`);
  }
  updateTransform(id: EntityId, t: Transform) {
    this.calls.push(`move ${id} ${JSON.stringify(t)}`);
  }
  despawn(id: EntityId, reason?: DespawnReason) {
    this.calls.push(`despawn ${id} ${reason}`);
  }
  /** A game replaced by another: the record starts with it. */
  clear() {
    this.calls = ["clear"];
  }
  attachCamera(id: EntityId) {
    this.calls.push(`camera on ${id}`);
  }
  setAppearance(id: EntityId, look: AppearanceDescriptor) {
    this.calls.push(`look ${id} ${JSON.stringify(look)}`);
  }
  setActivity(id: EntityId, activity: ActivityId | null, options?: ActivityOptions) {
    this.calls.push(`activity ${id} ${activity} ${JSON.stringify(options)}`);
  }
  playEffect(e: EffectDescriptor) {
    if (WORLD_EFFECTS.has(e.kind)) this.calls.push(`effect ${JSON.stringify(e)}`);
  }
  setCameraMode(_mode: CameraMode) {}
}

/**
 * The world of a simulation drawn plainly, written out here rather than taken from the game's code, so a part the game
 * drops shows as a difference: all of `RenderSync.sync`'s arguments, then the light in steps of 1/64 when it changed.
 */
export class PlainWorld {
  readonly port = new WorldCalls();
  private readonly sync = new RenderSync(this.port, WORLD_SCENERY_CATALOG);
  private light: number | null = null;
  private sim: Simulation | null = null;

  /** A frame at `alpha`; the first one of another simulation clears the port and hands everything over again. */
  draw(sim: Simulation, alpha: number): string[] {
    if (sim !== this.sim) {
      this.sync.reset();
      this.light = null;
      this.sim = sim;
    }
    const { session } = sim;
    this.sync.sync(sim.world, alpha, sim.streamer.streamedOut, sim.domain, session.takedown, session.passenger, session.street.parkedDamage);
    const light = Math.round(daylight(sim.clock) * 64) / 64;
    if (light !== this.light) this.port.playEffect({ kind: "time-of-day", daylight: light, hour: secondOfDay(sim.clock) / 3600 });
    this.light = light;
    return this.port.take();
  }
}
