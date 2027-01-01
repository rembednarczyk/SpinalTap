import { LAMPED } from "../../../npr/toon-rooms";
import type { Hood } from "./parts";

/**
 * The own designs of the buildings the story goes to round the clinic (ADR-0143, P3a-2), as data on top of their family's:
 * the crown over the roof, and what no other house of the family has.
 */


/** What stands on a roof's edge (`crown.ts`); its heights in metres over the cornice (a comb, a gable, iron) or the roof (an attic). */
export type Crown =
  /** Fins between posts with spikes; `posts`: where they stand (shares of the front) if not evenly; `cross`: a lit one over this field between two posts, from 0; `net`: lit threads in this one for its fins; `soft`: its light lower and thinner, for the wall under it has light of its own. */
  | { readonly kind: "comb"; readonly high: number; readonly posts?: readonly number[]; readonly cross?: number; readonly net?: number; readonly soft?: true }
  /** A heavy coping with its middle or its ends raised, or three balls on it. */
  | { readonly kind: "attic"; readonly raised: "middle" | "ends" | "balls"; readonly high: number }
  /** Iron arches over a share of the bays, in the middle or at both `ends`; `herbs` dry in them where vines grow on others. */
  | { readonly kind: "iron"; readonly arcade: number; readonly high: number; readonly ends?: true; readonly herbs?: true }
  /** Steel sheets with turbines by one side (1: the wall's end), so high over the roof; a tank and a mast where no tower stands behind. */
  | { readonly kind: "plant"; readonly side: -1 | 1; readonly tank: boolean; readonly turbine: number }
  /** Wavy gables: each one's middle as a share of the front, its width and height; `bold`: its light wider, its field washed in it. */
  | { readonly kind: "gable"; readonly gables: readonly { readonly at: number; readonly wide: number; readonly high: number }[]; readonly bold?: true };

/** Where the ramen's flue ends in the world (`story-parts.ts`), for the steam over it (`screen-fx.ts`). */
export const FLUE_TOP = { x: 310.7, y: 15, z: -72.7 } as const;

export interface StoryDesign {
  /** Where the balcony of a comb of one hangs: its bay (from 0) and storey (from 1), if not over the door. */
  readonly balcony?: { readonly bay: number; readonly row: number; readonly bays?: number };
  /** The hoods over the first storey's windows, by turns, where they are not the layout's. */
  readonly hoods?: readonly [Hood, Hood];
  /** The goat of the city's arms in the cartouche over the door (`portal.ts`). */
  readonly goat?: true;
  readonly crown?: Crown;
  /** The foot of a grand order's pilasters, one line along the front (m over the ground floor); without it each starts over the ledge or what hangs there. */
  readonly pilasters?: number;
  /** A flue up the front: metres along it, and how far over the roof it ends. */
  readonly flue?: { readonly u: number; readonly over: number };
  /** The shop window at this place along the front (m) keeps its light at night, whatever the shader draws its shutter by. */
  readonly open?: { readonly u: number };
  /** The windows of a ground floor without shop fronts have a bar behind them, in light of this colour: the shader leaves a ground floor's homes dark. */
  readonly lamps?: string;
}

/**
 * Behind five of these fronts P3b's towers start low over the roof: an arcade's deck lies 95 cm over it (the clinic,
 * r1156579). The crowns there end under its top and the deck stops behind them, and Neon Koi's gables leave the middle of
 * the edge for its carp (P4).
 */
export const STORY: Readonly<Record<string, StoryDesign>> = {
  // The clinic: the comb in turquoise under its cross; its middle posts stand clear of the city's sign on the tower behind.
  w67499277: { crown: { kind: "comb", high: 1.98, posts: [0, 0.2, 0.69, 1], cross: 2, net: 2, soft: true }, balcony: { bay: 0, row: 2, bays: 2 }, hoods: ["triangle", "arch"], goat: true },
  // Neon Koi: two gables of a wave, unequal, the carp's room between them; the last window by its corner lit again.
  w66330644: { crown: { kind: "gable", gables: [{ at: 0.128, wide: 4.9, high: 3.4 }, { at: 0.892, wide: 3.9, high: 2.7 }], bold: true }, hoods: ["arch", "arch"], open: { u: 20 } },
  // Ramen: the kitchen's flue up the front.
  w67499276: { crown: { kind: "plant", side: 1, tank: false, turbine: 1.35 }, flue: { u: 0.62, over: 2.6 } },
  // Kusuri: herbs dry in the iron at both ends of the roof.
  w66330642: { crown: { kind: "iron", arcade: 0.25, high: 2.3, ends: true, herbs: true } },
  // The pachinko: its balls on the attic, its pilasters all from over its neon.
  w67499274: { crown: { kind: "attic", raised: "balls", high: 1.62 }, pilasters: 5.02 },
  // Hotel Vanilla: the Stary Buks lit on its ground floor; a vase on each of its two raised ends, and a balustrade between.
  w66330638: { crown: { kind: "attic", raised: "ends", high: 3.05 }, lamps: LAMPED.hex },
  r1156579: { crown: { kind: "plant", side: -1, tank: false, turbine: 0.92 } },
};
