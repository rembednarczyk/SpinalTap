import { type WeatherId, weatherIdOf } from "@seki/core";
import type { FewerPixels } from "@seki/engine";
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
   * was taken. The cost trial (`?koszt=`) holds the rain: the wet street costs only in it, and its six minutes are
   * six hours of weather.
   */
  readonly weather: WeatherId | null;
  /** `?city=off`: the plain blocks in place of the city kit and its props. */
  readonly city: boolean;
  /** `?cover=low|high`: the cover preview (ADR-0129 stage 1), the heroine goes in and out of cover on a loop. */
  readonly cover: "low" | "high" | null;
  /** False with `?ruch=dawny`: the heroine moves as before every bone of her clips showed (G-2252), to compare with, for a while. */
  readonly fullMotion: boolean;
  /** False with `?ubranie=sztywne`: no clothes give way under an arm, for a while, to measure on a phone or a computer what that costs (G-2110). */
  readonly clothGives: boolean;
  /** `?telemetry=1`: the driven car's telemetry (ADR-0097 §3). */
  readonly telemetry: boolean;
  /**
   * The character models' manifest: `?models=<url>` for another cast. Null (`?models=off`) is the procedural cast; the
   * reference frame has it too, so the NPR snapshot does not depend on downloads.
   */
  readonly models: string | null;
  /**
   * `?look=kreska,okna,wieze,mrok,neony,mokro,farba,elewacje,postacie` or `?look=full`: the parts of the trial look of the city (ADR-0143) to turn on,
   * the ink, the rooms behind the windows, the skyline's towers, the dusk, the neons' light on the walls, the paint and the fronts of 2077. `full` leaves out the
   * paint until it is decided on with the whole look in place, the fronts until P3a is accepted, and the neons' light on the people until the user has seen it. Null: the player's look.
   */
  readonly look: { readonly ink: boolean; readonly rooms: boolean; readonly towers: boolean; readonly dusk: boolean; readonly paint: boolean; readonly facades: boolean; readonly neons: boolean; readonly wet: boolean; readonly figures: boolean } | null;
  /** The characters in flat patches of light and shade as on an animator's sheet (ADR-0142), as `?shading=sheet` says too; `?shading=dawne`: in the shading from before. */
  readonly sheetShading: boolean;
  /**
   * `?piksele=1|0.85|0.7[,skala|,zwykle]`: that share of today's number of pixels (ADR-0079 K2), drawn up to today's size
   * along the edges, or stretched by the browser as with the slider, to compare with. Null: the player's picture.
   */
  readonly pixels: FewerPixels | null;
  /**
   * `?tekstury=ktx2|zwykle`: the characters' textures, compressed in the graphics card or as they are (ADR-0076); wins over
   * the saved setting. The crowd trial without it takes them as they are, so its measurements compare whatever is saved.
   */
  readonly textures: CharacterTextures | null;
  /** `?tlum=`: the crowd's feasibility trial (T0), a developer's: a fixed place on the Rynek at 20:00. Null: the player's game. */
  readonly crowdTrial: CrowdTrialParams | null;
  /** `?koszt=`: what the city costs on the machine (ADR-0079 E3b), a developer's, on the crowd trial's place. Null: the player's game. */
  readonly cost: CityCostParams | null;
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

/** What `?koszt=` leaves out of the frame, by its word in the address. */
const COST_WORDS = {
  "bez-cienia": "shadow",
  "bez-kreski": "ink",
  "bez-obrysu": "outline",
  "bez-efektow": "post",
  "bez-odbic": "wet",
  "bez-mebli": "furniture",
  "bez-dali": "far",
  "polowa-pikseli": "resolution",
  "bez-symulacji": "simulation",
  "ulica": "street",
} as const;
export type CostSwitch = (typeof COST_WORDS)[keyof typeof COST_WORDS];

export interface CityCostParams {
  /** `miasto`: the parts one after another; `karta`: what holds the frame, the screen, the card or the pacer; `wyglad`: the looks of `?look=`, a page each; `moc`: the parts of `?look=full`, the ones compiled in a page each; `panel`: by hand, for as long as one likes. */
  readonly run: "city" | "look" | "power" | "panel" | "card";
  /** What is out for the whole of a `panel`. */
  readonly off: readonly CostSwitch[];
  /** `&krok=<n>`: the window a page of `wyglad` or `moc` begins with, which the run writes itself. */
  readonly step: number;
}

const REFERENCE_SEED = 42;
const MODELS_MANIFEST = "./models/manifest.json";

const texturesOf = (value: string | null): CharacterTextures | null => (value === "ktx2" ? "light" : value === "zwykle" ? "standard" : null);

/** The trial look's parts in `?look=`, or null when it names none. */
const lookOf = (value: string | null): BootParams["look"] => {
  const parts = value?.split(",") ?? [];
  const on = (part: string) => parts.includes(part) || parts.includes("full");
  const look = { ink: on("kreska"), rooms: on("okna"), towers: on("wieze"), dusk: on("mrok"), paint: parts.includes("farba"), facades: parts.includes("elewacje"), neons: on("neony"), wet: on("mokro"), figures: parts.includes("postacie") };
  return look.ink || look.rooms || look.towers || look.dusk || look.paint || look.facades || look.neons || look.wet || look.figures ? look : null;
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

/** `?koszt=miasto`, `?koszt=karta`, `?koszt=wyglad`, `?koszt=moc` or `?koszt=panel[,bez-cienia,…]`; null for anything else, one unknown word included. */
const costOf = (value: string | null, step: string | null): CityCostParams | null => {
  const [first, ...rest] = value?.split(",") ?? [];
  const off = rest.flatMap((word) => {
    const known = oneOf(Object.keys(COST_WORDS) as (keyof typeof COST_WORDS)[], word);
    return known ? [COST_WORDS[known]] : [];
  });
  if (off.length < rest.length || new Set(off).size !== off.length) return null;
  if (first === "panel") return { run: "panel", off, step: 0 };
  if (rest.length > 0 && value !== "karta,ulica") return null;
  if (first === "miasto") return { run: "city", off, step: 0 };
  if (first === "karta") return { run: "card", off, step: 0 };
  const run = first === "wyglad" ? "look" : first === "moc" ? "power" : null;
  return run && { run, off, step: /^\d+$/.test(step ?? "") ? Number(step) : 0 };
};

const PIXEL_SHARES = ["1", "0.85", "0.7"] as const;
/** The ways of `?piksele=`, by their word in the address. */
export const PIXEL_WAYS = { skala: "upscale", zwykle: "plain" } as const;

/** Null for an unknown share or way: a mistyped one must not pass for another. */
const pixelsOf = (value: string | null): FewerPixels | null => {
  const [first, word = "skala", ...rest] = value?.split(",") ?? [];
  const share = oneOf(PIXEL_SHARES, first ?? null);
  const way = oneOf(Object.keys(PIXEL_WAYS) as (keyof typeof PIXEL_WAYS)[], word);
  return share && way && rest.length === 0 ? { share: Number(share), way: PIXEL_WAYS[way] } : null;
};

const TRIAL_SEED = 3;

/** Reads the address's query (`location.search`); a value it does not know is as if it were not there. */
export const bootParams = (search: string): BootParams => {
  const params = new URLSearchParams(search);
  const reference = params.has("reference");
  const seed = params.get("seed");
  const models = params.get("models");
  const cost = reference ? null : costOf(params.get("koszt"), params.get("krok"));
  const crowdTrial = reference || cost ? null : crowdTrialOf(params.get("tlum"));
  const trial = crowdTrial !== null || cost !== null;
  return {
    reference,
    touch: params.has("touch"),
    seed: seed ? Number(seed) : reference ? REFERENCE_SEED : trial ? TRIAL_SEED : null,
    wake: !reference && !trial && (seed === null || params.get("wake") === "on"),
    quality: oneOf(TIERS, params.get("quality")),
    crowd: oneOf(DENSITIES, params.get("crowd")),
    traffic: oneOf(DENSITIES, params.get("traffic")),
    weather: weatherIdOf(params.get("weather")) ?? (reference || cost ? "rain" : null),
    city: params.get("city") !== "off",
    cover: oneOf(["low", "high"], params.get("cover")),
    fullMotion: !/(^|&)ruch=dawny(&|$)/.test(params.toString()),
    clothGives: params.get("ubranie") !== "sztywne",
    telemetry: params.get("telemetry") === "1",
    models: models !== "off" && (models || !reference) ? (models ?? MODELS_MANIFEST) : null,
    look: lookOf(params.get("look")),
    sheetShading: params.get("shading") !== "dawne",
    pixels: reference ? null : pixelsOf(params.get("piksele")),
    textures: texturesOf(params.get("tekstury")) ?? (crowdTrial ? "standard" : null),
    crowdTrial,
    cost,
    recordedAudio: params.get("audio") !== "off",
  };
};

/** What of the renderer's options the address tries out, each left out where the address does not name it. */
export const tryOuts = ({ cover, look, sheetShading, fullMotion }: Pick<BootParams, "cover" | "look"> & Partial<Pick<BootParams, "fullMotion" | "sheetShading">>): { coverPreview?: NonNullable<BootParams["cover"]>; fullMotion?: false; look?: NonNullable<BootParams["look"]>; sheetShading?: false } => ({
  ...(cover ? { coverPreview: cover } : {}),
  ...(fullMotion === false ? { fullMotion } : {}),
  ...(look ? { look } : {}),
  ...(sheetShading === false ? { sheetShading } : {}),
});
