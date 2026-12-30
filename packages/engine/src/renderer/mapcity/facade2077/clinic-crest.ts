import { type Rgba, hexColor } from "../../mesh-sink";
import { GILT, dimmed } from "./cartouche";
import type { Corner, Front } from "./front";
import { type Joint, coil, cushion, limb } from "./relief";

/**
 * The cartouche between the drums of the clinic's portal (ADR-0143 P3a-3), piece by piece from the vision's kit
 * (`kit/ornament/detale.js`, `kartusz`; `koziol.js`): a pale skin with a wavy edge, an oval shield in a gilt rim, a big C scroll at
 * each side, an S scroll at each corner and a shell on top; in it the goat of Lublin's arms climbs a vine, carved in the stone,
 * his horns and hooves gilt.
 */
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


/** How far the carving stands out over the shield (shares of its height) and how much thicker his limbs are than the skeleton's: his shins were a pixel wide from the street. */
const GOAT_LOOK = { thick: 0.007, high: 0.75 } as const;

const goat = (fr: Front, u: number, y: number, h: number, foot: number, color: Rgba, vine: Rgba): void => {
  const at = (l: readonly Joint[]): Joint[] => l.map(([x, v, z, r]) => [u + (x + 0.035) * h, y + v * h, z * h, (r + (r > 0.01 ? GOAT_LOOK.thick : 0)) * h]);
  for (const l of GOAT) limb(fr, at(l), foot, color, GOAT_LOOK.high, fr.gilded);
  for (const l of GOAT_GILT) limb(fr, at(l), foot + 0.01 * h, GOLD, GOAT_LOOK.high, fr.gilded);
  const stem = [[-0.3, -0.03], [-0.37, 0.2], [-0.33, 0.42], [-0.38, 0.62], [-0.32, 0.86]] as const;
  limb(fr, at(stem.map(([x, v]) => [x, v, 0, 0.013])), foot, vine, 0.8, fr.dusky(DUSKY.vine));
};

/** The parts of the kit's cartouche in shares of s, half its height: the shield's halves; how wide the skin's edge goes; the shell. */
export const CLINIC_CREST = { shield: [0.4, 0.52], skin: [0.6, 0.78], shell: { at: 0.7, r: 0.29 } } as const;
/** Its own pale stone, by the kit's shades: the scrolls and the carving, the skin under them, the shield's field, the vine, a grey green: a plain grey took the blue of the sign beside it. It keeps its colour as the gilding does (`INSERT_MARK.gilt`): in the light the neons leave the stucco it was as grey as the wall. */
const STONES = { carved: hexColor("#d9c8f6"), skin: hexColor("#352c4e"), field: hexColor("#534a72"), vine: hexColor("#40483e") } as const;
/** How much of the light the neons leave on all of it the shield's field and the vine have, so the goat is read from across the street and no leaf shines. */
const DUSKY = { field: 0.82, vine: 0.7 } as const;
const GOLD: Rgba = dimmed(GILT, 0.92);

/** The big C at each side, its back to the shield and its two coils out past the skin, and the little one at each lower corner: a coil's middle and its radius, how wide its band is, how far over the wall's stone it lies (shares of s). */
const C = { at: 0.63, up: 0.42, r: 0.17, wide: 0.058, out: 0.12, low: { at: [0.33, -0.68], r: 0.12, wide: 0.046 } } as const;
/** How high a band stands over its foot, of its width: a flatter one than the kit's, or the ink filled the coils. */
const BAND = 0.55;

const scrolls = (fr: Front, u: number, y: number, s: number, base: number, lite: boolean): void => {
  const { at, up, r, wide, low } = C;
  for (const l of [-1, 1] as const) {
    const placed = (js: readonly Joint[]): Joint[] => js.map(([x, v, z, w]) => [u + l * x * s, y + v * s, z, w * s]);
    const n = lite ? 5 : 9;
    const [top, foot] = [coil(at, up, r, Math.PI, -1.2, wide, n), coil(at, -up, r, Math.PI, 1.2, wide, n)];
    limb(fr, placed([...top.reverse(), [at - r - 0.015, 0, 0, wide * 1.15], ...foot]), base + C.out * s, STONES.carved, BAND, fr.gilded);
    if (lite) continue;
    limb(fr, placed([[0.05, -0.64, 0, 0.03], ...coil(low.at[0], low.at[1], low.r, Math.PI / 2, -1.1, low.wide, 7)]), base + 0.14 * s, STONES.carved, BAND, fr.gilded);
    // A gilt knob in the eye of each big coil, and by the lower corner a leaf of the vine.
    for (const e of [-1, 1]) cushion(fr, u + l * at * s, y + e * up * s, 0.052 * s, 0.052 * s, base + 0.13 * s, 0.06 * s, GOLD, 5, 2, fr.gilded);
    const [lu, ly, o] = [u + l * 0.6 * s, y - 0.02 * s, base + 0.13 * s];
    const tip: Corner = [lu + l * 0.2 * s, ly + 0.03 * s, o - 0.03 * s];
    for (const [du, dy, k] of [[0.08, 0.1, 1.03], [0.08, -0.08, 0.97]] as const) fr.face([[lu, ly, o], [lu + l * du * s, ly + dy * s, o + 0.03 * s], tip, tip], [0, 0, 1], dimmed(STONES.vine, k), { meta: fr.dusky(DUSKY.vine) });
  }
  if (!lite) for (const [x, v] of [[0.64, -0.12], [0.71, -0.13], [0.67, -0.2]] as const) cushion(fr, u + x * s, y + v * s, 0.05 * s, 0.05 * s, base + 0.12 * s, 0.05 * s, GOLD, 5, 2, fr.gilded);
};

/** The cartouche with its middle at (u, y), 2 `s` high, on a stone `base` out from the wall. */
export const clinicCrest = (fr: Front, u: number, y: number, s: number, base: number, lite: boolean): void => {
  const { shield, skin, shell } = CLINIC_CREST;
  const [a, b] = [shield[0] * s, shield[1] * s];
  const stone = STONES.carved;
  const n = lite ? 14 : 22;
  const edge = (k: number, out: number): Corner[] => Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const [c, q, w] = [Math.cos(t), Math.sin(t), lite ? 1 : 1 + 0.06 * Math.cos(4 * t)];
    return [u + Math.sign(c) * Math.abs(c) ** 0.8 * skin[0] * s * w * k, y + Math.sign(q) * Math.abs(q) ** 0.85 * skin[1] * s * w * k, out];
  });
  const foot = base + 0.07 * s;
  fr.shell(lite ? [edge(1, base + 0.03 * s), edge(0, foot)] : [edge(1, base), edge(0.97, base + 0.05 * s), edge(0.6, foot)], STONES.skin, true, fr.gilded);
  const sides = lite ? 12 : 18;
  cushion(fr, u, y, a * 0.98, b * 0.98, foot, 0.1 * s, STONES.field, sides, lite ? 2 : 3, fr.dusky(DUSKY.field));
  const ring = (k: number, out: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + a * k * Math.cos((2 * i * Math.PI) / sides), y + b * k * Math.sin((2 * i * Math.PI) / sides), out]);
  // A phone's rim is flat, of one tone all round: rounded, its foot and its head were black.
  if (lite) fr.ribbon(ring(1.14, foot + 0.12 * s).map((p, i) => [ring(0.93, foot + 0.12 * s)[i]!, p] as const), GOLD, true, fr.gilded);
  else fr.shell([ring(1.12, foot + 0.035 * s), ring(1.03, foot + 0.075 * s), ring(0.94, foot + 0.05 * s)], GOLD, true, fr.gilded);
  scrolls(fr, u, y, s, base, lite);
  // The shell, its ribs fanned, a gilt bead at their foot.
  const m = lite ? 6 : 10;
  const fan = (r: number, high: number): Corner[] => Array.from({ length: m + 1 }, (_, i) => {
    const t = Math.PI * (0.02 + (0.96 * i) / m);
    return [u + Math.cos(t) * r * s, y + shell.at * s + Math.sin(t) * r * s, foot + (i % 2 ? 1 : 0.35) * high * s];
  });
  fr.shell([fan(0.05, 0.05), fan(shell.r * 0.8, 0.1), fan(shell.r, 0.03)], stone, false, fr.gilded);
  cushion(fr, u, y + (shell.at + 0.01) * s, 0.06 * s, 0.06 * s, foot + 0.06 * s, 0.05 * s, GOLD, 6, 2, fr.gilded);
  if (lite) {
    for (const l of [GOAT[2]!, GOAT[3]!, GOAT[6]!, GOAT[7]!, GOAT_GILT[0]!]) fr.ribbon(l.filter((_, i) => i % 2 === 0 || i === l.length - 1).map(([x, v, , r]) => [[u + (x + 0.035 - r - 0.012) * 1.72 * b, y + (v - 0.5) * 1.72 * b, foot + 0.14 * s], [u + (x + 0.035 + r + 0.012) * 1.72 * b, y + (v - 0.5) * 1.72 * b, foot + 0.14 * s]] as const), l === GOAT_GILT[0] ? GOLD : stone, false, fr.gilded);
  } else goat(fr, u, y - 0.84 * b, 1.66 * b, foot + 0.06 * s, stone, STONES.vine);
  fr.keep("crest", u - (C.at + C.r + C.wide) * s, u + (C.at + C.r + C.wide) * s, y - 0.98 * s, y + 1 * s, 0, base + 0.25 * s);
};
