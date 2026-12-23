import type { Engine, Scene } from "../babylon";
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
  /** The longest of those turns: what it takes past the screen's period costs a whole period more. */
  readonly turn: number;
  /** Of it the simulation's steps (`step`) and the scene's drawing calls. */
  readonly step: number;
  readonly draw: number;
}

export interface FrameCostDeps {
  readonly engine: Pick<Engine, "onBeginFrameObservable" | "onEndFrameObservable">;
  readonly scene: Pick<Scene, "onBeforeRenderObservable" | "onAfterRenderObservable">;
  /** The engine's WebGL2 context, null without one (WebGL1, tests): no work counted, no card's time. */
  readonly gl: (WatchedGl & TimerGl) | null;
  readonly clock: () => number;
  readonly onFrame: (frame: FrameRecord) => void;
  /** The card's time of a frame, a few frames late. */
  readonly onGpu: (ms: number) => void;
}

const NO_WORK: GlWork = { programs: 0, names: [], buffers: 0, bufferBytes: 0, textures: 0 };

/** Where each frame's time goes (ADR-0079 E3b, `?koszt=`): the processor's parts, the card's time where given, the new GL objects. */
export class FrameCost {
  private readonly watch: GlWatch | null;
  private readonly gpu: GpuTimer;
  private last: number | null = null;
  private turn = 0;
  private drawFrom = 0;
  private drew = false;
  private cpu = 0;
  private longest = 0;
  private stepped = 0;
  private draw = 0;

  constructor(private readonly deps: FrameCostDeps) {
    const { engine, scene, gl, clock } = deps;
    this.watch = gl ? new GlWatch(gl) : null;
    this.gpu = new GpuTimer(gl, deps.onGpu);
    this.turn = clock();
    engine.onBeginFrameObservable.add(() => {
      this.turn = clock();
      this.gpu.poll();
    });
    scene.onBeforeRenderObservable.add(() => {
      this.drawFrom = clock();
      this.gpu.begin();
    });
    scene.onAfterRenderObservable.add(() => {
      this.gpu.end();
      this.draw += clock() - this.drawFrom;
      this.drew = true;
    });
    engine.onEndFrameObservable.add(() => this.ended(clock()));
  }

  get gpuAvailable(): boolean {
    return this.gpu.available;
  }

  /** Runs a step of the simulation and counts its time. */
  step(run: () => void): void {
    const from = this.deps.clock();
    run();
    this.stepped += this.deps.clock() - from;
  }

  /** The page was out of sight: the time to its next frame is no frame's. */
  skip(): void {
    this.last = null;
  }

  private ended(now: number): void {
    this.cpu += now - this.turn;
    this.longest = Math.max(this.longest, now - this.turn);
    if (!this.drew) return;
    const work = this.watch?.take() ?? NO_WORK;
    if (this.last !== null) this.deps.onFrame({ at: now, ms: now - this.last, cpu: this.cpu, turn: this.longest, step: this.stepped, draw: this.draw, ...work });
    this.last = now;
    this.drew = false;
    this.cpu = this.longest = this.stepped = this.draw = 0;
  }
}
