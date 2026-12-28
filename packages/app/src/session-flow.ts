import { type DifficultyProfile, type DomainEvents, type EventBus, type SaveSnapshot, textRef } from "@seki/core";
import type { NarrativeRuntime } from "@seki/narrative";
import { PLAYER_SPAWN, type RenderSync, Simulation, savedChunks } from "@seki/sim";
import { patchUi } from "@seki/ui";
import type { Controllers } from "./controllers/compose";
import type { LoadingController } from "./controllers/loading-controller";
import { pushToastTimed } from "./controllers/shared";
import type { FlowIntents } from "./intents";
import type { GameSessionDeps, TilesAt } from "./session-deps";
import { leaveGame, takeGame } from "./session-parts";
import type { SessionScreen } from "./session-screen";

export interface SessionFlowDeps {
  readonly session: GameSessionDeps;
  readonly bus: EventBus<DomainEvents>;
  readonly narrative: NarrativeRuntime;
  readonly renderSync: RenderSync;
  readonly screen: SessionScreen;
  readonly loading: LoadingController;
  readonly controllers: () => Controllers;
  /** Draws a frame (`SessionLoop.render`): the new simulation is on screen at once. */
  readonly render: (alpha: number) => void;
  /**
   * The simulation the session starts with, behind the title screen; made on first use when the session's tiles
   * do not hold the new game's start (a boot elsewhere, ADR-0115 B3c6d3), so a load there needs no other tiles.
   */
  readonly initial: Simulation | (() => Simulation);
}

/** Where a save starts: the player's place, with the chunks its sleepers come back by (`savedChunks`). */
const startOf = (snapshot: SaveSnapshot): TilesAt => {
  const at = snapshot.entities.find((e) => e.key === "player")?.position ?? PLAYER_SPAWN.position;
  return { x: at.x, z: at.z, chunks: savedChunks(snapshot.entities) };
};

/** What the game left keeps in the HUD's store: its messages, the scanner on, the hits whose red would flash again with the next HUD. */
const NOTHING_LEFT = { prompt: null, toasts: [], scanning: false, hurtFlash: 0 } as const;

/**
 * The course of a game (ADR-0031, a part of `GameSession`): it owns the running simulation and
 * replaces it on a new game or a load, pauses and resumes, and goes back to the title. A start
 * plays behind the loading screen (ADR-0057).
 */
export class SessionFlow implements FlowIntents {
  private simulation: Simulation | (() => Simulation);
  /** The number of the start asked for last (`askStart`). */
  private asked = 0;
  /** The number of the running game (`thisGame`). */
  private game = 0;

  constructor(private readonly deps: SessionFlowDeps) {
    this.simulation = deps.initial;
  }

  get sim(): Simulation {
    if (typeof this.simulation === "function") this.simulation = this.simulation();
    return this.simulation;
  }

  /** True while a new game or a load waits behind the loading screen (ADR-0057). */
  get preparing(): boolean {
    return this.deps.loading.loading;
  }

  /**
   * A start is asked for: a new game, a load, a start save, or the way to the title, which voids the ones before it.
   * The answer tells whether it is still the last one, for a start that first waits for the storage (G-1990).
   */
  askStart(): () => boolean {
    const mine = ++this.asked;
    return () => mine === this.asked;
  }

  /**
   * For work of the running game that ends later (a ticket waiting for its tiles): the answer tells whether that game
   * still runs, neither replaced nor left for the title (G-1993). Apart from `askStart`: a load that comes to nothing,
   * from an empty slot, is asked for too and takes nothing away from the game that goes on.
   */
  thisGame(): () => boolean {
    const mine = this.game;
    return () => mine === this.game;
  }

  /** A new game on `difficulty` (ADR-0066), chosen before the loading screen; "normal" without. */
  newGame(difficulty?: DifficultyProfile): void {
    this.askStart();
    this.withTilesAt(PLAYER_SPAWN.position, () => this.startNewGame(difficulty));
  }

  private startNewGame(difficulty?: DifficultyProfile): void {
    const { seed, crowd, traffic, ui } = this.deps.session;
    const next = Simulation.create({ seed: seed(), bus: this.deps.bus, crowd: crowd ?? "off", traffic: traffic ?? crowd ?? "off", ...(difficulty ? { difficulty } : {}) });
    this.deps.narrative.resetState();
    this.replaceSimulation(next);
    this.deps.controllers().hints.start();
    // Keys, not sentences: the card follows a language switch while it is up (G-466).
    this.startPlaying(() => {
      pushToastTimed(ui, "system", textRef("newGame.place"), textRef("newGame.intro"));
      if (this.deps.session.wake) this.deps.controllers().wake.start();
    });
  }

  /** Asks again for the map's tiles the loading screen names as not loaded (ADR-0115 B3c6d3). */
  retryLoading(): void {
    this.deps.loading.retry();
  }

  resume(): void {
    if (this.deps.screen.screen === "paused") this.deps.screen.set("playing");
  }

  pause(): void {
    if (!this.deps.screen.inControl) return;
    // A difficulty that waited for the end of a fight may be in force by now (ADR-0066).
    this.deps.controllers().difficulty.sync();
    // The pause menu's Wait is off, with its reason, in a fight, an alarm or a pursuit.
    this.deps.controllers().wait.sync();
    this.deps.screen.set("paused");
  }

  quitToTitle(): void {
    this.askStart();
    this.game++;
    this.deps.loading.cancel();
    leaveGame(this.deps.controllers());
    // The city goes on behind the title, without the game's effects on the screen (G-2043): they go as with a change of
    // games, and the views come back with the next frame.
    this.deps.renderSync.reset();
    // The game's messages stay with it: the title shows its own (G-1989).
    patchUi(this.deps.session.ui, NOTHING_LEFT);
    this.deps.screen.set("title");
    void this.deps.controllers().saves.refreshSlots();
  }

  /**
   * Replaces the running game with `snapshot`, ink state included: a load without the slot.
   * It plays behind the loading screen (ADR-0057) unless `prepare` is false (the debug jump);
   * `play` runs once the game is on screen (a start save's card, ADR-0082).
   */
  restore(snapshot: SaveSnapshot, prepare = true, play: () => void = () => {}): void {
    this.withTilesAt(startOf(snapshot), () => this.restoreNow(snapshot, prepare, play));
  }

  private restoreNow(snapshot: SaveSnapshot, prepare: boolean, play: () => void): void {
    const { session, narrative } = this.deps;
    // Whatever can throw comes before anything of the running game is let go of, so that a save that will not build
    // (G-1992) or whose ink will not load (G-1991) leaves it whole.
    const next = Simulation.fromSnapshot(snapshot, this.deps.bus, session.crowd ?? "off", session.traffic ?? session.crowd ?? "off");
    if (snapshot.narrative) narrative.loadState(snapshot.narrative);
    else narrative.resetState();
    this.replaceSimulation(next);
    if (prepare) this.startPlaying(play);
    else {
      this.deps.loading.cancel();
      this.deps.screen.set("playing");
      play();
    }
  }

  /**
   * Starts the game at `at` once the map's tiles round it are in (ADR-0115 B3c6d3): at once when they are (or the
   * whole city is), else behind the loading screen's first stage, which brings them in.
   */
  private withTilesAt(at: TilesAt, start: () => void): void {
    const tiles = this.deps.session.tiles;
    if (!tiles || tiles.ready(at)) start();
    else this.deps.loading.bringTiles(at, tiles, start);
  }

  /** Into the game through the loading screen, where the renderer prepares the start (ADR-0057). */
  private startPlaying(play: () => void = () => {}): void {
    const at = this.sim.player()?.position ?? { x: 0, y: 0, z: 0 };
    this.deps.loading.start(at, play);
  }

  /**
   * `next` takes the running game's place, its ink already read, in phases (H1): the parts leave the old game while it
   * still runs, the renderer clears, and only then they start over in the new one (`SESSION_PARTS`), so that what
   * `clear` turned off and the new game still has (the overdrive's look, the metro car) comes back after it. The frame
   * is last.
   */
  private replaceSimulation(next: Simulation): void {
    const c = this.deps.controllers();
    this.game++;
    leaveGame(c);
    this.deps.renderSync.reset();
    this.simulation = next;
    takeGame(c, next);
    this.deps.session.render.setCameraMode(next.domain.preferences.cameraMode);
    patchUi(this.deps.session.ui, NOTHING_LEFT);
    this.deps.render(0);
  }
}
