import { COLD, type SuperColors, lighter } from "../colors";
import { type Pt, type Rgb, type SuperFrame, mix, scale } from "../frame";
import { type PaneLook, bloomDisc, litPane, rounded } from "../glow";
import { bearBar, bearBeam, bearBox } from "../parts";

/** The council's round lantern on the aqueduct (ADR-0143, P3b): a drum out over the street with a stained window, on two saddles and two great brackets. */

/** The drum's radius, how far out it comes, the hall's front it comes from, half the distance of its brackets (m). */
const R = 2.6;
const OUT = 0.83;
const WALL = -3;
const SADDLE = 1.25;

export interface Hall {
  readonly c: number;
  /** The hall's floor and its cornice. */
  readonly hall: number;
  readonly eave: number;
}

/** Its middle's height, its radius. */
export const lanternAxis = ({ hall, eave }: Hall): { readonly v: number; readonly r: number } => ({ v: Math.max(hall + R + 0.55, (hall + eave) / 2), r: R });

/** Wine-dark glass, the tone its panes are cut from. */
const WINE: Rgb = [0.25, 0.03, 0.16];
/** The rose: its spokes, its ring and its stains are the shader's, the council's round room behind it. */
const rose = (c: number, v: number): PaneLook => ({ shape: "round", room: "office", bars: 3, between: [c - R, c + R], floor: v - R + 0.3, seed: 21 });

/** The stained window: wedges of wine-dark glass, honey in the middle where the council's lamp is, a rim and the sky's line round it. */
const stained = (fr: SuperFrame, m: SuperColors, c: number, v: number, room: string): void => {
  const at = (r: number, i: number, w: number): Pt => [c + Math.cos(((i + 0.5) / 16) * Math.PI * 2 - Math.PI / 2) * r, v + Math.sin(((i + 0.5) / 16) * Math.PI * 2 - Math.PI / 2) * r, w];
  const r = R - 0.42;
  fr.part("lantern rim");
  for (let i = 0; i < 16; i++) fr.quad(at(r, i, OUT), at(R, i, OUT), at(R, i + 1, OUT), at(r, i + 1, OUT), lighter(m.steel));
  litPane(fr, room, rounded((x, y) => [c + x, y, OUT - 0.12], r, v, r, 16), { color: mix(m.accent, WINE, 0.4), strength: 0.95 }, rose(c, v));
  bloomDisc(fr, (x, y) => [c + x, v + y, WALL + 0.05], R + 1.7, R + 1.5, m.accent, 0.42);
  // The sky's line round the drum's face, brightest over its top half: against the night it had no edge.
  fr.part("rim");
  for (let i = 0; i < 16; i++) fr.quad(at(R - 0.075, i, OUT + 0.015), at(R, i, OUT + 0.015), at(R, i + 1, OUT + 0.015), at(R - 0.075, i + 1, OUT + 0.015), COLD, { glow: i > 3 && i < 12 ? 0.5 : 0.3 });
};

const plainWindow = (fr: SuperFrame, m: SuperColors, c: number, v: number, n: number, room: string): void => {
  const r = fr.far ? R : R - 0.35;
  litPane(fr, room, rounded((x, y) => [c + x, y, OUT + 0.01], r, v, r, n), { color: mix(m.accent, WINE, 0.45), strength: 0.85 }, rose(c, v));
};

export const councilLantern = (fr: SuperFrame, m: SuperColors, p: Hall, room: string): void => {
  const { c } = p;
  const { v } = lanternAxis(p);
  const n = fr.full ? 16 : fr.far ? 6 : 7;
  const at = (i: number, w: number): Pt => [c + Math.cos(((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2) * R, v + Math.sin(((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2) * R, w];
  const low = v - Math.sqrt(R * R - SADDLE * SADDLE);
  fr.layer(c - R + 0.35, c + R - 0.35, WALL, OUT, low, v + R);
  fr.part("council lantern");
  // Its side looks down at the street, out of the sky's light: a paint half as light again, or by night it is a hole.
  const drum = scale(mix(m.skin, m.steel, 0.6), 1.5);
  for (let i = 0; i < n; i++) fr.quad(at(i, OUT), at(i, WALL), at(i + 1, WALL), at(i + 1, OUT), drum);
  if (fr.full) stained(fr, m, c, v, room);
  else plainWindow(fr, m, c, v, n, room);
  if (fr.far) return;
  for (const s of [-1, 1]) {
    const u = c + s * SADDLE;
    bearBox(fr, "saddle", u - 0.2, u + 0.2, low - 0.4, low + 0.02, WALL, OUT - 0.15, m.steel, fr.full ? "flrd" : s < 0 ? "l" : "r");
    const [foot, head]: [Pt, Pt] = [[u, Math.max(3.2, low - 4), WALL - 0.05], [u, low - 0.3, OUT - 0.5]];
    if (!fr.full) {
      bearBar(fr, "great bracket", foot, head, 0.4, m);
      continue;
    }
    bearBeam(fr, "great bracket", foot, head, 0.4, 0.55, m.steel);
    bearBeam(fr, "great bracket", [u, low - 2.1, WALL - 0.05], [u, low - 1.2, WALL + 1.75], 0.26, 0.3, m.steel);
  }
};
