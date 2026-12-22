import { type BabylonRenderer, type PerfProbe, type PreviewStage, type Stage, captureFrame } from "@seki/engine";
import type { FixedStepLoop } from "@seki/sim";
import type { UiStore } from "@seki/ui";
import { type DebugApi, createDebugApi } from "./debug-api";
import type { GameSession } from "./game-session";

/** What the frame loop and the debug API share: the loop writes the first two, the API the clock. */
export interface FrameLog {
  /** Frames drawn after the renderer updated its camera and city in them (debug `frames()`, G-013). */
  drawn: number;
  /** The FPP viewmodel's aim in the last frame drawn, which `capture()` reads (not in a frame posed but skipped). */
  viewAim: number;
  /**
   * The sim's tick the last frame was drawn at while the figures run on the simulation's clock (debug
   * `simClock`, ADR-0128 stage 2), else null: each frame then moves their walks, eases and idles by the
   * steps since the last one, none without a step, so a frozen game settles on the same picture each run.
   */
  simClock: number | null;
}

export const createFrameLog = (): FrameLog => ({ drawn: 0, viewAim: 0, simClock: null });

/** The renderer as the debug API reads it. */
export interface DebugRenderer {
  readonly rig: Pick<BabylonRenderer["rig"], "setReferenceView"> & {
    readonly camera: { readonly position: { readonly x: number; readonly y: number; readonly z: number }; readonly rotation: { readonly x: number; readonly y: number } };
  };
  readonly stats: Pick<BabylonRenderer["stats"], "dressedCount" | "modelsLoading" | "citySettled" | "wetProbeRenders">;
  readonly grading: { readonly pipeline: { readonly grain: { animated: boolean } } };
  readonly vehicles: {
    readonly own: Pick<BabylonRenderer["vehicles"]["own"], "rear"> & { readonly hand: { readonly side: number } };
    readonly indicators: { readonly drawn: number };
  };
}

export interface DebugParts {
  readonly session: GameSession;
  readonly ui: UiStore;
  readonly loop: FixedStepLoop;
  readonly stage: Stage;
  readonly renderer: DebugRenderer;
  readonly preview: Pick<PreviewStage, "state">;
  readonly probe: Pick<PerfProbe, "sample">;
  readonly frames: FrameLog;
  readonly reference: boolean;
}

/** The debug API (`window.__seki`) over the running game: the session's part, and what only the renderer knows. */
export const wireDebug = ({ session, ui, loop, stage, renderer, preview, probe, frames, reference }: DebugParts): DebugApi => {
  const debug = createDebugApi(session, ui, loop, () => probe.sample(), (position, target) => renderer.rig.setReferenceView(position, target), {
    dressed: () => renderer.stats.dressedCount,
    cameraY: () => renderer.rig.camera.position.y,
    preview: () => preview.state,
    modelsLoading: () => renderer.stats.modelsLoading,
    citySettled: () => renderer.stats.citySettled,
  });
  debug.capture = () => captureFrame(stage);
  debug.camera = () => {
    const { position: p, rotation: r } = renderer.rig.camera;
    return { x: p.x, y: p.y, z: p.z, yaw: r.y, pitch: r.x };
  };
  debug.frames = () => frames.drawn;
  debug.simClock = (on) => {
    frames.simClock = on ? session.sim.tick : null;
    // The film grain is drawn afresh each frame; held, its pattern stays (the reference frame has none).
    if (!reference) renderer.grading.pipeline.grain.animated = !on;
  };
  debug.viewAim = () => frames.viewAim;
  debug.ownLamps = () => {
    const id = session.sim.session.driving;
    const rear = id === null ? null : renderer.vehicles.own.rear(id, 0);
    return rear && { side: renderer.vehicles.own.hand.side, tail: rear.tail, reversing: rear.backwards, drawn: renderer.vehicles.indicators.drawn };
  };
  debug.probeRenders = () => renderer.stats.wetProbeRenders;
  return debug;
};
