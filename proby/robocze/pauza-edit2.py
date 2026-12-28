def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:60],s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
sub('packages/sim/src/loop/fixed-step-loop.ts',[
("""      if (this.stands()) this.stood ??= this.accumulator;
      if (this.stood !== null && !this.stands()) {
""","""      const stands = this.stands();
      if (stands) this.stood ??= this.accumulator;
      if (!stands && this.stood !== null) {
"""),
])
sub('packages/engine/src/audio/ambience.ts',[
("""  /** One scheduler step: drops and cars ahead, and the recorded rain once it is decoded. */
  tick(g: Graph, now: number): void {
    if (!this.ambience) return;
""","""  /** One scheduler step: drops and cars ahead, and the recorded rain once it is decoded; the car to come waits out the `held` seconds. */
  tick(g: Graph, now: number, held = 0): void {
    if (!this.ambience) return;
    this.nextCar += held;
"""),
])
sub('packages/engine/src/audio/w3-scape.ts',[
("""  /** One scheduler step: build near the sector, tear down far from it, the one-shots ahead. */
  tick(g: Graph, now: number): void {
""","""  /** One scheduler step: build near the sector, tear down far from it, the one-shots ahead; they wait out the `held` seconds. */
  tick(g: Graph, now: number, held = 0): void {
    this.nextArm += held;
    this.nextSteam += held;
"""),
])
sub('packages/engine/src/audio/room-scape.ts',[
("""  /** One scheduler step: build near an emitter, tear down far from all, the drips ahead. */
  tick(g: Graph, now: number): void {
""","""  /** One scheduler step: build near an emitter, tear down far from all, the drips ahead; they wait out the `held` seconds. */
  tick(g: Graph, now: number, held = 0): void {
    this.nextDrip += held;
"""),
])
sub('packages/engine/src/audio/soundscape-clock.ts',[
("""  private riding = false;

""","""  private riding = false;
  /** The world stands (`hold`). */
  private held = false;

"""),
("""  /** Starts rain, traffic, neon hum,""","""  /**
   * The world on the screen stands (a pause, G-1941) or goes on: standing, what its things sound one by one (a car
   * passing, W-3's arms and steam, a room's drips) is put off, not made up for; the rain, the loops and the music play on.
   */
  hold(on: boolean): void {
    this.held = on;
  }

  /** Starts rain, traffic, neon hum,"""),
("""    this.parts.files.update(Math.max(0, now - this.lastTick));
    const dt = Math.min(0.25, Math.max(0, now - this.lastTick));
""","""    const since = Math.max(0, now - this.lastTick);
    this.parts.files.update(since);
    const dt = Math.min(0.25, since);
    const held = this.held ? since : 0;
"""),
("    ambient.tick(g, now);","    ambient.tick(g, now, held);"),
("""      this.parts.w3.tick(g, now);
      this.parts.rooms.tick(g, now);""","""      this.parts.w3.tick(g, now, held);
      this.parts.rooms.tick(g, now, held);"""),
])
sub('packages/engine/src/audio/synth-audio.ts',[
("""  setMetroRide(riding: boolean): void {""","""  /** The world on the screen stands: its things sound nothing new till it goes on (`SoundscapeClock.hold`). */
  hold(on: boolean): void {
    this.clock.hold(on);
  }

  setMetroRide(riding: boolean): void {"""),
])
sub('packages/app/src/main.tsx',[
("import { FixedStepLoop, SIM_DT, playerFootstep } from \"@seki/sim\";","import { SIM_DT } from \"@seki/sim\";"),
("import { GameSession } from \"./game-session\";\n","import { GameSession } from \"./game-session\";\nimport { gameLoop, hearWorld, moveWorld } from \"./game-frame\";\n"),
("const loop = new FixedStepLoop(browserClock, {\n  update:","const loop = gameLoop(browserClock, session, {\n  update:"),
("""    session.render(alpha);
""","""    session.render(alpha);
    // Under the menu too, whose way out is next: the footsteps would go on by the last speed heard (G-1941).
    if (!session.running) hearWorld(audio, session, renderer);
"""),
("""    renderer.frame(dt, frames.simClock === null ? dt : Math.max(0, tick - frames.simClock) * SIM_DT);
    if (frames.simClock !== null) frames.simClock = tick;
    const player = renderer.cameraTargetTransform;
    // Her footfalls in the picture lead the footsteps' sound (user notes of 18.11); her gait, stats
    // and clothes make the step itself (user notes of 13.12).
    const body = player ? session.sim.player() : undefined;
    const step = body ? playerFootstep(session.sim.domain, body) : undefined;
    if (player) audio.setListener({ position: player.position, yaw: player.yaw, speed: player.speed, footfalls: renderer.footfalls.take(), ...(step ? { step } : {}) });
""","""    moveWorld(renderer, session, dt, frames.simClock === null ? null : Math.max(0, tick - frames.simClock) * SIM_DT);
    if (frames.simClock !== null) frames.simClock = tick;
    if (session.running) hearWorld(audio, session, renderer);
"""),
])
open('packages/app/src/game-frame.ts','w').write('''import type { AudioListenerPose, ClockPort, Transform } from "@seki/core";
import { FixedStepLoop, type LoopCallbacks, type Simulation, playerFootstep } from "@seki/sim";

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
}

/** The game's loop: while the simulation does not step, the picture holds where it was between its last two steps. */
export const gameLoop = (clock: ClockPort, session: Pick<FrameSession, "running">, callbacks: Omit<LoopCallbacks, "stands">): FixedStepLoop =>
  new FixedStepLoop(clock, { ...callbacks, stands: () => !session.running });

/**
 * The renderer's frame of `dt` seconds: the city, its lights and the weather go by it, the world by the same, or by
 * nothing while it stands. `stepped`: the figures' clock of a test's snapshot (ADR-0128 stage 2), null in the game.
 */
export const moveWorld = (renderer: { frame(dt: number, figures: number, world: number): void }, session: Pick<FrameSession, "still">, dt: number, stepped: number | null = null): void => {
  const world = session.still ? 0 : dt;
  renderer.frame(dt, stepped ?? world, world);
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
export const hearWorld = (audio: WorldAudio, session: FrameSession & { readonly sim: Pick<Simulation, "domain" | "player"> }, figure: HeardFigure): void => {
  audio.hold(session.still);
  const her = figure.cameraTargetTransform;
  if (!her) return;
  const body = session.sim.player();
  const step = body ? playerFootstep(session.sim.domain, body) : undefined;
  audio.setListener({ position: her.position, yaw: her.yaw, speed: session.running ? her.speed : 0, footfalls: figure.footfalls.take(), ...(step ? { step } : {}) });
};
''')
