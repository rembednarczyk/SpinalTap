import { mulberry32 } from "@seki/core";

/**
 * The look of a resident of the city (ADR-0041) from its seed: build, hair, clothes and their
 * colours, a neon trim now and then, a bag, the umbrella's colour. Pure and stable: the same seed
 * is always the same person. Palettes after the night streets of a cyberpunk Japantown: dark
 * streetwear, a few warm earthy jackets, neon accents. Nobody wears a coat (user 20.11): a top
 * ends at the hips, a skirt above the knees.
 */

export type HairStyle = "short" | "long" | "bun" | "hood" | "cap";
export type Garment = "jacket" | "skirt";

export interface CrowdColors {
  readonly skin: string;
  readonly hair: string;
  readonly top: string;
  readonly bottom: string;
  readonly shoes: string;
  readonly accent: string;
  readonly umbrella: string;
  readonly bag: string;
}

export interface CrowdLook {
  /** Standing height (m). */
  readonly height: number;
  /** Width of shoulders and hips against an average build. */
  readonly width: number;
  readonly female: boolean;
  readonly hair: HairStyle;
  readonly garment: Garment;
  readonly bag: boolean;
  /** A self-lit trim on the jacket (a neon stripe). */
  readonly trim: boolean;
  /** A self-lit rim on the umbrella (LED shaft). */
  readonly ledUmbrella: boolean;
  readonly colors: CrowdColors;
}

export const SKIN = ["#f2dccd", "#ecc9ad", "#d9ad8a", "#b88463", "#8a5a3f", "#6a4330"] as const;
export const HAIR = ["#151a2e", "#1b1b1f", "#2b211c", "#4a3326", "#6b4a2e", "#c9c9cf", "#b03a5a", "#3a7a9a", "#d8cfbd", "#7a2fd0"] as const;
export const TOPS = ["#1d2027", "#2a2f3a", "#3a2433", "#24343a", "#46392c", "#6b2238", "#1f3b5a", "#5a5f68", "#c9c2b0", "#7a4a2a", "#2e4a2e", "#14161a", "#8a2a2a", "#3d3d55"] as const;
/** Warm earthy jackets, a third of the city: the colours its long coats had until 20.11. */
export const WARM_JACKETS = ["#3b3328", "#6a5a44", "#1c1f26", "#4b2a2a", "#2c3a4a", "#8a7a62", "#232323"] as const;
export const BOTTOMS = ["#15171c", "#23262d", "#33302b", "#2a3340", "#4a4e57", "#1c2a22", "#3a2a2a"] as const;
const SHOES = ["#0e0f12", "#2a2522", "#d8d8d8", "#5a2a22", "#1a1f2a"] as const;
export const ACCENTS = ["#ff3d8b", "#5ff2ff", "#ffbf4a", "#9a7dff", "#59ff9b", "#ff6a3d"] as const;
const UMBRELLAS = ["#d9e3ea", "#d9e3ea", "#c23b4f", "#15171d", "#2f5f8a", "#e0b24a", "#5a2a6a", "#1f4a3a"] as const;
/** The backpack's colours, in the order of the rows of its picture (`tools/blender/garments/plecak/palety.json`): black, brown, cherry, navy, graphite, cognac. */
export const PACK_COLOURS = ["#1a1c21", "#3b2f25", "#5a1f2a", "#2a3a4a", "#45474d", "#7a4a2a"] as const;
/** Those the city's people carry: the graphite is Nao's alone. */
export const BAGS = PACK_COLOURS.filter((c) => c !== "#45474d");

/**
 * A small, fast generator over the seed (mulberry32 from `@seki/core`): looks never touch any other randomness.
 * The palettes above are shared with the variants of the imported models (ADR-0076).
 */
export const lookStream: (seed: number) => () => number = mulberry32;

export const pick = <T>(rand: () => number, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))] as T;

/** The share of the crowd in a warm jacket. */
const WARM_SHARE = 0.3;
/** The share of women in a skirt, in a warm jacket or not. */
const SKIRT_SHARE = 2 / 7;

export const crowdLook = (seed: number): CrowdLook => {
  const rand = lookStream(seed ^ 0x51ed270b);
  const female = rand() < 0.5;
  const height = female ? 1.52 + rand() * 0.2 : 1.64 + rand() * 0.24;
  const width = (female ? 0.86 : 0.96) + rand() * 0.2;
  const hairRoll = rand();
  const hair: HairStyle = hairRoll < 0.12 ? "hood" : hairRoll < 0.24 ? "cap" : female ? (hairRoll < 0.62 ? "long" : hairRoll < 0.8 ? "bun" : "short") : hairRoll < 0.85 ? "short" : "long";
  const gRoll = rand();
  // The coats' third (until 20.11) wears a warm jacket of the same colour, and a woman's skirt
  // takes its part of it: everyone else keeps the garment and colours their seed always gave.
  const warm = gRoll < WARM_SHARE;
  const skirtRoll = warm ? gRoll / WARM_SHARE : (gRoll - WARM_SHARE) / (1 - WARM_SHARE);
  const garment: Garment = female && skirtRoll < SKIRT_SHARE ? "skirt" : "jacket";
  const top = warm ? pick(rand, WARM_JACKETS) : pick(rand, TOPS);
  return {
    height,
    width,
    female,
    hair,
    garment,
    bag: rand() < 0.35,
    trim: rand() < 0.22,
    ledUmbrella: rand() < 0.3,
    colors: {
      skin: pick(rand, SKIN),
      hair: hair === "hood" ? top : pick(rand, HAIR),
      top,
      bottom: pick(rand, BOTTOMS),
      shoes: pick(rand, SHOES),
      accent: pick(rand, ACCENTS),
      umbrella: pick(rand, UMBRELLAS),
      bag: pick(rand, BAGS),
    },
  };
};
