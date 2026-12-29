import type { DomainEvents, EventBus } from "@seki/core";
import { type DistrictId, INTERIORS, SIM_HZ } from "@seki/sim";
import { AUTOSAVE_SLOT } from "@seki/ui";
import type { SimRef } from "./shared";

export { AUTOSAVE_SLOT };

/** Playing time between two autosaves when nothing else saved, in simulation ticks: 5 minutes. */
export const AUTOSAVE_INTERVAL_TICKS = 5 * 60 * SIM_HZ;

/** What asked for an autosave; the toast names none of them, one save covers them all. */
export type AutosaveTrigger = "quest-step" | "quest" | "contract" | "district" | "interior" | "interval" | "hidden";

/**
 * A place trigger (an interior, a district) soon after an autosave asks for nothing: walking in
 * and out of a door, or along a district's border, would save at every crossing (ADR-0061). 60 s.
 */
export const AUTOSAVE_PLACE_COOLDOWN_TICKS = 60 * SIM_HZ;

/** Playing time before an autosave that failed is tried again (G-1881): soon, but each try encodes the whole game. 30 s. */
export const AUTOSAVE_RETRY_TICKS = 30 * SIM_HZ;

/** Triggers that come from where the player walks, held back by `AUTOSAVE_PLACE_COOLDOWN_TICKS`. */
const PLACE_TRIGGERS: ReadonlySet<AutosaveTrigger> = new Set(["district", "interior"]);

/** Shows that an autosave went through (once per save), failed or is held back (while it goes on, once per interval). */
export interface AutosaveView {
  saved(): void;
  failed(error: unknown): void;
  /** An autosave is due, but the game may be damaged (`broken`): the last good one is kept instead. */
  held(): void;
  /** The same with autosave off: there is no save of its own to hold, only the player's to choose well. */
  damaged(): void;
}

export interface AutosaveControllerDeps {
  readonly bus: EventBus<DomainEvents>;
  readonly sim: SimRef;
  /** The answer tells whether the game running at the call still runs (`SessionFlow.thisGame`). */
  readonly thisGame: () => () => boolean;
  /** The player turned autosave on in the settings. */
  readonly enabled: () => boolean;
  /**
   * A save now could be loaded into: the game not stopped, playing, in control (no conversation, shop, bag, breach,
   * kiosk or menu), no takedown under way, out of combat, alive. Anything else and the save waits.
   */
  readonly safe: () => boolean;
  /**
   * She is in the air (a jump, a fall, a mantle): the save keeps no flight (G-335), so it waits
   * for the floor, the page hiding too.
   */
  readonly airborne: () => boolean;
  /**
   * An error cut a step of this game or a command to it short (`SessionLoop.broken`, G-2180): nobody knows what of it is half done, and a
   * good step after it mends nothing. The slot keeps the last whole game until a new one or a load.
   */
  readonly broken: () => boolean;
  /**
   * Writes the slot. The snapshot is taken and encoded before the first await, so a write
   * started in a `visibilitychange` handler reaches IndexedDB within the same task.
   */
  readonly write: (slot: string) => Promise<void>;
  readonly view: AutosaveView;
  /** Ticks between interval saves; `AUTOSAVE_INTERVAL_TICKS` unless a test shortens it. */
  readonly intervalTicks?: number;
}

/**
 * Autosave to its own slot (P0 of the gap audit): after a quest step, a quest, a contract, a new
 * district, stepping into an interior (ADR-0061) and every few minutes of play, and when the browser hides the page. Triggers set one
 * pending save, written at the first safe moment with its picture drawn (`drawn`); the page going away is
 * written at once, or not at all when the moment is not safe.
 */
export class AutosaveController {
  private pending: AutosaveTrigger | null = null;
  private inFlight = false;
  /** The tick of the last autosave (or of the game's start): the interval counts from it. */
  private sinceTick = 0;
  /** The tick the page was last saved on hiding: `pagehide` after `visibilitychange` writes nothing new. */
  private hiddenTick: number | null = null;
  /**
   * A whole picture came after the last thing that changed what there is to draw. What cannot be drawn is no save to
   * load: it would end the same, over the last good one (G-2190).
   */
  private seen = false;
  private district: DistrictId | null = null;
  /** The tick of the last autosave written in this game, null before the first. */
  private savedTick: number | null = null;
  /** The tick of a failed autosave the next one waits `AUTOSAVE_RETRY_TICKS` from. */
  private failedTick: number | null = null;
  /** The tick the player was last told that the autosave fails; null once one worked. */
  private toldTick: number | null = null;
  /** The tick the player was last told that the game may be damaged. */
  private heldTick: number | null = null;

  constructor(private readonly deps: AutosaveControllerDeps) {
    const ask = (trigger: AutosaveTrigger) => () => this.request(trigger);
    deps.bus.on("QuestAdvanced", ask("quest-step"));
    deps.bus.on("QuestCompleted", ask("quest"));
    deps.bus.on("ContractCompleted", ask("contract"));
    // Not into one that saves nothing (W-3's hall and basement behind the fence, ADR-0082).
    deps.bus.on("InteriorEntered", (e) => {
      this.seen = false;
      if (INTERIORS.find((i) => i.id === e.interiorId)?.autosave !== false) this.request("interior");
    });
    deps.bus.on("InteriorLeft", () => void (this.seen = false));
  }

  private get interval(): number {
    return this.deps.intervalTicks ?? AUTOSAVE_INTERVAL_TICKS;
  }

  /** The trigger waiting for a safe moment, if any. */
  get waiting(): AutosaveTrigger | null {
    return this.pending;
  }

  request(trigger: AutosaveTrigger): void {
    // The interval and the page hiding come of no change in the game.
    if (trigger !== "interval" && trigger !== "hidden") this.seen = false;
    const saved = this.savedTick;
    if (PLACE_TRIGGERS.has(trigger) && saved !== null && this.deps.sim().tick - saved < AUTOSAVE_PLACE_COOLDOWN_TICKS) return;
    this.pending ??= trigger;
  }

  /** A new game or a load: nothing pending, the interval starts over in the new game. */
  reset(): void {
    const sim = this.deps.sim();
    this.pending = null;
    this.sinceTick = sim.tick;
    this.hiddenTick = null;
    this.seen = false;
    this.savedTick = null;
    this.failedTick = null;
    this.toldTick = null;
    this.heldTick = null;
    this.district = sim.district;
  }

  /** After each simulation step: notice a new district and the interval. */
  step(): void {
    const sim = this.deps.sim();
    const district = sim.district;
    if (district !== null && district !== this.district) {
      if (this.district !== null) this.request("district");
      this.district = district;
    }
    if (sim.tick - this.sinceTick >= this.interval) this.request("interval");
    if (this.heldTick === null && !this.deps.enabled() && this.deps.broken()) {
      this.heldTick = sim.tick;
      this.deps.view.damaged();
    }
  }

  /** A frame of the game threw: until a whole one there is no telling whether it can be drawn. */
  undrawn(): void {
    this.seen = false;
  }

  /**
   * The picture of the game as its last step left it is on the screen, whole. While the game goes on (`stepping`) what
   * is due is written now and not in the step: that one may be the first nothing can draw.
   */
  drawn(stepping: boolean): void {
    this.seen = true;
    if (!stepping) return;
    const sim = this.deps.sim();
    if (this.failedTick !== null && sim.tick - this.failedTick < AUTOSAVE_RETRY_TICKS) return;
    if (this.pending === null || this.inFlight || !this.deps.enabled() || !this.deps.safe() || this.deps.airborne()) return;
    if (!this.deps.broken()) void this.flush(true);
    else if (this.heldTick === null || sim.tick - this.heldTick >= this.interval) {
      this.heldTick = sim.tick;
      this.deps.view.held();
    }
  }

  /**
   * The page was hidden or is going away (`visibilitychange` to hidden, `pagehide`): write now,
   * without a toast nobody sees. On a phone this is the last moment JavaScript reliably runs.
   * In the air it waits for the landing instead: a hidden page steps no further, so the save is
   * written once the player is back and she is on the floor (G-335). So does a place no picture has shown yet (G-2190).
   */
  hidden(): void {
    const tick = this.deps.sim().tick;
    if (this.hiddenTick === tick || this.inFlight || !this.deps.enabled() || !this.deps.safe() || this.deps.broken()) return;
    if (this.deps.airborne() || !this.seen) {
      this.request("hidden");
      return;
    }
    this.hiddenTick = tick;
    void this.flush(false);
  }

  private async flush(announce: boolean): Promise<void> {
    const sim = this.deps.sim();
    const mine = this.deps.thisGame();
    const trigger = this.pending ?? "hidden";
    this.inFlight = true;
    this.pending = null;
    this.sinceTick = sim.tick;
    this.savedTick = this.sinceTick;
    try {
      await this.deps.write(AUTOSAVE_SLOT);
      this.failedTick = null;
      this.toldTick = null;
      // Another game by now, or the title: not its save to announce (G-1994). A failure is told all the same.
      if (announce && mine()) this.deps.view.saved();
    } catch (e) {
      const tell = announce && (this.toldTick === null || sim.tick - this.toldTick >= this.interval);
      if (tell) this.deps.view.failed(e);
      // Still to be written, whatever asked for it (G-1881); another game by now owes this one's save nothing.
      if (mine()) {
        this.pending ??= trigger;
        // The page hidden: she sees no toast, so it is written again, and told of, once she is back and playing (G-1874).
        this.failedTick = announce ? sim.tick : null;
        if (!announce) this.hiddenTick = null;
        if (tell) this.toldTick = sim.tick;
      }
    } finally {
      this.inFlight = false;
    }
  }
}
