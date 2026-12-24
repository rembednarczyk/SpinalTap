import { COLD, DARK, HONEY, type SuperColors, lighter } from "../colors";
import { type Pt, type Rgb, type SuperFrame, mix } from "../frame";
import { bar, bloomDisc, litPane } from "../glow";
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

/** The stained window: dark wedges, each fifth lighter, honey in the middle where the council's lamp is. */
const stained = (fr: SuperFrame, m: SuperColors, c: number, v: number, room: string): void => {
  const at = (r: number, i: number, w: number): Pt => [c + Math.cos(((i + 0.5) / 16) * Math.PI * 2 - Math.PI / 2) * r, v + Math.sin(((i + 0.5) / 16) * Math.PI * 2 - Math.PI / 2) * r, w];
  const r = R - 0.42;
  fr.part("lantern rim");
  for (let i = 0; i < 16; i++) fr.quad(at(r, i, OUT), at(R, i, OUT), at(R, i + 1, OUT), at(r, i + 1, OUT), lighter(m.steel));
  for (let i = 0; i < 16; i++) litPane(fr, room, [[c, v, OUT - 0.12], at(r, i, OUT - 0.12), at(r, i + 1, OUT - 0.12)], { color: mix(m.accent, WINE, [0.75, 0.55, 0.85, 0.3, 0.65][i % 5]!), strength: 0.65, floor: 1 });
  litPane(fr, room, Array.from({ length: 10 }, (_, i): Pt => [c + Math.cos((i * Math.PI) / 5) * r * 0.44, v + Math.sin((i * Math.PI) / 5) * r * 0.44, OUT - 0.1]), { color: HONEY, strength: 0.95, floor: 1 });
  bloomDisc(fr, (x, y) => [c + x, v + y, WALL + 0.05], R + 1.7, R + 1.5, m.accent, 0.42);
  // The sky's line round the drum's face, brightest over its top half: against the night it had no edge.
  fr.part("rim");
  for (let i = 0; i < 16; i++) fr.quad(at(R - 0.075, i, OUT + 0.015), at(R, i, OUT + 0.015), at(R, i + 1, OUT + 0.015), at(R - 0.075, i + 1, OUT + 0.015), COLD, { glow: i > 3 && i < 12 ? 0.4 : 0.26 });
  fr.part("glazing bars");
  for (let i = 0; i < 4; i++) {
    const [x, y] = [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r];
    fr.beam([c - x, v - y, OUT - 0.06], [c + x, v + y, OUT - 0.06], 0.09, 0.06, DARK);
  }
};

const plainWindow = (fr: SuperFrame, m: SuperColors, c: number, v: number, n: number, room: string): void => {
  const r = fr.far ? R : R - 0.35;
  const at = (i: number): Pt => [c + Math.cos(((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2) * r, v + Math.sin(((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2) * r, OUT + 0.01];
  litPane(fr, room, Array.from({ length: n }, (_, i) => at(i)), { color: mix(m.accent, WINE, 0.45), strength: 0.6, floor: 1 });
  if (fr.far) return;
  litPane(fr, room, [0, 1, 2, 3].map((i): Pt => [c + Math.cos((i * Math.PI) / 2) * 0.95, v + Math.sin((i * Math.PI) / 2) * 0.95, OUT + 0.03]), { color: HONEY, strength: 0.9, floor: 1 });
  bar(fr, c - R * 0.8, c + R * 0.8, v - 0.05, v + 0.05, OUT + 0.05);
  bar(fr, c - 0.05, c + 0.05, v - R * 0.8, v + R * 0.8, OUT + 0.05);
};

export const councilLantern = (fr: SuperFrame, m: SuperColors, p: Hall, room: string): void => {
  const { c } = p;
  const { v } = lanternAxis(p);
  const n = fr.full ? 16 : fr.far ? 6 : 7;
  const at = (i: number, w: number): Pt => [c + Math.cos(((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2) * R, v + Math.sin(((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2) * R, w];
  const low = v - Math.sqrt(R * R - SADDLE * SADDLE);
  fr.layer(c - R + 0.35, c + R - 0.35, WALL, OUT, low, v + R);
  fr.part("council lantern");
  for (let i = 0; i < n; i++) fr.quad(at(i, OUT), at(i, WALL), at(i + 1, WALL), at(i + 1, OUT), mix(m.skin, m.steel, 0.6));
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
