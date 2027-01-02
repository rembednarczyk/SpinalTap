import type { AudioListenerPose, ClockPort, Transform } from "@seki/core";
import { FixedStepLoop, type LoopCallbacks, type Simulation, playerFootstep } from "@seki/sim";
import { type CkStageSink, feedCkStage } from "./presenters/ck-stage-feed";

/*
 * The world of the running game over a frame of the browser (`main.tsx`): whether it moves is asked of the session in
 * one place (`GameSession.running`, `still`), for the picture's place between two steps, for every clock the renderer
 * moves the world by and for what is heard of it. So a pause, a menu that stands the clock and a wait for the map's
 * tiles stop all of it alike, and a new view needs no word about them (G-1941).
 */

/** What a frame asks of the session. */
export interface FrameSession {
  /** The simulation steps. */
  readonly running: boolean;
  /** The world on the screen stands: a game under way that does not step. */
  readonly still: boolean;
  readonly sim: Pick<Simulation, "domain" | "player" | "seed" | "clock">;
}

/** The renderer's part in a frame (`BabylonRenderer`). */
export interface WorldRenderer {
  /** The stage before Centrum Kultury (ADR-0111 stage 3a): the film's beam and picture, the light of what is on. */
  readonly ckStage: CkStageSink;
  /** The carp over Neon Koi (ADR-0143 P4) and its hologram: by the game's clock, so they stand with it. */
  readonly props?: { readonly koi: { setClock(seconds: number): void } };
  frame(dt: number, figures: number, world: number): void;
}

/** The game's loop: while the simulation does not step, the picture holds where it was between its last two steps. */
export const gameLoop = (clock: ClockPort, session: Pick<FrameSession, "running">, callbacks: Omit<LoopCallbacks, "stands">): FixedStepLoop =>
  new FixedStepLoop(clock, { ...callbacks, stands: () => !session.running });

/**
 * The renderer's frame of `dt` seconds: the city, its lights and the weather go by it, the world by the same, or by
 * nothing while it stands. `stepped`: the figures' clock of a test's snapshot (ADR-0128 stage 2), null in the game.
 */
export const moveWorld = (renderer: WorldRenderer, session: Pick<FrameSession, "still" | "sim">, dt: number, stepped: number | null = null): void => {
  feedCkStage(renderer.ckStage, session.sim);
  renderer.props?.koi.setClock(session.sim.clock.seconds);
  const world = session.still ? 0 : dt;
  renderer.frame(dt, stepped ?? world, world);
};

/** What draws the scene, and tells when the card has room for a frame (`Stage`). */
export interface PictureStage {
  readonly scene: { render(): void };
  readonly pacer: { readonly canDraw: boolean; drawn(): void };
}

/** What the character menu is drawn on (`Stage`). */
export interface MenuStage extends Pick<PictureStage, "pacer"> {
  readonly engine: { getDeltaTime(): number };
  readonly wholeCanvas: (draw: () => void) => void;
}

/**
 * Draws the game and tells the session once the picture is whole: only then is what it shows worth an autosave (G-2190).
 * False when the card has no room for a frame (G-029); not `paced`, the reference still, is drawn as it comes.
 */
export const drawPicture = ({ scene, pacer }: PictureStage, session: { pictureDrawn(): void }, paced: boolean): boolean => {
  if (paced && !pacer.canDraw) return false;
  scene.render();
  if (paced) pacer.drawn();
  session.pictureDrawn();
  return true;
};

/**
 * Draws the character menu in place of the game, straight to the whole canvas, also where the game's picture is smaller
 * (ADR-0079 K2). It waits for the card as the game does (G-029, G-031): it redraws every frame.
 */
export const drawMenu = ({ engine, pacer, wholeCanvas }: MenuStage, preview: { render(dt: number): void }): void => {
  if (!pacer.canDraw) return;
  wholeCanvas(() => preview.render(engine.getDeltaTime() / 1000));
  pacer.drawn();
};

/** The audio's part in a frame (`SynthAudio`). */
export interface WorldAudio {
  setListener(pose: AudioListenerPose): void;
  hold(on: boolean): void;
}

/** The figure the camera follows, as drawn. */
export interface HeardFigure {
  readonly cameraTargetTransform: Transform | null;
  readonly footfalls: { take(): number };
}

/**
 * What is heard of the world from where she is. Her footfalls in the picture lead the footsteps' sound (user notes of
 * 18.11); her gait, stats and clothes make the step itself (user notes of 13.12). While the simulation does not step
 * she has no speed, so no step sounds.
 */
export const hearWorld = (audio: WorldAudio, session: FrameSession, figure: HeardFigure): void => {
  audio.hold(session.still);
  const her = figure.cameraTargetTransform;
  if (!her) return;
  const body = session.sim.player();
  const step = body ? playerFootstep(session.sim.domain, body) : undefined;
  audio.setListener({ position: her.position, yaw: her.yaw, speed: session.running ? her.speed : 0, footfalls: figure.footfalls.take(), ...(step ? { step } : {}) });
};
