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
}
