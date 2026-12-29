import { type Rgba, hexColor } from "../../mesh-sink";
import { GILT, dimmed } from "./cartouche";
import type { Corner, Front } from "./front";
import { type Joint, cushion, limb, scroll } from "./relief";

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
  limb(fr, at(stem.map(([x, v]) => [x, v, 0, 0.013])), foot, vine, 0.8, fr.gilded);
};

/** The parts of the kit's cartouche in shares of s, half its height: the shield's halves; how wide the skin's edge goes; the shell. */
export const CLINIC_CREST = { shield: [0.4, 0.52], skin: [0.66, 0.8], shell: { at: 0.7, r: 0.26 }} as const;
/** Its own pale stone, by the kit's shades: the carving, the skin under it, the shield's field, the vine. It keeps its colour as the gilding does (`INSERT_MARK.gilt`): in the light the neons leave the stucco it was as grey as the wall. */
const STONES = { carved: hexColor("#ece3ea"), skin: hexColor("#b3a7ba"), field: hexColor("#978ca6"), vine: hexColor("#c4b7c8") } as const;
const GOLD: Rgba = dimmed(GILT, 0.92);

/** The scrolls on the right side, from and to: a C down the shield's side, an S over its shoulder, one under it. */
const SCROLLS = [
  { a: [0.55, 0.5], b: [0.55, -0.46], s: false, turn: 1, curl: 0.13, bulge: 0.1, wide: 0.085, up: 0.07 },
  { a: [0.17, 0.83], b: [0.5, 0.72], s: true, turn: -1, curl: 0.09, bulge: 0.05, wide: 0.066, up: 0.09 },
  { a: [0.12, -0.82], b: [0.5, -0.7], s: true, turn: 1, curl: 0.1, bulge: 0.05, wide: 0.07, up: 0.08 },
] as const;

/** The cartouche with its middle at (u, y), 2 `s` high, on a stone `base` out from the wall. */
export const clinicCrest = (fr: Front, u: number, y: number, s: number, base: number, lite: boolean): void => {
  const { shield, skin, shell } = CLINIC_CREST;
  const [a, b] = [shield[0] * s, shield[1] * s];
  const stone = STONES.carved;
  const n = lite ? 14 : 24;
  const edge = (k: number, out: number): Corner[] => Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const [c, q, w] = [Math.cos(t), Math.sin(t), lite ? 1 : 1 + 0.05 * Math.cos(4 * t)];
    return [u + Math.sign(c) * Math.abs(c) ** 0.8 * skin[0] * s * w * k, y + Math.sign(q) * Math.abs(q) ** 0.85 * skin[1] * s * w * k, out];
  });
  const foot = base + 0.07 * s;
  fr.shell(lite ? [edge(1, base + 0.03 * s), edge(0, foot)] : [edge(1, base), edge(0.97, base + 0.05 * s), edge(0.55, foot)], STONES.skin, true, fr.gilded);
  const sides = lite ? 12 : 20;
  cushion(fr, u, y, a * 0.98, b * 0.98, foot, 0.1 * s, STONES.field, sides, lite ? 2 : 3, fr.gilded);
  const ring = (k: number, out: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + a * k * Math.cos((2 * i * Math.PI) / sides), y + b * k * Math.sin((2 * i * Math.PI) / sides), out]);
  fr.shell(lite ? [ring(1.12, foot + 0.02 * s), ring(0.95, foot + 0.1 * s)] : [ring(1.11, foot), ring(1.02, foot + 0.08 * s), ring(0.94, foot + 0.04 * s)], GOLD, true, fr.gilded);
  for (const l of [-1, 1] as const) for (const c of lite ? SCROLLS.slice(0, 1) : SCROLLS) {
    const p = (q: readonly [number, number]): readonly [number, number] => [u + l * q[0] * s, y + q[1] * s];
    scroll(fr, p(c.a), p(c.b), { side: (l < 0 ? c.turn : -c.turn) as -1 | 1, s: c.s, curl: c.curl * s, bulge: c.bulge * s, wide: c.wide * s, foot: base + c.up * s, steps: lite ? 3 : 5, turns: 0.8 }, stone, fr.gilded);
  }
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
  fr.keep("crest", u - 0.74 * s, u + 0.74 * s, y - 0.92 * s, y + 0.92 * s, 0, base + 0.25 * s);
};
