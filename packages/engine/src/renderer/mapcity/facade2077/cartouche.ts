import { type Rgba, hexColor } from "../../mesh-sink";
import type { FrontColors } from "./family";
import type { Corner, Front } from "./front";
import { type Joint, cushion, limb, scroll } from "./relief";

/**
 * The cartouche over a door (ADR-0143 P3a-3), as the vision's kit makes it (`kit/ornament/detale.js`, `koziol.js`): a shield on a
 * wavy ground, a gilt rim, scrolls and a shell round it. Over the clinic's portal the goat of Lublin's arms climbs a vine in it, his
 * horns and hooves gilt (`portal.ts`); on the other fronts a gilt rose.
 */
/** Old gold; its mark keeps it out of the one colour the neons paint a house in (`INSERT_MARK.gilt`). */
export const GILT: Rgba = hexColor("#d9a84e");
/** The whole of it to the vision's height h: half its width, over its middle and under it (shares of h); how far out over its foot (of h / 2) and how far that stands out, past the string course (m). */
export const CREST = { plain: 0.36, up: 0.48, down: 0.45, out: 0.3, stand: 0.13 } as const;

/** The goat, one unit high, facing left: his limbs' joints from the vision's skeleton. */
const GOAT: readonly (readonly Joint[])[] = [
  // The far legs first, then the trunk, the neck and the head, the near legs, the tail.
  [[0.215, 0.33, 0, 0.078], [0.225, 0.24, 0, 0.058], [0.205, 0.185, 0, 0.036], [0.25, 0.14, 0, 0.0245], [0.29, 0.108, 0, 0.0205], [0.278, 0.055, 0, 0.0165], [0.266, 0.02, 0, 0.018]],
  [[0.01, 0.56, 0, 0.056], [-0.04, 0.5, 0, 0.044], [-0.095, 0.478, 0, 0.029], [-0.18, 0.495, 0, 0.022], [-0.206, 0.488, 0, 0.0205], [-0.228, 0.435, 0, 0.0155], [-0.236, 0.4, 0, 0.017]],
  [[0.27, 0.27, 0, 0.02], [0.205, 0.335, 0.012, 0.085], [0.165, 0.405, 0.016, 0.09], [0.095, 0.49, 0.016, 0.092], [0.025, 0.575, 0.016, 0.102], [-0.01, 0.65, 0.014, 0.085], [-0.045, 0.72, 0.012, 0.062], [-0.066, 0.785, 0.01, 0.046], [-0.07, 0.845, 0.01, 0.036]],
  [[-0.045, 0.85, 0.02, 0.03], [-0.085, 0.832, 0.026, 0.044], [-0.125, 0.806, 0.022, 0.034], [-0.165, 0.781, 0.016, 0.026], [-0.2, 0.764, 0.01, 0.012]],
  [[-0.14, 0.77, 0.004, 0.014], [-0.146, 0.728, 0.004, 0.017], [-0.128, 0.668, 0, 0.002]],
  [[-0.05, 0.848, 0.04, 0.011], [-0.005, 0.852, 0.045, 0.017], [0.045, 0.828, 0.03, 0.003]],
  [[0.2, 0.345, 0.05, 0.07], [0.15, 0.255, 0.05, 0.062], [0.098, 0.2, 0.045, 0.04], [0.135, 0.145, 0.03, 0.0255], [0.17, 0.105, 0.025, 0.0205], [0.15, 0.055, 0.02, 0.0165], [0.135, 0.02, 0.02, 0.018]],
  [[0.0, 0.6, 0.06, 0.055], [-0.05, 0.555, 0.06, 0.046], [-0.105, 0.56, 0.05, 0.0295], [-0.19, 0.615, 0.035, 0.0225], [-0.218, 0.63, 0.03, 0.021], [-0.268, 0.61, 0.025, 0.0155], [-0.305, 0.6, 0.02, 0.017]],
  [[0.255, 0.385, 0.01, 0.026], [0.3, 0.425, 0.01, 0.022], [0.318, 0.47, 0.01, 0.0135], [0.306, 0.5, 0, 0.004]],
];
const GOAT_GILT: readonly (readonly Joint[])[] = [
  // The two horns in one long bow, and the four hooves.
  [[-0.066, 0.862, 0.03, 0.021], [-0.05, 0.925, 0.03, 0.02], [0.0, 0.978, 0.03, 0.018], [0.07, 0.99, 0.03, 0.0155], [0.135, 0.958, 0.02, 0.0115], [0.17, 0.905, 0.01, 0.005]],
  [[-0.05, 0.868, 0.01, 0.016], [-0.02, 0.915, 0.01, 0.016], [0.03, 0.94, 0.01, 0.014], [0.085, 0.93, 0.01, 0.01], [0.115, 0.895, 0, 0.004]],
  ...([[0.132, 0.03, 0.128, -0.005, 0.03], [0.264, 0.03, 0.259, -0.005, 0.01], [-0.305, 0.601, -0.335, 0.592, 0.03], [-0.236, 0.4, -0.24, 0.372, 0.01]] as const).map(([a, b, c, d, z]): Joint[] => [[a, b, z, 0.019], [c, d, z, 0.026]]),
];

/** The goat's own old gold in the clinic's light field: dark on it, or by night he was lost in its grey. */
const BRONZE: Rgba = hexColor("#7d4f17");

/** How much thicker his limbs are than the skeleton's: his shins were a pixel wide from the street. */
const THICK = 0.009;

const goat = (fr: Front, u: number, y: number, h: number, foot: number, color: Rgba, vine: Rgba): void => {
  const at = (l: readonly Joint[]): Joint[] => l.map(([x, v, z, r]) => [u + (x + 0.035) * h, y + v * h, z * h, (r + (r > 0.01 ? THICK : 0)) * h]);
  for (const l of GOAT) limb(fr, at(l), foot, color, 0.8, fr.gilded);
  for (const l of GOAT_GILT) limb(fr, at(l), foot + 0.01 * h, GILT, 0.8, fr.gilded);
  // The vine he climbs, its leaves by turns.
  const stem = [[-0.3, -0.03], [-0.37, 0.2], [-0.33, 0.42], [-0.38, 0.62], [-0.32, 0.86]] as const;
  limb(fr, at(stem.map(([x, v]) => [x, v, 0, 0.013])), foot, vine);
  for (const [k, [x, v]] of stem.entries()) if (k > 0) leaf(fr, u + (x + 0.035) * h, y + v * h, (k % 2 ? 1 : -1) * 0.8 + 1.57, 0.13 * h, foot, vine);
};

/** A vine's leaf from its stalk, `long` along the angle `turn`: a keel between two halves. */
const leaf = (fr: Front, u: number, y: number, turn: number, long: number, foot: number, color: Rgba): void => {
  const [c, s] = [Math.cos(turn) * long, Math.sin(turn) * long];
  limb(fr, [[u, y, 0.01, 0.003], [u + 0.45 * c, y + 0.45 * s, 0.012, 0.42 * long], [u + c, y + s, 0, 0.003]], foot, color, 0.35);
};

/** Leaves out from under the cartouche's edge, four to a side and one at its foot: each one's place round it (an angle from the right, up), its lean off that way and its length (of h / 2). */
const LEAVES = [[0.95, 0.35, 0.36], [0.4, -0.3, 0.36], [-0.12, 0.3, 0.33], [-0.72, -0.35, 0.4]] as const;
const garland = (fr: Front, u: number, y: number, s: number, foot: number, color: Rgba): void => {
  for (const side of [-1, 1] as const) for (const [t, lean, long] of LEAVES) {
    const turn = side > 0 ? t + lean : Math.PI - t - lean;
    leaf(fr, u + side * Math.cos(t) * 0.56 * s, y + Math.sin(t) * 0.7 * s, turn, long * s, foot, color);
  }
  leaf(fr, u, y - 0.68 * s, -Math.PI / 2, 0.28 * s, foot, color);
};

const dimmed = (c: Rgba, k: number): Rgba => [Math.min(c[0] * k, 1), Math.min(c[1] * k, 1), Math.min(c[2] * k, 1), c[3]];
/** How much of the stucco's light its ground and the shield's field have: the vision tells them from the carving by its shades and its pen, here a relief of one tone was lost on the wall. */
const DEPTH = { ground: 0.8, rich: 0.62, field: 0.13, stone: 1.08 } as const;

/** The cartouche with its middle at (u, y), as high as the vision's `h`. */
export const cartouche = (fr: Front, u: number, y: number, h: number, colors: FrontColors, rich: boolean, lite = false, before = 0): void => {
  const s = h / 2;
  const [a, b] = [0.4 * s, 0.52 * s];
  // A small one is a pale stone on a dark wall, or from across the square it was a lamp.
  const color = rich ? colors.stucco : dimmed(colors.stucco, 1.3);
  const [ground, field] = [dimmed(colors.stucco, rich ? DEPTH.rich : DEPTH.ground), dimmed(colors.stucco, rich ? DEPTH.stone : DEPTH.field)];
  // The ground: the skin's wavy edge, its rim rounded over; before the old string course, which cut it in two.
  const n = lite ? (rich ? 14 : 8) : rich ? 20 : 16;
  const base = CREST.stand + before;
  const edge = (k: number, out: number): Corner[] => Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const [c, q, f] = [Math.cos(t), Math.sin(t), 1 + 0.05 * Math.cos(4 * t)];
    return [u + Math.sign(c) * Math.abs(c) ** 0.8 * 0.64 * s * f * k, y + Math.sign(q) * Math.abs(q) ** 0.85 * 0.78 * s * f * k, out];
  });
  fr.shell(lite ? [edge(1, base + 0.09 * s), edge(0, base + 0.1 * s)] : [edge(1, 0), edge(1, base + 0.08 * s), edge(0.93, base + 0.11 * s), edge(0.4, base + 0.11 * s)], ground, true);
  const foot = base + 0.11 * s;
  if (lite) {
    cushion(fr, u, y, a * 1.12, b * 1.12, foot, 0.04 * s, GILT, n, 2, fr.gilded);
    cushion(fr, u, y, a, b, foot + 0.05 * s, 0.05 * s, field, n, 2, fr.clean);
    if (rich) garland(fr, u, y, s, base + 0.12 * s, color);
    if (rich) for (const l of [GOAT[2]!, GOAT[3]!, GOAT[6]!, GOAT[7]!, GOAT_GILT[0]!]) fr.ribbon(l.filter((_, i) => i % 2 === 0 || i === l.length - 1).map(([x, v, , r]) => [[u + (x + 0.035 - r - 0.012) * 1.72 * b, y + (v - 0.5) * 1.72 * b, foot + 0.14 * s], [u + (x + 0.035 + r + 0.012) * 1.72 * b, y + (v - 0.5) * 1.72 * b, foot + 0.14 * s]] as const), l === GOAT_GILT[0] ? GILT : BRONZE, false, fr.gilded);
    fr.keep("crest", u - 0.66 * s, u + 0.66 * s, y - 0.8 * s, y + 0.8 * s, 0, base + CREST.out * s);
    return;
  }
  const [sides, steps] = rich ? [20, 5] : [12, 3];
  cushion(fr, u, y, a * 0.97, b * 0.97, foot, 0.05 * s, field, sides, rich ? 2 : 3, rich ? fr.clean : undefined);
  const ring = (k: number, out: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + a * k * Math.cos((2 * i * Math.PI) / sides), y + b * k * Math.sin((2 * i * Math.PI) / sides), out]);
  fr.shell([ring(rich ? 1.15 : 1.1, foot), ring(1.04, foot + 0.08 * s), ring(0.97, foot + 0.02 * s)], GILT, true, fr.gilded);
  for (const l of [-1, 1] as const) {
    const p = (x: number, v: number): readonly [number, number] => [u + l * x * s, y + v * s];
    scroll(fr, p(0.52, 0.5), p(0.52, -0.46), { side: l < 0 ? 1 : -1, curl: 0.12 * s, bulge: 0.1 * s, wide: 0.085 * s, foot: foot - 0.02 * s, steps }, color);
  }
  // The shell over it, its ribs fanned, a gilt bead at their foot.
  const fan = (r: number, high: number): Corner[] => Array.from({ length: 13 }, (_, i) => {
    const t = Math.PI * (0.02 + (0.96 * i) / 12);
    return [u + Math.cos(t) * r * s, y + 0.68 * s + Math.sin(t) * r * s, base + 0.1 * s + (i % 2 ? 1 : 0.3) * high * s];
  });
  fr.shell([fan(0.05, 0.02), fan(0.2, 0.09), fan(0.26, 0.03)], color);
  cushion(fr, u, y + 0.69 * s, 0.055 * s, 0.055 * s, base + 0.14 * s, 0.05 * s, GILT, 8, 2, fr.gilded);
  if (rich) {
    goat(fr, u, y - 0.82 * b, 1.6 * b, foot + 0.05 * s, BRONZE, dimmed(color, 0.6));
    garland(fr, u, y, s, base + 0.06 * s, color);
  }
  else {
    // A rose of eight petals.
    fr.shell([0.37, 0.18].map((r, j) => Array.from({ length: 16 }, (_, i): Corner => [u + Math.cos((i * Math.PI) / 8) * r * s * (j || i % 2 ? 1 : 0.68), y + Math.sin((i * Math.PI) / 8) * r * s * (j || i % 2 ? 1 : 0.68), foot + (j ? 0.13 : 0.075) * s])), GILT, true, fr.gilded);
    cushion(fr, u, y, 0.11 * s, 0.11 * s, foot + 0.09 * s, 0.07 * s, GILT, 8, 2, fr.gilded);
  }
  const wide = CREST.plain * h;
  fr.keep("crest", u - wide, u + wide, y - CREST.down * h, y + CREST.up * h, 0, base + CREST.out * s);
};

/** A door the cartouche goes over: its opening's sides and what stands over it already ends; `cut`: a plate covers the panes it cut. */
export interface CrestDoor { readonly u0: number; readonly u1: number; readonly over: number; readonly cut?: boolean }

/** As big as there is room for, as near over the door's middle as the signs leave it, under the window over it; its place is held before the ledge, which breaks round it. */
export const crestOver = (fr: Front, d: CrestDoor, colors: FrontColors, lite: boolean): boolean => {
  const mid = (d.u0 + d.u1) / 2;
  for (const h of [0.94, 0.8, 0.68]) {
    const half = CREST.plain * h;
    const [up, down] = [CREST.up * h, CREST.down * h];
    for (let k = 0; k < 29; k++) {
      const u = mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05;
      const y = d.over + 0.04 + down;
      if (u - half < 0.1 || u + half > fr.w.length - 0.1 || !fr.taken.free(u - half, u + half, y - down, y + up, CREST.stand + CREST.out * h * 0.5)) continue;
      const plated = d.cut === true && u - half > d.u0 && u + half < d.u1;
      // The arches beside it have their feet so far in on their panes (`ARCH_FOOT`).
      const foot = plated ? 0.04 : 0;
      if (!fr.offGlass(u - half + foot, u + half - foot, y - down, y + up)) continue;
      // Nor over the sill of the window over it.
      if (fr.upper.some((g) => g.u0 - 0.25 < u + half && g.u1 + 0.25 > u - half && g.y0 - 0.12 < y + up && g.y1 > y - down)) continue;
      cartouche(fr, u, y, h, colors, false, lite);
      // It stands on a short shelf where the door is plain; its shell goes up between the feet of the arches beside it.
      if (plated) fr.box("crest", u - half - 0.14, u + half + 0.14, y - down - 0.03, y - down + 0.04, 0.2, dimmed(colors.stucco, 1.3), { faces: lite ? "" : "lrb" });
      fr.taken.hold({ what: "crest", u0: u - half - 0.02, u1: u + half + 0.02, y0: y - down, y1: plated ? Math.min(y + up, fr.ground[0]!.y1) : y + up, from: 0, to: 0.32 });
      return true;
    }
  }
  return false;
};
