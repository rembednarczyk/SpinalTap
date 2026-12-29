import { EMPTY_INPUT, type InputFrame, pendingScene } from "@seki/core";
import { type RenderSync, SIM_HZ, type Simulation, freeHands, openTalk } from "@seki/sim";
import { type UiStore, patchUi } from "@seki/ui";
import type { Controllers } from "./controllers/compose";
import { isCalm } from "./controllers/hud-sync";
import { noticeMapUpdate } from "./controllers/loading-controller";
import type { SessionScreen } from "./session-screen";
import type { SessionTiles, TilesAt } from "./session-deps";
import { drawWorld } from "./world-view";

export interface SessionLoopDeps {
  readonly ui: UiStore;
  readonly renderSync: RenderSync;
  readonly sim: () => Simulation;
  readonly controllers: () => Controllers;
  readonly screen: SessionScreen;
  /** The map's tiles streamed round the player (ADR-0115 B3c6d3); the whole city without. */
  readonly tiles?: SessionTiles;
  /** A tile round the player would not come (ADR-0115 B3c6d3b, U1 of v1643): the loading screen names it, with a retry and the way to the title. */
  readonly stalled?: (at: TilesAt, tiles: readonly string[]) => void;
  /** Whether the map on the server was deployed anew since the tiles' index (ADR-0115 B3c8d4): the notice to save and reload. */
  readonly mapUpdated?: () => boolean;
}

/**
 * One step and one frame of the running game (ADR-0031, a part of `GameSession`): the input
 * through the controllers into the simulation, then the world, the HUD and the preview drawn.
 */
export class SessionLoop {
  /** Frames the picture held for tiles round the player not in yet (`holding`): the browser's check of the hysteresis band, v1657 (ADR-0115 B3c8d3). */
  heldFrames = 0;
  /** The last game a step or a command of which was cut short by an error (`broken`). */
  private failed: Simulation | null = null;
  /** The last frame prepared shows the world as it is, not the one held for tiles on their way. */
  private current = false;

  constructor(private readonly deps: SessionLoopDeps) {}

  step(input: InputFrame): void {
    const { screen } = this.deps;
    // A hold of the interact key on a body (ADR-0119 E3) ends without effect when a panel takes the
    // controls (the phone, the character menu): the empty frame below is no letting go of the key.
    const { session } = this.deps.sim();
    if (!screen.inControl) session.bodyHold = null;
    session.street2.panelUp = !screen.inControl;
    if (!this.running) return;
    this.command(() => this.play(input));
  }

  /** Runs `work` on the running game: a step, or a command of the UI between two (G-2190). Cut short by an error, it leaves that game `broken`. */
  command<T>(work: () => T): T {
    const simulation = this.deps.sim();
    try {
      return work();
    } catch (e) {
      this.failed = simulation;
      throw e;
    }
  }

  /**
   * An error cut a step of the running game or a command to it short (G-2180, G-2190): its systems, the conversation or the controllers may have
   * done half of it, and the steps after it go on from there. It holds until another game takes this one's place.
   */
  get broken(): boolean {
    return this.failed === this.deps.sim();
  }

  private play(input: InputFrame): void {
    const { screen, ui } = this.deps;
    const c = this.deps.controllers();
    // While she wakes (a new game's first seconds) the player waits for her to stand.
    const frame = screen.inControl && !c.wake.holding ? c.hack.withTouchScan(input) : EMPTY_INPUT;
    // The interact key on a takedown's target or a body is a command for this very step (ADR-0065).
    c.takedown.input(frame);
    c.carry.input(frame);
    this.deps.sim().step(frame);
    c.metro.tick(1 / SIM_HZ);
    c.radio.tick(1 / SIM_HZ);
    c.dialogue.tick(1 / SIM_HZ);
    if (screen.inControl) c.wake.tick(1 / SIM_HZ);
    patchUi(ui, { scanning: screen.inControl && c.hack.scanning(input) });
    this.playPendingRecall();
    this.showEndScreen();
    c.hints.step(screen.inControl, c.character.isOpen);
    c.autosave.step();
  }

  render(alpha: number): void {
    const c = this.deps.controllers();
    c.character.renderPreview();
    const at = this.focus();
    // The picture holds while the tiles round her come in: the scenery would read the chunks of those not in yet.
    const holding = this.holding();
    this.current = !holding;
    if (holding) this.heldFrames++;
    if (!holding) drawWorld(this.deps.renderSync, this.deps.sim(), alpha);
    // Behind the title there is no picture to hold, the way there cleared it (G-2043): the city of the tiles there are (G-2166).
    else if (this.deps.screen.screen === "title") drawWorld(this.deps.renderSync, this.deps.sim(), alpha, (at) => this.deps.tiles!.holds(at));
    // After the rings moved, and not while the picture holds (ADR-0115 B3c8d): the renderer's rings are still round
    // where she was then, and the tiles there are its to read (the drones' planner, the scenery) till they move.
    if (at) this.pump(at, !holding);
    c.weather.frame();
    c.hud.frame();
  }

  /** The frame `render` prepared is on the screen, whole: the autosave's moment. */
  pictureDrawn(): void {
    if (this.current) this.deps.controllers().autosave.drawn(this.running);
  }

  /** The simulation steps: playing, no panel up that stands the clock, and the tiles round her in. */
  get running(): boolean {
    return this.deps.screen.running && !this.holding();
  }

  /**
   * The world on the screen stands (G-1941): a game under way that does not step, whatever stops it. Not the title,
   * whose city goes on behind it (G-2043), nor death, where she still falls.
   */
  get still(): boolean {
    const { screen } = this.deps.screen;
    return (screen === "playing" || screen === "paused") && !this.running;
  }

  /** Asks for the tiles round `at`; one that would not come stops the game on the loading screen, which names it, instead of a picture that holds without a word. */
  private pump(at: TilesAt, letGo: boolean): void {
    const tiles = this.deps.tiles;
    if (!tiles) return;
    tiles.pump(at, letGo);
    // While the game still plays, so the player may save before the tiles of the old map run out (B3c8d4).
    noticeMapUpdate(this.deps.ui, this.deps.mapUpdated);
    if (this.deps.screen.screen !== "playing") return;
    const stuck = tiles.stuck(at);
    if (stuck.length > 0) this.deps.stalled?.(at, stuck);
  }

  /** Where the game wants its tiles: the player, or on a metro ride the destination's platform she rides to (as the scenery). */
  private focus(): TilesAt | null {
    const simulation = this.deps.sim();
    return simulation.player()?.position ?? simulation.session.passenger?.position ?? null;
  }

  /**
   * The game holds while a tile wanted round her is not in (ADR-0115 B3c6d3; World Partition's "block on slow
   * streaming"): no step and no scenery read a chunk whose tile is on its way, and the next frame asks again.
   */
  private holding(): boolean {
    const tiles = this.deps.tiles;
    const at = tiles ? this.focus() : null;
    return at !== null && !tiles!.ready(at);
  }

  syncHud(): void {
    this.deps.controllers().hud.sync();
  }

  /**
   * A recovered memory plays as a flashback as soon as the player is free again (after the
   * conversation or the clinic that triggered it), and so do the openings of acts II and III and
   * the epilogue: on her feet, as a street scene, not at the wheel or in the air (G-2146). Driven
   * by domain state, so it survives a save.
   */
  private playPendingRecall(): void {
    const simulation = this.deps.sim();
    if (!this.deps.screen.inControl || simulation.session.gameOver) return;
    const scene = pendingScene(simulation.domain);
    const player = simulation.player();
    if (!scene || !player || this.deps.controllers().dialogue.isUndrawn(scene) || !isCalm(simulation) || !freeHands(simulation, player)) return;
    // A talk with nobody: whoever is in focus does not play it, nor does their prompt come back after it (G-2128).
    openTalk(simulation.session);
    simulation.bus.emit("InteractionFocusChanged", { targetId: null, prompt: null });
    this.deps.controllers().dialogue.open(scene);
  }

  /** After the epilogue's conversation, the end screen once (ADR-0095 stage 2). */
  private showEndScreen(): void {
    const simulation = this.deps.sim();
    if (!this.deps.screen.inControl || simulation.session.gameOver || !isCalm(simulation)) return;
    this.deps.controllers().endScreen.showIfDue();
  }
}
