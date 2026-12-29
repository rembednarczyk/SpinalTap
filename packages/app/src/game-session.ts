import {
  type ActivityId,
  type BreachDaemonId,
  type DifficultyProfile,
  type DomainEvents,
  type EntityId,
  EventBus,
  type InputFrame,
  type MetroStationId,
  type SaveSnapshot,
} from "@seki/core";
import { NarrativeRuntime } from "@seki/narrative";
import { PLAYER_SPAWN, RenderSync, Simulation, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { type Screen, type UiIntents, patchUi } from "@seki/ui";
import { type Controllers, createControllers } from "./controllers/compose";
import { LoadingController } from "./controllers/loading-controller";
import type { SaveController } from "./controllers/save-controller";
import type { StartSaveController } from "./controllers/start-save-controller";
import { buildCityMap } from "./city-map";
import { narrativeNumber, narrativeText } from "./content-text";
import { composeIntents } from "./intents";
import type { GameSessionDeps, SessionTiles } from "./session-deps";
import { SessionFlow } from "./session-flow";
import { SessionLoop } from "./session-loop";
import { SessionScreen } from "./session-screen";

export { RECALL_CALM_TICKS } from "./controllers/hud-sync";
export type { GameSessionDeps, HintsHost, SettingsHost } from "./session-deps";

/** The saves of a session (`SaveController`): slots, files and the snapshot of the running game. */
export type SessionSaves = Pick<
  SaveController,
  "save" | "load" | "exportSave" | "exportAsync" | "importSave" | "importAsync" | "canSave" | "snapshot" | "saveAsync" | "loadAsync" | "refreshSlots"
>;

/** What only the debug API opens by hand (`debug-api.ts`); the simulation opens them by interaction. */
export interface SessionDebug {
  /** Shows the breach minigame for a terminal. */
  openBreach(terminalKey: string, daemons?: readonly BreachDaemonId[]): void;
  /** Shows the line map of a kiosk. */
  openMetro(from: MetroStationId): void;
  /** Shows a character doing `activity` (the NPC preview, ADR-0128: a carrier before any routine carries), until the simulation gives it another. */
  showActivity(id: EntityId, activity: ActivityId | null): void;
}

/**
 * Application service: the facade of a running game for `main.tsx`, the debug API and the UI
 * (ADR-0031). Its parts: `SessionFlow` (the simulation, new game, pause, load), `SessionLoop`
 * (step and frame), `SessionScreen` (the screen and the panels), the saves (`SaveController`);
 * the other intents come from the controllers, composed in `intents.ts`. Contains no browser
 * or Babylon code, so the whole M0 loop runs headless.
 */
export class GameSession {
  readonly bus = new EventBus<DomainEvents>();
  /** Everything the UI can ask: the session's own intents and each controller's part. */
  readonly intents: UiIntents;
  readonly narrative: NarrativeRuntime;
  /** Saving and loading slots, save files, the snapshot. */
  readonly saves: SessionSaves;
  /** The start saves of the new game's setup (ADR-0082: W-3's slice at level 12). */
  readonly starts: Pick<StartSaveController, "startW3Slice" | "startW3SliceAsync">;
  readonly debug: SessionDebug;
  /** The map's tiles round the player (ADR-0115 B3c6d3), null when the whole city is in (tests, tools). */
  readonly tiles: SessionTiles | null;
  private readonly flow: SessionFlow;
  private readonly loop: SessionLoop;
  private readonly view: SessionScreen;
  private readonly c: Controllers;

  constructor(deps: GameSessionDeps) {
    this.tiles = deps.tiles ?? null;
    // The ink in the player's language from the start, the narrative's own words (speakers' roles,
    // a contract's variation) in the language of the moment (ADR-0056).
    this.narrative = new NarrativeRuntime(deps.story, (cmd) => this.flow.sim.enqueue(cmd), {
      locale: deps.ui.getState().settings.locale,
      text: narrativeText(() => deps.ui.getState().settings.locale),
      number: narrativeNumber(() => deps.ui.getState().settings.locale),
    });
    // Lublin's terrain, surfaces, buildings and furniture are drawn by chunk in two rings round the player (ADR-0045, ADR-0115).
    const renderSync = new RenderSync(deps.render, deps.scenery === false ? [] : WORLD_SCENERY_CATALOG);
    const create = () => Simulation.create({ seed: deps.seed(), bus: this.bus, crowd: deps.crowd ?? "off", traffic: deps.traffic ?? deps.crowd ?? "off" });
    // Behind the title, at the new game's start; made when first asked for if the tiles round it are not in (ADR-0115 B3c6d3).
    const initial = !deps.tiles || deps.tiles.ready(PLAYER_SPAWN.position) ? create() : create;
    // The whole city (ADR-0045): Lublin's streets, buildings and names under the game's decks and links (ADR-0021).
    patchUi(deps.ui, { map: buildCityMap() });
    const controllers = () => this.c;
    const view = (this.view = new SessionScreen({ ui: deps.ui, controllers }));
    // The loading screen in front of a new game and a load (ADR-0057), and in the game while a tile would not come (ADR-0115 B3c6d3b).
    const mapUpdated = deps.mapUpdated ? { mapUpdated: deps.mapUpdated } : {};
    const loading = new LoadingController({ render: deps.render, ui: deps.ui, setScreen: (screen) => view.set(screen), ...mapUpdated });
    const tiles = deps.tiles;
    this.loop = new SessionLoop({ ui: deps.ui, renderSync, sim: () => this.flow.sim, controllers, screen: view, ...mapUpdated, ...(tiles ? { tiles, stalled: (at, stuck) => loading.stall(at, tiles, stuck) } : {}) });
    const render = (alpha: number) => this.loop.render(alpha);
    this.flow = new SessionFlow({ session: deps, bus: this.bus, narrative: this.narrative, renderSync, screen: view, loading, controllers, render, initial });
    this.c = createControllers(deps, {
      bus: this.bus,
      narrative: this.narrative,
      sim: () => this.flow.sim,
      screen: () => view.screen,
      inControl: () => view.inControl,
      setScreen: (screen) => view.set(screen),
      interrupt: () => view.interruptDialogue(),
      restore: (snapshot, play) => this.flow.restore(snapshot, true, play),
      askStart: () => this.flow.askStart(),
      thisGame: () => this.flow.thisGame(),
      broken: () => this.loop.broken,
    });
    const c = this.c;
    this.saves = c.saves;
    this.starts = c.starts;
    this.debug = { openBreach: (key, daemons) => c.hack.openBreach(key, daemons), openMetro: (from) => c.metro.open(from, false), showActivity: (id, activity) => deps.render.setActivity?.(id, activity) };
    this.intents = composeIntents({ flow: this.flow, saves: c.saves, parts: view, run: (work) => this.loop.command(work) }, c, () => this.flow.sim);
    void c.saves.refreshSlots();
  }

  get sim(): Simulation {
    return this.flow.sim;
  }

  /** Frames the picture held for the tiles round the player (`SessionLoop.heldFrames`, ADR-0115 B3c8d3). */
  get heldFrames(): number {
    return this.loop.heldFrames;
  }

  get screen(): Screen {
    return this.view.screen;
  }

  /** True while the player is in control (playing, no dialogue, no menu). */
  get inControl(): boolean {
    return this.view.inControl;
  }

  /** The clock runs: playing, with no menu or panel up that stands it, and the tiles round her in. */
  get running(): boolean {
    return this.loop.running;
  }

  /** The world on the screen stands (`SessionLoop.still`): nothing of it moves nor sounds a step. */
  get still(): boolean {
    return this.loop.still;
  }

  /** The character menu is open; the app draws the preview instead of the game. */
  get characterScreenOpen(): boolean {
    return this.view.characterScreenOpen;
  }

  /** True while a new game or a load waits behind the loading screen (ADR-0057). */
  get preparing(): boolean {
    return this.flow.preparing;
  }

  step(input: InputFrame): void {
    this.loop.step(input);
  }

  render(alpha: number): void {
    this.loop.render(alpha);
  }

  /** The frame `render` prepared is drawn, whole (`drawPicture`). */
  pictureDrawn(): void {
    this.loop.pictureDrawn();
  }

  /** A frame threw, as the page's loop tells (`runFrames`). */
  pictureLost(): void {
    this.c.autosave.undrawn();
  }

  syncHud(): void {
    this.loop.syncHud();
  }

  /** A new game on `difficulty` (ADR-0066), chosen before the loading screen; "normal" without. */
  newGame(difficulty?: DifficultyProfile): void {
    this.flow.newGame(difficulty);
  }

  resume(): void {
    this.flow.resume();
  }

  pause(): void {
    this.flow.pause();
  }

  quitToTitle(): void {
    this.flow.quitToTitle();
  }

  /** Replaces the running game with `snapshot`; behind the loading screen unless `prepare` is false (the debug jump). */
  restore(snapshot: SaveSnapshot, prepare = true): void {
    this.flow.askStart();
    this.flow.restore(snapshot, prepare);
  }

  /** The browser hid the page or is leaving it (main.tsx, `page-lifecycle.ts`): autosave now if it is safe. */
  pageHidden(): void {
    this.c.autosave.hidden();
  }
}
