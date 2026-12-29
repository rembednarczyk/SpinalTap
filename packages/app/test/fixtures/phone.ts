import { FrameCost, GpuPacer } from "@seki/engine";
import { FixedStepLoop } from "@seki/sim";
import { CostMeter } from "../../src/city-cost-meter";
import type { CostWindow } from "../../src/city-cost-report";
import { CARD_RUN, CARD_TIMES, CostRun, type CostVariant } from "../../src/city-cost-run";
import { FrameGate } from "../../src/frame-gate";

/** A phone by its times (ms): the simulation's step, the preparing of the frame and its drawing calls on the processor, the card's work. */
export interface PhoneTimes {
  readonly hz: number;
  readonly step: number;
  readonly prepare: number;
  readonly draw: number;
  /** The card's work that goes with the pixels, and that which does not. */
  readonly pixels: number;
  readonly vertices?: number;
  /** Of the ink, the city drawn again for its geometry buffer and the passes that read it. */
  readonly buffer?: number;
  readonly passes?: number;
  /** The furniture out of view. */
  readonly unseen?: number;
  /** The browser tells of a finished frame so much later. */
  readonly late?: number;
  /** The browser gives the page only every n-th refresh, for no reason the page can see. */
  readonly every?: number;
  /** Each time is off by up to this share (a tenth), drawn from `seed`. */
  readonly spread?: number;
  readonly seed?: number;
  /** The pacer lets every frame through: the browser alone keeps the queue. */
  readonly unpaced?: boolean;
  /** The pacer weighs the third frame in flight as in the player's game; the measurement has it always. */
  readonly weighs?: boolean;
  /** The screen's rate from so far into the run on (ms, Hz). */
  readonly change?: readonly [number, number];
}

/** What the phone did in a window. */
export interface PhoneWindow {
  readonly steps: number;
  readonly frames: number;
  readonly moved: number;
  readonly queue: number;
  /** From a move of the stick to its picture, on average (ms). */
  readonly stick: number;
  /** The share of the frames that a third in flight was allowed for. */
  readonly third: number;
}

const observable = () => {
  const runs = new Set<() => void>();
  return { add: (run: () => void) => runs.add(run), run: () => runs.forEach((r) => r()) };
};

/**
 * The whole run of `?koszt=karta` on a phone of the test's own: the game's loop as `main.tsx` has it, with the real pacer, gate,
 * counters and run, on a clock and a graphics card that only add up `times` (the same in every run).
 */
export const runOnPhone = (times: PhoneTimes, variants: readonly CostVariant[] = CARD_RUN) => {
  const { step, prepare, draw, pixels, vertices = 0, buffer = 0, passes = 0, unseen = 0, late = 0, every = 1, spread = 0.1, seed: first = 7, unpaced = false, weighs = false, change = [Infinity, times.hz] } = times;
  let [now, beat, seed, cardFree] = [0, 0, first, 0];
  const about = (ms: number) => ms * (1 - spread + 2 * spread * ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const spend = (ms: number) => void (now += about(ms));
  const period = () => 1000 / (now < change[0] ? times.hz : change[1]);
  /** What the variant on the screen does to the frame. */
  const of = { share: 1, read: false, rest: vertices + buffer + passes + unseen };
  const fences = new Map<object, number>();
  /** When the card is done with each frame it still has. */
  const queued: number[] = [];
  const pacer = new GpuPacer({
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3,
    fenceSync: () => {
      const sync = {};
      fences.set(sync, cardFree + late);
      return sync as WebGLSync;
    },
    getSyncParameter: (sync) => (unpaced || fences.get(sync)! <= now ? 3 : 4),
    deleteSync: (sync) => void fences.delete(sync!),
    isContextLost: () => false,
  }, undefined, () => now);
  pacer.weighsThird = weighs;
  const own = pacer.maxInFlight;
  const [begin, end, before, after] = [observable(), observable(), observable(), observable()];
  let refresh = 0;
  const engine = { onBeginFrameObservable: begin, onEndFrameObservable: end, getDeltaTime: () => refresh };
  /** Steps and frames of the open window, the time the frames moved the picture by, and the most frames the card had to do at once. */
  const seen = { steps: 0, frames: 0, moved: 0, queue: 0, third: 0 };
  /**
   * The stick, moved at any moment: the steps read it, and a frame shows what they read once the card has done it, on the next
   * refresh. `waits`: over the window's frames, the time from every such moment to its picture, summed (ms²), and `over` how long.
   */
  const stick = { read: 0, shown: 0, waits: 0, over: 0 };
  const perWindow: Partial<Record<CostVariant, PhoneWindow>> = {};
  const loop = new FixedStepLoop({ now: () => now }, {
    update: () => cost.step(() => {
      seen.steps++;
      stick.read = now;
      spend(step);
    }),
    render: () => {
      spend(prepare);
      if (!pacer.canDraw) return;
      before.run();
      spend(draw);
      cardFree = Math.max(cardFree, now) + about(pixels * of.share + of.rest);
      const on = beat + Math.ceil((cardFree - beat) / period()) * period();
      const span = stick.read - stick.shown;
      stick.waits += span * (on - stick.read + span / 2);
      stick.over += span;
      stick.shown = stick.read;
      after.run();
      if (of.read) {
        cost.split.enter("ask");
        now = Math.max(now, cardFree);
        cost.split.leave();
      }
      if (pacer["mayThird"]) seen.third++;
      pacer.drawn();
      seen.frames++;
      queued.push(cardFree);
      while (queued[0]! <= now) queued.shift();
      seen.queue = Math.max(seen.queue, queued.length);
      seen.moved += engine.getDeltaTime();
    },
  });
  type Deps = ConstructorParameters<typeof FrameCost>[0];
  const cost: FrameCost = new FrameCost({
    engine: engine as unknown as Deps["engine"],
    scene: { onBeforeRenderObservable: before, onAfterRenderObservable: after } as unknown as Deps["scene"],
    gl: null, clock: () => now, beat: () => beat, after: (run) => run(), onFrame: (f) => meter.add(f, null), onGpu: () => {},
  });
  const meter = new CostMeter(0, Infinity);
  cost.split.watch(pacer, "canDraw", () => "ask", (can) => {
    if (can === false) cost.refuse();
  });
  const gate = new FrameGate({ loop, engine: engine as never, pacer, beat: () => beat, period: () => meter.rest });
  const windows: CostWindow[] = [];
  const run: CostRun = new CostRun(variants, {
    apply: (variant) => {
      Object.assign(of, { share: variant === "resolution" ? 0.5 : 1, read: variant === "read" });
      of.rest = vertices + (variant === "ink" || variant === "still" ? 0 : buffer) + (variant === "ink" ? 0 : passes) + (variant === "tiles" ? 0 : unseen);
      pacer.maxInFlight = variant === "two" ? 2 : own;
      gate.set(variant === "first" || variant === "even" ? variant : null);
    },
    rest: () => {
      meter.rest = period();
      run.rested(now);
    },
    open: () => {
      meter.reset();
      cost.skip();
      Object.assign(seen, { steps: 0, frames: 0, moved: 0, queue: 0, third: 0 });
      Object.assign(stick, { waits: 0, over: 0 });
    },
    close: (variant) => {
      perWindow[variant] = { ...seen, stick: stick.waits / stick.over, third: seen.third / seen.frames };
      windows.push({ ...meter.sample(), variant, pace: null, calls: 364, triangles: 5_190_000, image: "1833x616" });
    },
    stop: () => {},
  }, 0, variants.length, CARD_TIMES);
  let ticked = -Infinity;
  while (run.phase !== "done") {
    if (now >= ticked + 500) run.tick((ticked = now), true);
    // The page's next turn: on the first beat after the one before is done.
    const from = beat;
    do beat += period() * every;
    while (beat < now);
    refresh = beat - from;
    now = beat;
    meter.addTurn(beat);
    begin.run();
    loop.frame();
    end.run();
  }
  return { windows, perWindow, took: now };
};
