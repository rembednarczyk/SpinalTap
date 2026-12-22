import { PREPARE_STAGES, type PrepareStage, type RenderPort, type Vec3 } from "@seki/core";
import { NO_LOADING, type Screen, type UiStore, patchUi } from "@seki/ui";
import type { SessionTiles, TilesAt } from "../session-deps";

/** The map tiles an error names (`map tile 9_0`: a fetch that failed, a read of a chunk whose tile is not in), in order, once each. */
export const tilesNamed = (e: unknown): string[] => [...new Set([...String((e as Error | undefined)?.message ?? e).matchAll(/map tile (-?\d+_-?\d+)/g)].map((m) => m[1]!))];

/**
 * A new map deployed in the session (ADR-0115 B3c8d4): the notice asking to save and reload goes up, once, and stays.
 * Whether the map was deployed anew.
 */
export const noticeMapUpdate = (ui: UiStore, updated: (() => boolean) | undefined): boolean => {
  if (!updated?.()) return false;
  if (!ui.getState().mapUpdated) patchUi(ui, { mapUpdated: true });
  return true;
};

export interface LoadingControllerDeps {
  readonly render: RenderPort;
  readonly ui: UiStore;
  readonly setScreen: (screen: Screen) => void;
  /** Whether the map on the server was deployed anew since the tiles' index (ADR-0115 B3c8d4); never without. */
  readonly mapUpdated?: () => boolean;
}

/**
 * The loading screen of ADR-0057: a new game or a load starts behind it while the renderer
 * prepares the start (`RenderPort.prepare`), and plays once every stage is over. The
 * simulation stands meanwhile, since it only steps on the playing screen. The bar never goes
 * back, and a renderer that prepares nothing starts the game at once.
 */
export class LoadingController {
  /** Each start gets a number; a newer start (a quickload while loading) or `cancel` voids the older. */
  private run = 0;
  private active = false;
  /** The tiles' stage that failed, asked again by the player (`retry`); null otherwise. */
  private again: (() => void) | null = null;
  /** Lets go of the tiles the tiles' stage holds (ADR-0115 B3c8d); null with none held. */
  private held: (() => void) | null = null;

  constructor(private readonly deps: LoadingControllerDeps) {}

  /** A start is behind the loading screen now. */
  get loading(): boolean {
    return this.active;
  }

  /**
   * Starts the game with the player at `at`; `play` runs once it is on the playing screen (the
   * start's toasts). A rejected prepare starts it too: a missing file only means the procedural look.
   */
  start(at: Vec3, play: () => void): void {
    const run = ++this.run;
    const { render, ui } = this.deps;
    if (!render.prepare) {
      this.finish(play);
      return;
    }
    this.active = true;
    let progress = 0;
    let stage = 0;
    patchUi(ui, { loading: { progress: 0, stage: PREPARE_STAGES[0] } });
    this.deps.setScreen("loading");
    const onProgress = (done: number, label: PrepareStage): void => {
      if (run !== this.run) return;
      progress = Math.max(progress, Math.min(1, Number.isFinite(done) ? done : 0));
      stage = Math.max(stage, PREPARE_STAGES.indexOf(label));
      patchUi(ui, { loading: { progress, stage: PREPARE_STAGES[stage] ?? null } });
    };
    const done = (): void => {
      if (run === this.run) this.finish(play);
    };
    let prepared: Promise<void>;
    try {
      prepared = render.prepare(at, onProgress);
    } catch (e) {
      prepared = Promise.reject(e);
    }
    prepared.then(done, done);
  }

  /**
   * The loading screen's first stage (ADR-0115 B3c6d3): the map's tiles round `at` brought in, then `start` (the new
   * game or the load, which goes on to the renderer's stages). A tile that does not come, or a start that reads one
   * not in, stays on the screen naming the tiles, with a retry (`retry`), instead of a blank page; so does a start that
   * fails for any other reason (a save that will not load), with no tile to name (G-1988). The tiles round `at`
   * and of its chunks (a save's sleepers) are held from the first ask till `start` ran or the start is void (B3c8d):
   * the game behind the screen asks for the tiles round where it stands and lets go of those it left, which may be
   * these, before the start reads them.
   */
  bringTiles(at: TilesAt, tiles: SessionTiles, start: () => void, stuck?: readonly string[]): void {
    const run = ++this.run;
    const { ui } = this.deps;
    this.letGo();
    this.held = tiles.holdAt(at);
    this.active = true;
    this.again = null;
    this.deps.setScreen("loading");
    const failed = (e: unknown): void => {
      if (run !== this.run) return;
      // Tiles of a map deployed anew will not come: the notice to reload says so in place of their names (B3c8d4).
      noticeMapUpdate(ui, this.deps.mapUpdated);
      const named = tilesNamed(e);
      // The screen says only that the game did not load; what stopped it is for the console.
      if (named.length === 0) console.error(e);
      patchUi(ui, { loading: { progress: 0, stage: "tiles", failed: named } });
      this.again = attempt;
    };
    const attempt = (): void => {
      this.again = null;
      patchUi(ui, { loading: { progress: 0, stage: "tiles" } });
      tiles.bring(at).then(() => {
        if (run !== this.run) return;
        try {
          start();
          this.letGo();
        } catch (e) {
          failed(e);
        }
      }, failed);
    };
    if (stuck) failed(new Error(stuck.map((id) => `map tile ${id}`).join(", ")));
    else attempt();
  }

  /**
   * A tile round the player that would not come in the game (ADR-0115 B3c6d3b, U1 of v1643): the loading screen at once,
   * naming it, with a retry (`retry`, which asks at once) and the way back to the title; the game on again once it is in.
   */
  stall(at: TilesAt, tiles: SessionTiles, stuck: readonly string[]): void {
    this.bringTiles(at, tiles, () => this.finish(() => {}), stuck);
  }

  /** The player asks again for the tiles that did not come. */
  retry(): void {
    this.again?.();
  }

  /** The start under way leads nowhere any more (back to the title). */
  cancel(): void {
    if (this.active) this.deps.render.cancelPrepare?.();
    this.again = null;
    this.letGo();
    this.run++;
    this.active = false;
    patchUi(this.deps.ui, { loading: NO_LOADING });
  }

  private letGo(): void {
    this.held?.();
    this.held = null;
  }

  private finish(play: () => void): void {
    this.active = false;
    patchUi(this.deps.ui, { loading: NO_LOADING });
    this.deps.setScreen("playing");
    play();
  }
}
