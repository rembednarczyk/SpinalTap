import { type Rgba, hexColor } from "../../mesh-sink";
import type { FrontColors } from "./family";
import type { Corner, Front } from "./front";
import { type Joint, cushion, limb, scroll } from "./relief";

/**
 * The cartouche over a door (ADR-0143 P3a-3), as the vision's kit makes it (`kit/ornament/detale.js`, `koziol.js`): a shield on a
 * wavy ground, a gilt rim, scrolls and a shell round it. Over the clinic's portal the goat of Lublin's arms climbs a vine in it, his
 * horns and hooves gilt, between the two runs of a broken gable; on the other fronts a gilt rose.
 */
/** Yellower than the vision's #e0a850: by night a paint goes over to a wine house's from 1.085 of red over green on (`NEON_LOOK.house.red`), and the gold turned pink; under that it was olive. */
export const GILT: Rgba = hexColor("#f2dc3c");
/** The whole of it to the vision's height h: half its width with the gable's runs and without, over its middle and under it (shares of h); how far out over its foot (of h / 2) and how far that stands out, past the string course (m). */
export const CREST = { runs: 0.6, plain: 0.36, up: 0.48, down: 0.45, out: 0.3, stand: 0.13 } as const;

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

/** How much thicker his limbs are than the skeleton's: his shins were a pixel wide from the street. */
const THICK = 0.006;

const goat = (fr: Front, u: number, y: number, h: number, foot: number, color: Rgba): void => {
  const at = (l: readonly Joint[]): Joint[] => l.map(([x, v, z, r]) => [u + (x + 0.035) * h, y + v * h, z * h, (r + (r > 0.01 ? THICK : 0)) * h]);
  for (const l of GOAT) limb(fr, at(l), foot, color);
  for (const l of GOAT_GILT) limb(fr, at(l), foot + 0.01 * h, GILT);
  // The vine he climbs, its leaves by turns.
  const stem = [[-0.3, -0.03], [-0.37, 0.2], [-0.33, 0.42], [-0.38, 0.62], [-0.32, 0.86]] as const;
  limb(fr, at(stem.map(([x, v]) => [x, v, 0, 0.013])), foot, color);
  for (const [k, [x, v]] of stem.entries()) if (k > 0) leaf(fr, u + (x + 0.035) * h, y + v * h, (k % 2 ? 1 : -1) * 0.8 + 1.57, 0.13 * h, foot, k === 3 ? GILT : color);
};

/** A vine's leaf from its stalk, `long` along the angle `turn`: a keel between two halves. */
const leaf = (fr: Front, u: number, y: number, turn: number, long: number, foot: number, color: Rgba): void => {
  const [c, s] = [Math.cos(turn) * long, Math.sin(turn) * long];
  limb(fr, [[u, y, 0.01, 0.003], [u + 0.45 * c, y + 0.45 * s, 0.012, 0.42 * long], [u + c, y + s, 0, 0.003]], foot, color, 0.35);
};

/** One side of the broken gable, `l` its side: a stone run down and out from beside the shield's shoulder, thick as a cornice, a volute at its head. */
const run = (fr: Front, u: number, y: number, s: number, l: -1 | 1, foot: number, color: Rgba): void => {
  const way = [[0.76, 0.52], [0.9, 0.4], [0.94, 0.08], [0.96, -0.28], [1.01, -0.58], [1.1, -0.84]] as const;
  const [half, high] = [0.09 * s, 0.17 * s];
  fr.shell(way.map(([x, v], i): Corner[] => {
    const [p, q] = [way[Math.max(i - 1, 0)]!, way[Math.min(i + 1, way.length - 1)]!];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nx, ny] = [(l * -(q[1] - p[1]) / d) * half, ((q[0] - p[0]) / d) * half];
    const [cu, cy] = [u + l * x * s, y + v * s];
    return [[cu + nx, cy + ny, 0], [cu + nx, cy + ny, foot + high], [cu - nx, cy - ny, foot + 0.7 * high], [cu - nx, cy - ny, 0]];
  }), color, false, fr.carved);
  cushion(fr, u + l * 0.78 * s, y + 0.42 * s, 0.16 * s, 0.16 * s, foot + 0.1 * s, 0.12 * s, color, 8, 3);
};

const dimmed = (c: Rgba, k: number): Rgba => [Math.min(c[0] * k, 1), Math.min(c[1] * k, 1), Math.min(c[2] * k, 1), c[3]];
/** How much of the stucco's light its carving, its ground and the shield's field have: the vision tells them from the carving by its shades and its pen, here a relief of one tone was lost on the wall. */
const DEPTH = { stone: 1.3, ground: 0.95, field: 0.16 } as const;

/** The cartouche with its middle at (u, y), as high as the vision's `h`. */
export const cartouche = (fr: Front, u: number, y: number, h: number, colors: FrontColors, rich: boolean, lite = false): void => {
  const s = h / 2;
  const [a, b] = [0.4 * s, 0.52 * s];
  const color = dimmed(colors.stucco, DEPTH.stone);
  const [ground, field] = [dimmed(colors.stucco, DEPTH.ground), dimmed(colors.stucco, DEPTH.field)];
  // The ground: the skin's wavy edge, its rim rounded over; before the old string course, which cut it in two.
  const n = lite ? 8 : rich ? 28 : 16;
  const base = CREST.stand;
  const edge = (k: number, out: number): Corner[] => Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const [c, q, f] = [Math.cos(t), Math.sin(t), 1 + 0.07 * Math.cos(4 * t) - 0.04 * Math.cos(8 * t)];
    return [u + Math.sign(c) * Math.abs(c) ** 0.8 * 0.64 * s * f * k, y + Math.sign(q) * Math.abs(q) ** 0.85 * 0.78 * s * f * k, out];
  });
  fr.shell(lite ? [edge(1, 0), edge(1, base + 0.09 * s), edge(0, base + 0.1 * s)] : [edge(1, 0), edge(1, base + 0.08 * s), edge(0.93, base + 0.11 * s), edge(0.4, base + 0.11 * s)], ground, true, fr.carved);
  const foot = base + 0.11 * s;
  if (lite) {
    cushion(fr, u, y, a * 1.12, b * 1.12, foot, 0.04 * s, GILT, 8, 2);
    cushion(fr, u, y, a * 0.96, b * 0.96, foot + 0.05 * s, 0.05 * s, field, 8, 2);
    if (rich) for (const l of [GOAT[2]!, GOAT[3]!, GOAT[6]!, GOAT[7]!, GOAT_GILT[0]!]) fr.ribbon(l.filter((_, i) => i % 2 === 0 || i === l.length - 1).map(([x, v, , r]) => [[u + (x + 0.035 - r) * 1.72 * b, y + (v - 0.5) * 1.72 * b, foot + 0.14 * s], [u + (x + 0.035 + r) * 1.72 * b, y + (v - 0.5) * 1.72 * b, foot + 0.14 * s]] as const), l === GOAT_GILT[0] ? GILT : color, false, fr.carved);
    fr.keep("crest", u - 0.66 * s, u + 0.66 * s, y - 0.8 * s, y + 0.8 * s, 0, base + CREST.out * s);
    return;
  }
  const [sides, steps] = rich ? [20, 5] : [12, 3];
  cushion(fr, u, y, a * 0.97, b * 0.97, foot, 0.05 * s, field, sides, 3);
  const ring = (k: number, out: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + a * k * Math.cos((2 * i * Math.PI) / sides), y + b * k * Math.sin((2 * i * Math.PI) / sides), out]);
  fr.shell([ring(1.14, foot), ring(1.04, foot + 0.1 * s), ring(0.93, foot + 0.02 * s)], GILT, true, fr.carved);
  for (const l of [-1, 1] as const) {
    const p = (x: number, v: number): readonly [number, number] => [u + l * x * s, y + v * s];
    scroll(fr, p(0.52, 0.5), p(0.52, -0.46), { side: l < 0 ? 1 : -1, curl: 0.12 * s, bulge: 0.1 * s, wide: 0.06 * s, foot: foot - 0.02 * s, steps }, color);
    scroll(fr, p(0.17, 0.83), p(0.5, 0.72), { side: l < 0 ? 1 : -1, s: true, curl: 0.09 * s, bulge: 0.03 * s, wide: 0.05 * s, foot: foot - 0.01 * s, steps }, color);
    scroll(fr, p(0.12, -0.82), p(0.48, -0.7), { side: l < 0 ? -1 : 1, s: true, curl: 0.09 * s, bulge: 0.03 * s, wide: 0.05 * s, foot: foot - 0.02 * s, steps }, color);
    if (rich) run(fr, u, y, s, l, base, color);
  }
  // The shell over it, its ribs fanned, a gilt bead at their foot.
  const fan = (r: number, high: number): Corner[] => Array.from({ length: 13 }, (_, i) => {
    const t = Math.PI * (0.02 + (0.96 * i) / 12);
    return [u + Math.cos(t) * r * s, y + 0.68 * s + Math.sin(t) * r * s, base + 0.1 * s + (i % 2 ? 1 : 0.3) * high * s];
  });
  fr.shell([fan(0.05, 0.02), fan(0.2, 0.09), fan(0.26, 0.03)], color, false, fr.carved);
  cushion(fr, u, y + 0.69 * s, 0.055 * s, 0.055 * s, base + 0.14 * s, 0.05 * s, GILT, 8, 2);
  if (rich) goat(fr, u, y - 0.86 * b, 1.72 * b, foot + 0.05 * s, color);
  else {
    // A rose of eight petals.
    fr.shell([0.27, 0.14].map((r, j) => Array.from({ length: 16 }, (_, i): Corner => [u + Math.cos((i * Math.PI) / 8) * r * s * (j || i % 2 ? 1 : 0.68), y + Math.sin((i * Math.PI) / 8) * r * s * (j || i % 2 ? 1 : 0.68), foot + (j ? 0.13 : 0.075) * s])), GILT, true, fr.carved);
    cushion(fr, u, y, 0.11 * s, 0.11 * s, foot + 0.09 * s, 0.07 * s, GILT, 8, 2);
  }
  const wide = (rich ? CREST.runs : CREST.plain) * h;
  fr.keep("crest", u - wide, u + wide, y - CREST.down * h, y + CREST.up * h, 0, base + CREST.out * s);
};

/** A door the cartouche goes over: its opening's sides and what stands over it already ends. */
export interface CrestDoor { readonly u0: number; readonly u1: number; readonly over: number }

/** As big as there is room for, as near over the door's middle as the signs leave it, under the window over it; its place is held before the ledge, which breaks round it. */
export const crestOver = (fr: Front, d: CrestDoor, colors: FrontColors, rich: boolean, lite: boolean): boolean => {
  const mid = (d.u0 + d.u1) / 2;
  for (const h of rich ? [1.06, 0.94, 0.82, 0.7] : [0.94, 0.8, 0.68]) {
    const half = (rich ? CREST.runs : CREST.plain) * h;
    const [up, down] = [CREST.up * h, CREST.down * h];
    for (let k = 0; k < 29; k++) {
      const u = mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05;
      const y = d.over + 0.04 + down;
      if (u - half < 0.1 || u + half > fr.w.length - 0.1 || !fr.open(u - half, u + half, y - down, y + up, CREST.stand + CREST.out * h * 0.5)) continue;
      // Nor over the sill of the window over it.
      if (fr.upper.some((g) => g.u0 - 0.25 < u + half && g.u1 + 0.25 > u - half && g.y0 - 0.12 < y + up && g.y1 > y - down)) continue;
      cartouche(fr, u, y, h, colors, rich, lite);
      fr.taken.hold({ what: "crest", u0: u - half - 0.02, u1: u + half + 0.02, y0: y - down, y1: y + up, from: 0, to: 0.32 });
      return true;
    }
  }
  return false;
};
