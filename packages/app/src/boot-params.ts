import { type WeatherId, weatherIdOf } from "@seki/core";
import type { CharacterTextures } from "@seki/ui";

const TIERS = ["low", "medium", "high"] as const;
type Tier = (typeof TIERS)[number];
const DENSITIES = ["off", ...TIERS] as const;
type Density = (typeof DENSITIES)[number];

const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | null => allowed.find((v) => v === value) ?? null;

/** What the page's address asks of the start: for tests, bug reports and developers; a player's address has none of it. */
export interface BootParams {
  /** `?reference`: the still frame of the NPR snapshot. */
  readonly reference: boolean;
  /** `?touch`: the on-screen pad, whatever the pointer (testing on desktop). */
  readonly touch: boolean;
  /** `?seed=<n>`: the run's seed; the reference frame has its own. Null: a random one each new game. */
  readonly seed: number | null;
  /**
   * The first waking (17.12) on a player's new game. A fixed seed is a spec's or a repro's run, which starts in control
   * as before unless it asks for it (`?wake=on`), and the reference frame never plays it.
   */
  readonly wake: boolean;
  /** `?quality=low|medium|high`: wins over the saved setting, so tests and bug reports can force any tier (ADR-0036). */
  readonly quality: Tier | null;
  /** `?crowd=off|low|medium|high`, else the crowd follows the graphics quality (ADR-0041). */
  readonly crowd: Density | null;
  /** `?traffic=off|low|medium|high`, else the traffic follows the crowd (ADR-0050). */
  readonly traffic: Density | null;
  /**
   * `?weather=clear|overcast|drizzle|rain|storm|fog|smog` holds the sky, which else follows the run's seed and clock
   * (ADR-0112). The reference frame holds its own (§5): the rain, wet streets with no fog or smog, as the NPR snapshot
   * was taken.
   */
  readonly weather: WeatherId | null;
  /** `?city=off`: the plain blocks in place of the city kit and its props. */
  readonly city: boolean;
  /** `?cover=low|high`: the cover preview (ADR-0129 stage 1), the heroine goes in and out of cover on a loop. */
  readonly cover: "low" | "high" | null;
  /** `?telemetry=1`: the driven car's telemetry (ADR-0097 §3). */
  readonly telemetry: boolean;
  /**
   * The character models' manifest: `?models=<url>` for another cast. Null (`?models=off`) is the procedural cast; the
   * reference frame has it too, so the NPR snapshot does not depend on downloads.
   */
  readonly models: string | null;
  /**
   * `?look=kreska,okna,wieze,elewacje` or `?look=full`: the parts of the trial look of the city (ADR-0143) to turn on,
   * the ink, the rooms behind the windows, the skyline's towers and the fronts of 2077. `full` leaves the fronts out
   * until P3a is accepted. Null: the player's look.
   */
  readonly look: { readonly ink: boolean; readonly rooms: boolean; readonly towers: boolean; readonly facades: boolean } | null;
  /**
   * `?tekstury=ktx2|zwykle`: the characters' textures, compressed in the graphics card or as they are (ADR-0076); wins over
   * the saved setting. The crowd trial without it takes them as they are, so its measurements compare whatever is saved.
   */
  readonly textures: CharacterTextures | null;
  /** `?tlum=`: the crowd's feasibility trial (T0), a developer's: a fixed place on the Rynek at 20:00. Null: the player's game. */
  readonly crowdTrial: CrowdTrialParams | null;
  /** `?audio=off`: the pure synth, no recorded sounds. */
  readonly recordedAudio: boolean;
}

export interface CrowdTrialParams {
  /** People of the new crowd; `quality`: as many as the quality draws today (46, on low 5). Null: today's crowd, for comparison. */
  readonly people: 46 | 128 | "quality" | null;
  readonly shadow: boolean;
  readonly outline: boolean;
  /** The measurement on the screen. */
  readonly panel: boolean;
}

const REFERENCE_SEED = 42;
const MODELS_MANIFEST = "./models/manifest.json";

const texturesOf = (value: string | null): CharacterTextures | null => (value === "ktx2" ? "light" : value === "zwykle" ? "standard" : null);

/** The trial look's parts in `?look=`, or null when it names none. */
const lookOf = (value: string | null): BootParams["look"] => {
  const parts = value?.split(",") ?? [];
  const on = (part: string) => parts.includes(part) || parts.includes("full");
  const look = { ink: on("kreska"), rooms: on("okna"), towers: on("wieze"), facades: parts.includes("elewacje") };
  return look.ink || look.rooms || look.towers || look.facades ? look : null;
};

/**
 * `?tlum=proba[,46|,128][,bez-cienia][,bez-obrysu][,panel]`, or `?tlum=panel` for the measurement of today's crowd.
 * Null for anything else, one unknown part included: a mistyped variant must not measure another one.
 */
const crowdTrialOf = (value: string | null): CrowdTrialParams | null => {
  const [first, ...rest] = value?.split(",") ?? [];
  if (first === "panel" && rest.length === 0) return { people: null, shadow: true, outline: true, panel: true };
  if (first !== "proba" || new Set(rest).size !== rest.length) return null;
  const counts = rest.filter((part) => part === "46" || part === "128");
  const switches = rest.filter((part) => part === "bez-cienia" || part === "bez-obrysu" || part === "panel");
  if (counts.length > 1 || counts.length + switches.length < rest.length) return null;
  const people = counts[0] === "46" ? 46 : counts[0] === "128" ? 128 : "quality";
  return { people, shadow: !rest.includes("bez-cienia"), outline: !rest.includes("bez-obrysu"), panel: rest.includes("panel") };
};

const TRIAL_SEED = 3;

/** Reads the address's query (`location.search`); a value it does not know is as if it were not there. */
export const bootParams = (search: string): BootParams => {
  const params = new URLSearchParams(search);
  const reference = params.has("reference");
  const seed = params.get("seed");
  const models = params.get("models");
  const crowdTrial = reference ? null : crowdTrialOf(params.get("tlum"));
  return {
    reference,
    touch: params.has("touch"),
    seed: seed ? Number(seed) : reference ? REFERENCE_SEED : crowdTrial ? TRIAL_SEED : null,
    wake: !reference && !crowdTrial && (seed === null || params.get("wake") === "on"),
    quality: oneOf(TIERS, params.get("quality")),
    crowd: oneOf(DENSITIES, params.get("crowd")),
    traffic: oneOf(DENSITIES, params.get("traffic")),
    weather: weatherIdOf(params.get("weather")) ?? (reference ? "rain" : null),
    city: params.get("city") !== "off",
    cover: oneOf(["low", "high"], params.get("cover")),
    telemetry: params.get("telemetry") === "1",
    models: models !== "off" && (models || !reference) ? (models ?? MODELS_MANIFEST) : null,
    look: lookOf(params.get("look")),
    textures: texturesOf(params.get("tekstury")) ?? (crowdTrial ? "standard" : null),
    crowdTrial,
    recordedAudio: params.get("audio") !== "off",
  };
};

/** What of the renderer's options the address tries out, each left out where the address does not name it. */
export const tryOuts = ({ cover, look }: Pick<BootParams, "cover" | "look">): { coverPreview?: NonNullable<BootParams["cover"]>; look?: NonNullable<BootParams["look"]> } => ({
  ...(cover ? { coverPreview: cover } : {}),
  ...(look ? { look } : {}),
});
