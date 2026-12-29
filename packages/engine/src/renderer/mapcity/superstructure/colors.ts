import { PANE_LOOK } from "../../../npr/toon-panes";
import { hexColor } from "../../mesh-sink";
import { type Rgb, mix, scale } from "./frame";

/** The colours of the superstructures of 2077 (ADR-0143, P3b): two materials and one accent on a house, the walls mixed from its own plaster. */

export type SuperType = "arkada" | "golebnik" | "warsztat" | "kapsuly" | "nawis" | "jarzmo" | "akwedukt" | "wodociag";

export const rgb = (hex: string): Rgb => {
  const [r, g, b] = hexColor(hex);
  return [r, g, b];
};

/** The walls' three colours of the sketch of the look (`docs/plany/karta-wizji.md`) and its rust. */
const NAVY = "#3c4668";
const PLUM = "#6a3a4c";
const TEAL = "#36585c";
const RUST = "#7a4436";
/** How far the night pulls rust from its grey, the other walls by `PANE_LOOK.rich`: as far as they the great tanks were the loudest thing on the roofs. */
const RUST_RICH = 1.3;
/** The type's own, no two neighbours alike. */
const TONE: Readonly<Record<SuperType, string>> = {
  arkada: TEAL, golebnik: NAVY, warsztat: RUST, kapsuly: NAVY, nawis: PLUM, jarzmo: NAVY, akwedukt: PLUM, wodociag: RUST,
};
/** How much of a wall's colour is its type's; the rest is its plaster's, by half its light. */
const WEIGHT = 0.85;
const DUSK = 0.5;

export interface SuperColors {
  /** The walls. */
  readonly skin: Rgb;
  readonly steel: Rgb;
  /** The top edge of a wall, the arches' surrounds: a cold lilac of twice the wall's light, the line a crown is read by from the street. */
  readonly trim: Rgb;
  /** The house's one accent, from its front (`designOf`). */
  readonly accent: Rgb;
  /** The warm light of its rooms. */
  readonly warm: Rgb;
}

const LILAC = rgb("#8f86b8");
const TRIM = 2;
/** The type's colour as it is painted: rust so much nearer its grey that the night's pull leaves it at its own. */
const toneOf = (type: SuperType): Rgb => {
  const c = rgb(TONE[type]);
  const grey = lightOf(c);
  return TONE[type] === RUST ? mix([grey, grey, grey], c, RUST_RICH / PANE_LOOK.rich) : c;
};
const lightOf = (c: Rgb): number => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

export const superColors = (type: SuperType, plaster: string, accent: string, warm: string): SuperColors => {
  const skin = mix(scale(rgb(plaster), DUSK), toneOf(type), WEIGHT);
  return { skin, trim: scale(LILAC, (TRIM * lightOf(skin)) / lightOf(LILAC)), steel: mix(rgb("#5f687e"), scale(rgb(plaster), 0.35), 0.2), accent: rgb(accent), warm: rgb(warm) };
};

/** The lamps of a heart: cream and honey, amber between them, one pink pane, one cyan, and a pane nobody washed. */
export const CREAM = rgb("#ffc862");
export const HONEY = rgb("#ff9338");
export const AMBER = rgb("#ffb35c");
export const PINK = rgb("#ff4fae");
export const CYAN = rgb("#58d4f5");
export const GRIMY = rgb("#8a6a3c");
/** The sky's cold light on an edge, and the lamps of the quiet houses. */
export const COLD = rgb("#7d93c4");
export const LAMP_COLD = rgb("#d8e6ff");
export const LAMP_WARM = rgb("#ffc27a");
/** The colours of lamps, not of tubes: their bloom keeps its own in every district. */
export const LAMPS: readonly Rgb[] = [CREAM, HONEY, AMBER, LAMP_COLD, LAMP_WARM];
/** What nothing lights: shafts, gaps, frames. */
export const DARK: Rgb = [0.075, 0.072, 0.095];
/** Glass with nothing behind it. */
export const BLIND: Rgb = [0.03, 0.035, 0.055];

export const darker = (c: Rgb): Rgb => scale(c, 0.55);
export const lighter = (c: Rgb): Rgb => scale(c, 1.35);
