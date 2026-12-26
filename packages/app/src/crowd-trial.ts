import { type BabylonRenderer, CrowdTrial, OUTLINE_PASSES, type PerfProbe, type Stage, type TrialLibrary, readLibrary, textureMemory } from "@seki/engine";
import type { FixedStepLoop } from "@seki/sim";
import { type createUiStore, translator } from "@seki/ui";
import type { CrowdTrialParams } from "./boot-params";
import { CrowdTrialPanel } from "./crowd-trial-panel";
import type { DebugApi } from "./debug-api";
import { FrameTimes } from "./frame-times";
import type { GameSession } from "./game-session";

/** The hour of the measurement. */
const HOUR = 20;
/** Textures of the character models a profile may hold (MiB, ADR-0076). */
const CAST_LIMIT: Readonly<Record<string, number>> = { low: 100, medium: 300, high: 300 };
const PANEL_MS = 500;
/** The frames of the start (the teleport, the tiles, the shaders) are not the crowd's: the measurement begins this much later. */
const SETTLE_MS = 10_000;

/** How many people `quality` stands for: today's cap of what is drawn (ADR-0050), 5 on low as counted for the trial. */
export const peopleOf = (people: CrowdTrialParams["people"], quality: string): number | null => (people === "quality" ? (quality === "low" ? 5 : 46) : people);

export interface CrowdTrialHost {
  readonly params: CrowdTrialParams;
  readonly quality: string;
  readonly stage: Stage;
  readonly renderer: BabylonRenderer;
  readonly debug: DebugApi;
  readonly session: GameSession;
  readonly loop: FixedStepLoop;
  readonly probe: PerfProbe;
  readonly ui: ReturnType<typeof createUiStore>;
}

/** Minutes from the clock "HH:MM" to the next full `hour`. */
export const minutesTo = (clock: string, hour: number): number => {
  const [h = 0, m = 0] = clock.split(":").map(Number);
  return (hour * 60 - (h * 60 + m) + 1440) % 1440;
};

const until = (ready: () => boolean): Promise<void> =>
  new Promise((resolve) => {
    const look = () => (ready() ? resolve() : void setTimeout(look, 100));
    look();
  });

/** A new game with the player at 20:00 on `spot`, else on the measurements' of the Rynek, seen from behind; the file that one is from. */
export const playOnSpot = async ({ debug, session }: Pick<CrowdTrialHost, "debug" | "session">, spot?: TrialLibrary["places"]["spot"]): Promise<TrialLibrary> => {
  const library = readLibrary(await (await fetch(new URL("crowd-trial/crowd-trial.bin", document.baseURI))).arrayBuffer());
  await until(() => debug.state().screen === "title" || debug.state().screen === "playing");
  if (debug.state().screen === "title") session.intents.newGame();
  await until(() => debug.state().screen === "playing");
  const wait = minutesTo(debug.state().clock, HOUR);
  if (wait > 0) debug.wait(wait);
  const { x, z, yaw } = spot ?? library.places.spot;
  await debug.tilesAt(x, z);
  debug.teleport(x, z, yaw);
  if (session.sim.domain.preferences.cameraMode !== "TPP") debug.step(1, { toggleCamera: true });
  return library;
};

/**
 * The crowd's feasibility trial (T0, `?tlum=`): starts a game of the trial's own seed, puts the player on the same spot
 * of the Rynek at 20:00 in every variant, draws the new crowd at its fixed points (or leaves today's) and measures.
 */
export const startCrowdTrial = async (host: CrowdTrialHost): Promise<void> => {
  const { params, stage } = host;
  const library = await playOnSpot(host);
  const trial = crowdOf(host, library);
  const measured = measure(stage.scene, trial, () => performance.now());
  Object.assign(window, { __crowdTrial: trial });
  setTimeout(() => measured.reset(), SETTLE_MS);
  if (params.panel) showPanel(host, trial, measured);
};

/** The times of the measurement, in one window: the whole frames' and the processor's on the crowd in each of them. */
export interface Measured {
  readonly times: FrameTimes;
  readonly cpu: FrameTimes;
  readonly reset: () => void;
}

/** Moves `trial` before each frame of `scene` and keeps every frame's times. */
export const measure = (scene: { readonly [K in "onBeforeRenderObservable" | "onAfterRenderObservable"]: { add(run: () => void): unknown } }, trial: Pick<CrowdTrial, "update"> | null, clock: () => number): Measured => {
  const [times, cpu] = [new FrameTimes(), new FrameTimes()];
  let last = clock();
  scene.onBeforeRenderObservable.add(() => {
    const now = clock();
    if (trial) cpu.add(now, trial.update(Math.min(0.1, (now - last) / 1000)));
    last = now;
  });
  scene.onAfterRenderObservable.add(() => times.drawn(clock()));
  return { times, cpu, reset: () => [times, cpu].forEach((t) => t.reset()) };
};

const crowdOf = ({ params, quality, stage, renderer }: CrowdTrialHost, library: TrialLibrary): CrowdTrial | null => {
  const people = peopleOf(params.people, quality);
  if (people === null) return null;
  return new CrowdTrial(
    {
      scene: stage.scene,
      materials: renderer.materials,
      shadow: params.shadow ? renderer.shadow : null,
      outline: params.outline,
      camera: renderer.rig.camera,
      lift: renderer.map.liftAt,
      now: () => performance.now(),
    },
    library,
    library.places.people.slice(0, people),
  );
};

const showPanel = ({ params, quality, stage, renderer, probe, ui }: CrowdTrialHost, trial: CrowdTrial | null, { times, cpu }: Measured): void => {
  const engine = stage.engine;
  const variant = new URLSearchParams(location.search).toString();
  const panel = new CrowdTrialPanel(document.body, () => {
    const sample = probe.sample();
    const memory = textureMemory(engine, renderer.loading.castTextures());
    // Today's crowd: the colour, the outline and the line art's geometry buffer.
    const passes = 1 + OUTLINE_PASSES + (stage.scene.geometryBufferRenderer ? 1 : 0);
    const mesh = stage.scene.getMeshByName("crowd");
    const drawn = params.people === null && mesh?.isEnabled() ? mesh : null;
    return {
      variant,
      quality,
      render: `${engine.getRenderWidth()}x${engine.getRenderHeight()}`,
      screen: `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}`,
      times,
      cpu,
      cost: trial?.cost ?? null,
      today: { drawCalls: drawn ? passes : 0, triangles: drawn ? (drawn.getTotalIndices() / 3) * passes : 0 },
      scene: { drawCalls: sample.drawCalls, triangles: sample.activeTriangles },
      castBytes: memory.cast,
      allTextureBytes: memory.all,
      limitMiB: CAST_LIMIT[quality] ?? 300,
    };
  }, translator(ui.getState().settings.locale));
  setInterval(() => panel.show(), PANEL_MS);
};
