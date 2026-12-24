import { hexColor } from "../../mesh-sink";
import { type Rgb, mix, scale } from "./frame";

/** The colours of the superstructures of 2077 (ADR-0143, P3b): two materials and one accent on a house, the walls mixed from its own plaster. */

export type SuperType = "arkada" | "golebnik" | "warsztat" | "kapsuly" | "nawis" | "jarzmo" | "akwedukt" | "wodociag";

export const rgb = (hex: string): Rgb => {
  const [r, g, b] = hexColor(hex);
  return [r, g, b];
};

/** The type's own tone and its weight in the wall's colour. */
const TONE: Readonly<Record<SuperType, readonly [string, number]>> = {
  arkada: ["#3f6a5c", 0.45],
  golebnik: ["#5a4630", 0.55],
  warsztat: ["#7a3a22", 0.6],
  kapsuly: ["#9a8f7c", 0.5],
  nawis: ["#6e4434", 0.6],
  jarzmo: ["#3f5878", 0.6],
  akwedukt: ["#7a5a34", 0.25],
  wodociag: ["#8a4c26", 0.75],
};

/** How much of its plaster's light a wall over the roofs keeps ("mrok 2"). */
const DUSK = 0.5;

export interface SuperColors {
  /** The walls. */
  readonly skin: Rgb;
  readonly steel: Rgb;
  /** The house's one accent, from its front (`designOf`). */
  readonly accent: Rgb;
  /** The warm light of its rooms. */
  readonly warm: Rgb;
}

export const superColors = (type: SuperType, plaster: string, accent: string, warm: string): SuperColors => {
  const [tone, weight] = TONE[type];
  return { skin: mix(scale(rgb(plaster), DUSK), rgb(tone), weight), steel: mix(rgb("#3b3e47"), scale(rgb(plaster), 0.35), 0.25), accent: rgb(accent), warm: rgb(warm) };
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
/** What nothing lights: shafts, gaps, frames. */
export const DARK: Rgb = [0.075, 0.072, 0.095];
/** Glass with nothing behind it. */
export const BLIND: Rgb = [0.03, 0.035, 0.055];

export const darker = (c: Rgb): Rgb => scale(c, 0.55);
export const lighter = (c: Rgb): Rgb => scale(c, 1.35);
