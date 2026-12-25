import type { FacadeFrame } from "../facade-frame";
import { designOf, lookOfId } from "../facade2077/assigned";
import { type SuperColors, type SuperType, superColors } from "./colors";
import { type SuperFrame, superFront } from "./frame";
import { akwedukt } from "./types/akwedukt";
import { arkada } from "./types/arkada";
import { golebnik } from "./types/golebnik";
import { jarzmo } from "./types/jarzmo";
import { kapsuly } from "./types/kapsuly";
import type { Envelope, SuperKind, SuperSize } from "./types/kind";
import { nawis } from "./types/nawis";
import { warsztat } from "./types/warsztat";
import { wodociag } from "./types/wodociag";

/**
 * Which tenement gets which superstructure of 2077 (ADR-0143, P3b): a table made by hand for the nine round the clinic,
 * by how high each rises, how wide its front is and what its front of 2077 carries, no two that touch alike. A building
 * off the table keeps the tiers of `vertical-plan.ts`.
 */

/** What each type is made for: storeys (3 m of `rise` each) from and to, the least front and the least depth (m). */
export const RANGE: Readonly<Record<SuperType, { readonly storeys: readonly [number, number]; readonly wide: number; readonly deep: number }>> = {
  arkada: { storeys: [2, 3], wide: 6, deep: 6 },
  golebnik: { storeys: [2, 3], wide: 5, deep: 5 },
  warsztat: { storeys: [2, 3], wide: 5, deep: 5 },
  kapsuly: { storeys: [2, 6], wide: 5, deep: 4 },
  nawis: { storeys: [4, 6], wide: 11, deep: 8 },
  jarzmo: { storeys: [4, 8], wide: 8.5, deep: 7 },
  akwedukt: { storeys: [6, 8], wide: 13, deep: 8 },
  wodociag: { storeys: [3, 8], wide: 4.6, deep: 4.6 },
};

/** Can the type stand on a house that rises so many storeys, so wide and so deep? */
export const fits = (type: SuperType, storeys: number, wide: number, deep: number): boolean => {
  const r = RANGE[type];
  return storeys >= r.storeys[0] && storeys <= r.storeys[1] && wide >= r.wide && deep >= r.deep;
};

/** The dark slope from the cornice to the superstructure's foot: along the front from and to, back to, its height, and its back's ends where the house widens. */
export interface Slope {
  readonly u0: number;
  readonly u1: number;
  readonly back: number;
  readonly out: number;
  readonly high: number;
  readonly behind?: readonly [number, number];
}

/** A house of the table, bound to its type. */
export interface SuperDesign {
  readonly id: string;
  readonly type: SuperType;
  /** Why this type here. */
  readonly why: string;
  /** The room that is its heart, or null: a quiet house. */
  readonly heart: (rise: number) => string | null;
  readonly lesser: readonly string[];
  readonly depth: number;
  readonly slope: Slope | null;
  readonly colors: (plaster: string, accent: string) => SuperColors;
  readonly draw: (fr: SuperFrame, m: SuperColors, rise: number, bay: number) => void;
  readonly envelope: (length: number, m: SuperColors, rise: number, bay: number) => Envelope;
}

const house = <O extends SuperSize>(id: string, kind: SuperKind<O>, why: string, warm: string, size: Omit<O, "rise" | "bay">, slope: Slope | null = null): SuperDesign => {
  const sized = (rise: number, bay: number): O => ({ ...size, rise, bay }) as unknown as O;
  return {
    id, type: kind.type, why, heart: (rise) => kind.heart(sized(rise, 1)), lesser: kind.lesser, depth: sized(0, 1).depth, slope,
    colors: (plaster, accent) => superColors(kind.type, plaster, accent, warm),
    draw: (fr, m, rise, bay) => kind.draw(fr, m, sized(rise, bay)),
    envelope: (length, m, rise, bay) => kind.envelope(length, m, sized(rise, bay)),
  };
};

/** The ads atlas's fields (`canyon-signs.ts`): two boards and the pharmacy's banner. */
const SEKI = 1;
const CEBULARZ = 2;
const PHARMACY = 6;

const DESIGNS: readonly SuperDesign[] = [
  // The north side, from the west.
  house("w67499280", nawis, "the widest front of the side carries the broad body over the street, between two low neighbours", "#ffcf90", { depth: 12.6, ad: CEBULARZ }),
  house("w67499274", golebnik, "a front of seven metres takes a tower and no more; the parcel lockers and the pachinko's couriers want a pigeon post", "#7dffb4", { depth: 13 }, { u0: 0, u1: 7.26, back: -13, out: -0.45, high: 0.5, behind: [1.4, 7.05] }),
  house("w67499276", warsztat, "the workshop over the ramen bar's metal front, low between the pigeon post and the clinic", "#ffb45a", { depth: 8.5, span: [0.55, 7.06] }, { u0: 0, u1: 7.61, back: -12, out: -0.3, high: 0.5, behind: [0.65, 7] }),
  house("w67499277", arkada, "the clinic: a conservatory of healing plants over its comb of ribs, the row's warmest light", "#ffc070", { depth: 7.7, sign: PHARMACY, ledge: -0.2 }, { u0: 0, u1: 9.3, back: -12, out: -0.3, high: 0.7, behind: [0, 7.8] }),
  house("w67499278", jarzmo, "six storeys on the corner: the mass that hangs over the turn, quiet beside the clinic", "#a9e6ff", { depth: 10.5, span: [0.27, 10.45], side: { at: -1, cell: SEKI } }),
  // The south side, from the west.
  house("w66330644", akwedukt, "Neon Koi: six storeys on a front of twenty-one metres, and its middle arch the pond of the carp of P4", "#ff3d8b", { depth: 8, span: [1.72, 19.58] }, { u0: 0, u1: 21.3, back: -12, out: -0.4, high: 0.25, behind: [1.75, 21.3] }),
  house("w66330638", kapsuly, "Hotel Vanilla: the hotel's own capsules, its long open side full of them", "#ffc178", { depth: 9, open: -1, span: [0.2, 8.55], backs: [-34, -20.5, -8.6] }),
  house("w67498760", wodociag, "the house with the cut corner: tanks need no corner; quiet between the hotel and the terrace", "#ff7a2f", { depth: 8, span: [0.4, 17.45], dish: 1 }, { u0: 0, u1: 17.9, back: -11, out: -0.3, high: 0.4 }),
  house("r1156579", arkada, "two storeys on four bays: a gallery under a pergola, the end of the row by the evening light", "#ffb35c", { depth: 9 }, { u0: 0, u1: 12.32, back: -12, out: -0.3, high: 0.7 }),
];

/** The table, for the tests and the reports. */
export const superDesigns = (): readonly SuperDesign[] => DESIGNS;

const BY_LOOK: ReadonlyMap<number, SuperDesign> = new Map(DESIGNS.map((d) => [lookOfId(d.id), d]));

/** The superstructure of a building, or null: off the table, or its house no longer fits the type. */
export const superDesignOf = (f: FacadeFrame): SuperDesign | null => {
  const d = BY_LOOK.get(f.b.look >>> 0);
  const front = d && superFront(f);
  return front && fits(d.type, Math.round((f.b.rise ?? 0) / 3), front.length, d.depth) ? d : null;
};

/** Its colours: the accent is its front's (`designOf`). */
export const superColorsOf = (f: FacadeFrame, d: SuperDesign): SuperColors => d.colors(f.style.plaster, designOf(f)?.accent ?? "#ffffff");
