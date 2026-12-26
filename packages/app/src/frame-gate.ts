import type { GpuPacer, Stage } from "@seki/engine";
import type { FixedStepLoop } from "@seki/sim";

/** 30 frames a second (ms a frame). */
const EVEN_MS = 1000 / 30;
/** The period of a screen not measured yet: 60 Hz. */
const USUAL_MS = 1000 / 60;

/**
 * Frames an even number of the screen's refreshes apart, as near 30 a second as it allows. As in the PodRcr limiter, the
 * deadline moves by a constant step from the last deadline, not from the frame: one late frame does not shift the next.
 * It is counted in whole refreshes, so a period measured a little wrong does not add up.
 */
export class EvenFrames {
  private due: number | null = null;

  /** A frame may begin on the refresh at `beat` (ms). */
  isDue(beat: number, period: number): boolean {
    return this.due === null || beat >= this.due - period / 2;
  }

  /** One did. */
  drawn(beat: number, period: number): void {
    const step = Math.max(1, Math.round(EVEN_MS / period));
    const late = this.due === null ? Infinity : Math.round((beat - this.due) / period);
    // Later than a whole step (a stall, the first frame): counted from this frame.
    this.due = beat + (late > step ? step : step - late) * period;
  }
}

/** `first`: the pacer is asked at the turn's beginning. `even`: 30 even frames a second, asked then too. */
export type GateMode = "first" | "even";

export interface GateParts {
  readonly loop: FixedStepLoop;
  readonly engine: Pick<Stage["engine"], "getDeltaTime">;
  readonly pacer: Pick<GpuPacer, "canDraw">;
  /** The screen's beat the running turn began on (ms). */
  readonly beat: () => number;
  /** The screen's period (ms), null until it is known. */
  readonly period: () => number | null;
}

/**
 * Stands in front of the frame's own work (`?koszt=karta`): a turn it holds back does the simulation's steps and nothing
 * else, where the game prepares the whole frame before it asks the card. Made only by the measurement.
 */
export class FrameGate {
  private mode: GateMode | null = null;
  private even = new EvenFrames();
  /** The time of the turns held back since the last frame (ms): the next one moves the picture by it, too. */
  private held = 0;

  constructor(private readonly parts: GateParts) {
    const { loop, engine } = parts;
    const callbacks = loop["callbacks"];
    const render = callbacks.render.bind(callbacks);
    const delta = engine.getDeltaTime.bind(engine);
    engine.getDeltaTime = () => delta() + this.held;
    callbacks.render = (alpha) => {
      if (this.opens()) {
        render(alpha);
        this.held = 0;
      } else this.held += delta();
    };
  }

  /** Null: the game's own frame. */
  set(mode: GateMode | null): void {
    this.mode = mode;
    this.even = new EvenFrames();
  }

  private opens(): boolean {
    const { pacer, beat, period } = this.parts;
    if (this.mode === null) return true;
    if (this.mode === "first") return pacer.canDraw;
    const [at, every] = [beat(), period() ?? USUAL_MS];
    if (!this.even.isDue(at, every) || !pacer.canDraw) return false;
    this.even.drawn(at, every);
    return true;
  }
}
