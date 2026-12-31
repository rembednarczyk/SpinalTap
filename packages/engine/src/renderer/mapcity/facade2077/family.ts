import type { FacadeFrame } from "../facade-frame";
import { DRESS_FLAG, type Rgba, hexColor } from "../../mesh-sink";

/**
 * The families of the fronts of 2077 (ADR-0143, P3): each has its own silhouette, its own rhythm and one accent of
 * light. Building onto a tenement keeps its plaster, height, doors and signs; the families add stucco, iron and metal.
 */

/** The comb (radiator ribs), the grand order (pilasters), the lace (balconies), the capsule (a metal bay) and the wave. */
export type Family = "comb" | "order" | "lace" | "capsule" | "wave";

/** A door of the street furniture on a front (`WORLD_STREET_PROPS`): metres along the wall to its middle, its size and its foot over the ground floor. */
export interface FrontDoor {
  readonly u: number;
  readonly width: number;
  readonly height: number;
  readonly foot: number;
  /** A phone leaves a shop's door here as the street's own dark leaf: its triangles for the fronts are all spent on those by the clinic. */
  readonly far?: true;
}

/** What a building of the table gets. */
export interface FacadeDesign {
  /** The OSM id. */
  readonly id: string;
  readonly family: Family;
  /** 0..11: the composition (`layout % 3`, where the balconies and the bay go) and the ornament (`layout % 4`, the hoods over the windows). */
  readonly layout: number;
  /** The accent's colour, and the metal's where the family's is not the building's. */
  readonly accent: string;
  readonly metal?: string;
  /** A neon burns its wall white at night: its stucco is darker than the plaster (`OVERLIT`), and its shop's board has a dark plate behind it. */
  readonly overlit?: true;
  /** Its shop's board is of glass over a wall of blocks: it has the dark plate too. */
  readonly backed?: true;
  /** Its walls have broad places without plaster, to be read from the street (`npr/wall-spots.ts`). */
  readonly bare?: true;
  /** Dried herbs hang from its balconies, not vines. */
  readonly herbs?: true;
  /** The doors on its fronts by the front's index among them (in the outline's order). */
  readonly doors: readonly (FrontDoor & { readonly front: number })[];
  /** The street furniture on its fronts (house plates, a room's detail stood against them): their stretch of the wall, metres along it and over the ground floor. */
  readonly fixtures?: readonly { readonly front: number; readonly u0: number; readonly u1: number; readonly y0: number; readonly y1: number }[];
  /** Bays (from 0) and storeys (from 1) kept clear of all but the windows' frames. */
  readonly clear?: { readonly bay: number; readonly rows: readonly [number, number] };
  /** The patron saint's picture there (`mural.ts`). */
  readonly mural?: true;
}

/** How much lighter the stucco is than the plaster it lies on: darker, it was lost on the wall at night. */
export const STUCCO = 1.4;
/** And how much darker on a wall its own neon burns white (`FacadeDesign.overlit`). */
export const OVERLIT = 0.55;

/** How much of the stucco's light its big plain pieces keep, the cornices' slabs, the shop fronts' frames, a hood's field and a comb's posts: by day all of it burned to one white, and nothing on it told apart. */
export const STONE = 0.78;

/** The metal of a family (`FacadeDesign.metal` over it). */
const METAL: Readonly<Record<Family, string>> = { comb: "#5a4438", order: "#4a4c50", lace: "#22262b", capsule: "#66747f", wave: "#4b3a36" };

/** The colours of one front. */
export interface FrontColors {
  readonly stucco: Rgba;
  /** The stucco of the big plain pieces (`STONE`). */
  readonly stone: Rgba;
  readonly metal: Rgba;
  readonly dark: Rgba;
  readonly light: Rgba;
  readonly glow: Rgba;
}

export const scaled = (c: Rgba, k: number): Rgba => [Math.min(c[0] * k, 1), Math.min(c[1] * k, 1), Math.min(c[2] * k, 1), c[3]];

/** The plaster's stucco. */
export const stuccoOf = (plaster: string, overlit = false): Rgba => scaled(hexColor(plaster), overlit ? OVERLIT : STUCCO);

export const frontColors = (f: FacadeFrame, d: FacadeDesign): FrontColors => {
  const metal = hexColor(d.metal ?? METAL[d.family]);
  const stucco = stuccoOf(f.style.plaster, d.overlit);
  return { stucco, stone: scaled(stucco, STONE), metal, dark: scaled(metal, 0.5), light: scaled(metal, 1.35), glow: hexColor(d.accent, DRESS_FLAG.lit) };
};
