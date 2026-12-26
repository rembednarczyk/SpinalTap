import type { Engine, Scene } from "../babylon";
import { DRAW_PARTS, type FrameWork, WorkSplit, workOf } from "./frame-work";
import { type GlWork, GlWatch, type WatchedGl } from "./gl-watch";
import { GpuTimer, type TimerGl } from "./gpu-timer";

/** One drawn frame: how long it stood on the screen and what the processor did for it. */
export interface FrameRecord extends GlWork {
  /** When it was done (ms of the clock). */
  readonly at: number;
  /** From the drawn frame before to this one. */
  readonly ms: number;
  /** The page's own work in that time, also in the turns that drew nothing because the card was behind (`GpuPacer`). */
  readonly cpu: number;
  /** Of it the turns that drew nothing. */
  readonly idle: number;
  /** How many times the pacer held it back, a whole turn each. */
  readonly refused: number;
  /** From the screen's beat the drawn frame before began on to this one's: a whole number of the screen's periods. */
  readonly gap: number;
  /** The longest turn begun in `gap`, the drawn frame before's own among them: what it takes past the screen's period costs a whole period more. This frame's own turn falls to the next one. */
  readonly turn: number;
  /** Of it the simulation's steps (`step`) and the scene's drawing calls. */
  readonly step: number;
  readonly draw: number;
  /** All of `cpu` by part. */
  readonly work: FrameWork;
}

export interface FrameCostDeps {
  readonly engine: Pick<Engine, "onBeginFrameObservable" | "onEndFrameObservable">;
  readonly scene: Pick<Scene, "onBeforeRenderObservable" | "onAfterRenderObservable">;
  /** The engine's WebGL2 context, null without one (WebGL1, tests): no work counted, no card's time. */
  readonly gl: (WatchedGl & TimerGl) | null;
  readonly clock: () => number;
  /** The screen's beat the running turn began on (ms), as `requestAnimationFrame` tells it: the clock is late by the page's own work. */
  readonly beat: () => number;
  /** Runs what it is given after the page's work the frame left behind: the HUD's components draw themselves there (`queueMicrotask`). */
  readonly after: (run: () => void) => void;
  readonly onFrame: (frame: FrameRecord) => void;
  /** The card's time of a frame, a few frames late. */
  readonly onGpu: (ms: number) => void;
}

const NO_WORK: GlWork = { programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0 };

/** Where each frame's time goes (ADR-0079 E3b, `?koszt=`): the processor's parts, the card's time where given, the new GL objects. */
export class FrameCost {
  /** Who runs what of the processor's time; its `watch` names the parts. */
  readonly split: WorkSplit;
  private readonly glWork: GlWatch | null;
  private readonly gpu: GpuTimer;
  private last: { readonly at: number; readonly beat: number } | null = null;
  private beat = 0;
  private refused = 0;
  private drew = false;
  /** Of the frame's turns before this one. */
  private before = 0;
  private longest = 0;

  constructor(private readonly deps: FrameCostDeps) {
    const { engine, scene, gl, clock } = deps;
    this.split = new WorkSplit(clock);
    this.glWork = gl ? new GlWatch(gl) : null;
    this.gpu = new GpuTimer(gl, deps.onGpu);
    engine.onBeginFrameObservable.add(() => {
      this.split.begin();
      this.beat = deps.beat();
      this.gpu.poll();
    });
    scene.onBeforeRenderObservable.add(() => {
      this.split.enter("image");
      this.gpu.begin();
    });
    scene.onAfterRenderObservable.add(() => {
      this.gpu.end();
      this.split.leave();
      this.drew = true;
    });
    engine.onEndFrameObservable.add(() => {
      const at = clock();
      this.split.enter("hud");
      deps.after(() => this.ended(at));
    });
  }

  get gpuAvailable(): boolean {
    return this.gpu.available;
  }

  /** Runs a step of the simulation and counts its time. */
  step(run: () => void): void {
    this.split.enter("step");
    run();
    this.split.leave();
  }

  /** The pacer held a frame back (`countCityWork`). */
  refuse(): void {
    this.refused++;
  }

  /** The page was out of sight, or held by the measurement itself: the time to its next frame is no frame's. */
  skip(): void {
    this.last = null;
  }

  /** The turn whose drawing was done `at` is over. */
  private ended(at: number): void {
    this.split.end();
    const cpu = this.split.total;
    const idle = this.before;
    const own = cpu - idle;
    this.before = cpu;
    if (!this.drew) {
      this.longest = Math.max(this.longest, own);
      return;
    }
    const work = this.split.take();
    const gl = this.glWork?.take() ?? NO_WORK;
    const { last, beat, refused } = this;
    if (last !== null) this.deps.onFrame({ at, ms: at - last.at, cpu, idle, refused, gap: beat - last.beat, turn: this.longest, step: work.step, draw: workOf(work, DRAW_PARTS), work, ...gl });
    this.last = { at, beat };
    this.drew = false;
    this.longest = own;
    this.before = this.refused = 0;
  }
}
