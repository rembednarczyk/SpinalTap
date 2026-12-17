import type { AudioPort, ClockPort, PersistencePort, RenderPort, WeatherId } from "@seki/core";
import type { StorySources } from "@seki/narrative";
import type { CrowdDensity, TrafficDensity } from "@seki/sim";
import type { UiStore } from "@seki/ui";
import type { PreviewHost } from "./character-view";
import type { HintsHost } from "./controllers/hint-sync";
import type { Haptics } from "./haptics";
import type { SettingsHost } from "./controllers/settings-controller";

export type { HintsHost } from "./controllers/hint-sync";
export type { SettingsHost } from "./controllers/settings-controller";

/** A point of the plan where the game wants the map's tiles. */
export interface TilesAt {
  readonly x: number;
  readonly z: number;
  /** The chunks a start there counts besides, whose tiles it wants too: a save's sleepers (`savedChunks`). */
  readonly chunks?: readonly string[];
}

/**
 * The map's tiles streamed round the player (ADR-0115 B3c6d3; the browser's `MapTileStream` over the tiles `boot.ts`
 * opened round its boot point): a start or a load waits behind the loading screen until the tiles round it are in
 * (`bring`), and the game asks for those round the player every frame (`pump`) and steps only while they are in
 * (`ready`). A tile that would not come in the game (`stuck`) puts the loading screen up naming it (B3c6d3b).
 */
export interface SessionTiles {
  ready(at: TilesAt): boolean;
  /** Whether the content round `at` is in (the tile under it with the tiles its content reads): its places are the city's to read. */
  holds(at: TilesAt): boolean;
  /** Asks for the tiles round `at`; with `letGo` (by default) lets go of those it left that nothing holds, when the stream does. */
  pump(at: TilesAt, letGo?: boolean): void;
  bring(at: TilesAt): Promise<void>;
  /** The tiles round `at` that would not come, which `pump` stopped asking for (ADR-0115 B3c6d3b): the game names them. */
  stuck(at: TilesAt): readonly string[];
  /**
   * Keeps what `bring(at)` brings in from leaving till the returned release is called (ADR-0115 B3c8d): the tiles round
   * the point, of its chunks and the traffic's layers with them, or with `chunks` alone the tiles of those chunks. A
   * reader off the player's ring takes it before it brings them in (a page of the GPS route, a load, a metro stop).
   */
  holdAt(at: TilesAt | { readonly chunks: readonly string[] }): () => void;
  /** The tiles in memory, content and the traffic's layers (the debug API's `tiles`, ADR-0115 B3c8d3); fakes may leave it out. */
  inMemory?(): { readonly content: readonly string[]; readonly traffic: readonly string[] };
}

/** Ports and hosts of a game session; the browser fills them in `main.tsx`, tests with fakes. */
export interface GameSessionDeps {
  readonly render: RenderPort;
  readonly audio: AudioPort;
  readonly persistence: PersistencePort;
  readonly ui: UiStore;
  /** The ink story, one source per language (ADR-0056); a plain string is the Polish one. */
  readonly story: string | StorySources;
  /** Seed for a new game. Injected so tests and reference mode are reproducible. */
  readonly seed: () => number;
  readonly now: () => Date;
  /** Called after every screen or dialogue change, e.g. to grab or release the pointer. */
  readonly onFocusChange?: (wantsPointer: boolean) => void;
  /** Where settings live (localStorage in the browser). Without it changes last for the session only. */
  readonly settings?: SettingsHost;
  /** Hands a file to the player (a download in the browser): exported saves. */
  readonly download?: (fileName: string, text: string) => void;
  /** 3D preview of the character menu (the engine's PreviewStage in the browser). */
  readonly preview?: PreviewHost;
  /** First-run hints already seen, and where to keep them (localStorage in the browser). */
  readonly hints?: HintsHost;
  /** Touch controls on screen: hints use touch words instead of keys. */
  readonly touch?: boolean;
  /** The phone's vibration (`webHaptics`); none on a desktop or in tests. */
  readonly haptics?: Haptics | null;
  /** The crowd of residents (ADR-0041), as the graphics quality allows; none without. */
  readonly crowd?: CrowdDensity;
  /** The street's traffic (ADR-0050); the crowd's density without. */
  readonly traffic?: TrafficDensity;
  /** A sky held whatever the clock says (`?weather=` on the debug page, ADR-0112 §5); the run's own without. */
  readonly weather?: WeatherId;
  /**
   * Hand the map's scenery (Lublin's terrain, surfaces and buildings, ADR-0045) to the render
   * port. Default on; headless tests that count the port's spawns may leave it out.
   */
  readonly scenery?: boolean;
  /**
   * Ticks of play between interval autosaves; `AUTOSAVE_INTERVAL_TICKS` (5 minutes) without.
   * Headless tests shorten it rather than step five minutes of the city.
   */
  readonly autosaveIntervalTicks?: number;
  /**
   * The wall clock work spread over frames reads its slice by (the GPS route's search, ADR-0115 B3);
   * without it such work ends in the frame it starts, as a test stepping the session wants.
   */
  readonly workClock?: ClockPort;
  /** The map's tiles round the player (ADR-0115 B3c6d3); without it the whole city is in from the start (tests, tools). */
  readonly tiles?: SessionTiles;
  /**
   * Whether the map on the server was deployed anew since the index the tiles stream by (ADR-0115 B3c8d4): the tiles
   * of the old map will not come, and the game asks the player to save and load the page anew. Never without.
   */
  readonly mapUpdated?: () => boolean;
  /**
   * A new game opens with the first waking (decision of 17.12): she lies on the clinic's mattress and gets up,
   * then Mori speaks. Off without: the player starts standing, in control (tests, specs with a fixed seed).
   */
  readonly wake?: boolean;
}
