import { ACCENTS, BAGS, BOTTOMS, HAIR, SKIN, TOPS, WARM_JACKETS, lookStream, pick } from "./crowd-look";
import { type Figure, UPRIGHT, clampFigure, figureText } from "./model-figure";

/**
 * Variants of one imported model (ADR-0076 §3): another skin, hair and clothes over the same
 * file, another file's top or trousers of the same VRoid base, and accessories on the bones.
 * Pure: a variant is a number, and the same number is always the same look. The palettes are
 * the crowd's (`crowd-look.ts`), so the background and the sidewalk crowd belong together.
 */

/**
 * Simple shapes on the head and chest bones of a dressed model; the apron and the vest are
 * shells of its cloth, the walking stick is held in the right hand, the long skirt hangs from the waist.
 */
export type Accessory = "glasses" | "cap" | "mask" | "bag" | "apron" | "shawl" | "headscarf" | "vest" | "cane" | "skirt";

export const ACCESSORIES: readonly Accessory[] = ["glasses", "cap", "mask", "bag", "apron", "shawl", "headscarf", "vest", "cane", "skirt"];

export interface Worn {
  readonly id: Accessory;
  readonly color: string;
}

export interface ModelVariant {
  /** Skin colour over the file's own (null: the file's). */
  readonly skin: string | null;
  /** Hair colour (null: the file's); the brows follow it. */
  readonly hair: string | null;
  /** Hue of the top and of the trousers or skirt over their texture's shading (null: the texture's own). */
  readonly top: string | null;
  readonly bottom: string | null;
  /** Hue of the tie or bow over the top (null: its own colour). */
  readonly tie: string | null;
  /** A man's tie in the colour of his outfit while `tie` names none: the files' own is a school's orange. A woman's bow keeps its own. */
  readonly necktie: string | null;
  /** Opaque leggings from the hips to the shoes, on every child (null: bare legs, or the file's socks). */
  readonly leggings: string | null;
  /** The top or trousers of another file of the same base, a fraction in [0, 1) picking which (null: the file's own). */
  readonly topFrom: number | null;
  readonly bottomFrom: number | null;
  readonly accessories: readonly Worn[];
  /** The body: a bent back, a heavier or slighter build, shorter steps (ADR-0076 decision 7). */
  readonly figure: Figure;
}

/** A named character's hand-made changes over its seeded variant (manifest `dress`). */
export interface VariantDress {
  readonly skin?: string | null;
  readonly hair?: string | null;
  readonly top?: string | null;
  readonly bottom?: string | null;
  readonly tie?: string | null;
  readonly topFrom?: number | null;
  readonly bottomFrom?: number | null;
  /** Replaces the seeded accessories: names (colours from the seed) or names with colours. */
  readonly accessories?: readonly (Accessory | Worn)[];
  /** The figure over the seeded one, field by field. */
  readonly figure?: Partial<Figure>;
}

/** Variant 0: the file as it is. */
export const OWN_LOOK: ModelVariant = { skin: null, hair: null, top: null, bottom: null, tie: null, necktie: null, leggings: null, topFrom: null, bottomFrom: null, accessories: [], figure: UPRIGHT };

/**
 * Variants the background draws from, 1..BACKGROUND_VARIANTS per file; the named characters
 * take theirs from 100 up in the manifest, so no passer-by wears a named character's look.
 */
export const BACKGROUND_VARIANTS = 16;

/** At most this many background variants of one file are dressed at once (materials, ADR-0076 §3). */
export const VARIANTS_PER_FILE = 4;

const GLASSES = ["#14161a", "#2a2522", "#5a5f68"] as const;
const MASKS = ["#14161a", "#1d2027", "#d9e3ea", ...ACCENTS] as const;
const APRONS = ["#e8e4da", "#2a2f3a", "#6b2238", "#46392c"] as const;
/** The tie over the files' own navy vest. */
const NAVY_TIE = "#4a4e6a";
/** Muted wool and cotton of older people's shawls, scarves and vests. */
const WOOL = ["#6a5a44", "#4b2a2a", "#3b3328", "#5a4a5e", "#2c3a4a", "#7a6a52", "#46392c"] as const;
const CANES = ["#3b2f25", "#2a2522", "#14161a", "#5a5f68"] as const;
/** Grey and white hair of the older background variants. */
const GREYS = ["#c9c9cf", "#d8cfbd", "#a7a7ad", "#e4e4e8"] as const;

const ACCESSORY_COLOURS: Readonly<Record<Accessory, readonly string[]>> = {
  glasses: GLASSES,
  cap: [...TOPS, ...ACCENTS],
  mask: MASKS,
  bag: BAGS,
  apron: APRONS,
  shawl: WOOL,
  headscarf: WOOL,
  vest: WOOL,
  cane: CANES,
  skirt: WOOL,
};

/** One round of a 32-bit integer mix: close numbers land far apart. */
const mix = (n: number): number => {
  let h = n >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};

/**
 * Accessories of a seeded variant: on the head or on the chest, never both (each group is one
 * mesh, so a character costs at most one draw more, ADR-0076 §5).
 */
const seededAccessories = (rand: () => number): Worn[] => {
  const roll = rand();
  const color = rand();
  const id: Accessory | null = roll < 0.2 ? "glasses" : roll < 0.34 ? "cap" : roll < 0.42 ? "mask" : roll < 0.6 ? "bag" : null;
  if (!id) return [];
  const list = ACCESSORY_COLOURS[id];
  return [{ id, color: list[Math.min(list.length - 1, Math.floor(color * list.length))]! }];
};

/** The colour an accessory takes in a variant without one given: fixed by the variant and the accessory. */
const colourOf = (id: number, accessory: Accessory): string => {
  const rand = lookStream(mix(id) ^ (0x2c1b3c6d + ACCESSORIES.indexOf(accessory)));
  return pick(rand, ACCESSORY_COLOURS[accessory]);
};

/**
 * About one background variant in five is older: grey hair, a bent back and shorter steps. From a
 * stream of its own, so the colours and accessories of the other variants stay as they were. The
 * named characters' numbers (from 100) are never aged by the seed: their age is in the manifest.
 */
const seededAge = (id: number): { readonly hair: string; readonly figure: Figure } | null => {
  if (id > BACKGROUND_VARIANTS) return null;
  const rand = lookStream(mix(id) ^ 0x51ed270b);
  if (rand() >= 0.2) return null;
  const hair = pick(rand, GREYS);
  return { hair, figure: clampFigure({ stoop: 0.2 + 0.25 * rand(), build: 0.92 + 0.14 * rand(), pace: 0.7 }) };
};

/** The seeded look of a variant number; 0 is the file's own. Without `elders` no variant is aged. */
const seeded = (id: number, elders: boolean): ModelVariant => {
  if (id === 0) return OWN_LOOK;
  const rand = lookStream(mix(id) ^ 0x7a3d91e5);
  const age = elders ? seededAge(id) : null;
  const skin = pick(rand, SKIN);
  const young = pick(rand, HAIR);
  const hair = age?.hair ?? young;
  const topRoll = rand();
  const top = topRoll < 0.45 ? pick(rand, TOPS) : topRoll < 0.7 ? pick(rand, WARM_JACKETS) : null;
  const bottomRoll = rand();
  const bottom = bottomRoll < 0.6 ? pick(rand, BOTTOMS) : null;
  const topFrom = rand() < 0.35 ? rand() : null;
  const bottomFrom = rand() < 0.35 ? rand() : null;
  return { skin, hair, top, bottom, tie: null, necktie: top ?? NAVY_TIE, leggings: null, topFrom, bottomFrom, accessories: seededAccessories(rand), figure: age?.figure ?? UPRIGHT };
};

const has = <K extends keyof VariantDress>(dress: VariantDress, key: K): boolean => Object.prototype.hasOwnProperty.call(dress, key);

/**
 * The look of a variant number with a named character's changes over it. `elders: false` keeps
 * the background variant young: the aged ones are for the people of the street, not for anyone
 * who fights (a bent back moves the shoulders a two-handed hold is solved from, G-282).
 */
export const variantOf = (id: number, dress?: VariantDress, elders = true): ModelVariant => {
  const base = seeded(Math.max(0, Math.floor(id)), elders);
  if (!dress) return base;
  const field = <K extends "skin" | "hair" | "top" | "bottom" | "tie" | "topFrom" | "bottomFrom">(key: K): ModelVariant[K] =>
    has(dress, key) ? ((dress[key] ?? null) as ModelVariant[K]) : base[key];
  const accessories = dress.accessories
    ? dress.accessories.filter((a) => ACCESSORIES.includes(typeof a === "string" ? a : a.id)).map((a) => (typeof a === "string" ? { id: a, color: colourOf(id, a) } : a))
    : base.accessories;
  return {
    skin: field("skin"),
    hair: field("hair"),
    top: field("top"),
    bottom: field("bottom"),
    tie: field("tie"),
    necktie: has(dress, "tie") ? null : base.necktie,
    leggings: null,
    topFrom: field("topFrom"),
    bottomFrom: field("bottomFrom"),
    accessories,
    figure: dress.figure ? clampFigure({ ...base.figure, ...dress.figure }) : base.figure,
  };
};

/**
 * A background character's look: older looks only for the street's people (ADR-0076 decision 7),
 * and no backpack on a fighter, who carries a long gun across the back and a jacket over it: the
 * bag's box stood out behind the Hebi jacket and through the gun (user notes of 25.11, the gangs'
 * groups), nor on the body of mori.vrm, whose narrow shoulders put the sleeve through it as they turn (G-2149).
 */
export const backgroundLookOf = (id: number, pool: string | undefined, armed: boolean, url = ""): ModelVariant => {
  const look = variantOf(id, undefined, !armed && (pool === "civilian" || pool === "vendor" || pool === "driver"));
  return armed || /(^|\/)mori\.\w+$/.test(url) ? { ...look, accessories: look.accessories.filter((a) => a.id !== "bag") } : look;
};

/** The brightest channel of a child's leggings, and their colour where the outfit names none. */
const LEGGINGS_MAX = 0x34;
const LEGGINGS = "#23262d";

/** A child's look: the outfit with plain dark leggings, in the hue of its skirt or trousers. */
export const childLookOf = (look: ModelVariant): ModelVariant => {
  const rgb = [1, 3, 5].map((i) => parseInt((look.bottom ?? LEGGINGS).slice(i, i + 2), 16));
  const k = Math.min(1, LEGGINGS_MAX / Math.max(...rgb, 1));
  return { ...look, leggings: `#${rgb.map((c) => Math.round(c * k).toString(16).padStart(2, "0")).join("")}` };
};

/** The background variant is one of the older ones (grey hair, a bent back): a role may ask for one or refuse it (ADR-0117 §6). */
export const isAgedVariant = (id: number): boolean => seededAge(id) !== null;

/** The background variant a look seed asks for, 1..BACKGROUND_VARIANTS (independent of the pool's file draw). */
export const backgroundVariantOf = (look: number): number => 1 + (mix(look ^ 0x1f83d9ab) % BACKGROUND_VARIANTS);

/** A variant as text: two variants with the same text look the same. */
export const variantText = (v: ModelVariant): string =>
  [v.skin, v.hair, v.top, v.bottom, v.tie, v.necktie, v.leggings, v.topFrom === null ? null : "t", v.bottomFrom === null ? null : "b", ...v.accessories.map((a) => `${a.id}:${a.color}`), figureText(v.figure)].join("|");

/**
 * Which background variants of each file are dressed now (ADR-0076 §3): up to
 * `VARIANTS_PER_FILE` different ones; a further character takes the nearest of those.
 */
export class VariantBudget {
  private readonly worn = new Map<string, Map<number, number>>();

  constructor(private readonly limit = VARIANTS_PER_FILE) {}

  /** The variant a character of `file` asking for `wanted` wears; counted until `give`. */
  take(file: string, wanted: number): number {
    const counts = this.worn.get(file) ?? new Map<number, number>();
    this.worn.set(file, counts);
    let id = wanted;
    if (!counts.has(wanted) && counts.size >= this.limit) {
      id = [...counts.keys()].reduce((best, k) => (Math.abs(k - wanted) < Math.abs(best - wanted) || (Math.abs(k - wanted) === Math.abs(best - wanted) && k < best) ? k : best));
    }
    counts.set(id, (counts.get(id) ?? 0) + 1);
    return id;
  }

  give(file: string, id: number): void {
    const counts = this.worn.get(file);
    const n = counts?.get(id);
    if (!counts || n === undefined) return;
    if (n <= 1) counts.delete(id);
    else counts.set(id, n - 1);
  }

  /** Different variants of `file` dressed now. */
  countOf(file: string): number {
    return this.worn.get(file)?.size ?? 0;
  }
}
