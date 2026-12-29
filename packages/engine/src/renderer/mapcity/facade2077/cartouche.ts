import { type Rgba, hexColor } from "../../mesh-sink";
import type { FrontColors } from "./family";
import type { Corner, Front } from "./front";
import { cushion, scroll } from "./relief";

/**
 * The cartouche over a door (ADR-0143 P3a-3), as the vision's kit makes it (`kit/ornament/detale.js`, `koziol.js`): a shield on a
 * wavy ground, a gilt rim, scrolls and a shell round it, a gilt rose in it. The clinic's, with the goat of Lublin's arms, is
 * `clinic-crest.ts`.
 */
/** Old gold; its mark keeps it out of the one colour the neons paint a house in (`INSERT_MARK.gilt`). */
export const GILT: Rgba = hexColor("#d9a84e");
/** The whole of it to the vision's height h: half its width, over its middle and under it (shares of h); how far out over its foot (of h / 2) and how far that stands out, past the string course (m). */
export const CREST = { plain: 0.36, up: 0.48, down: 0.45, out: 0.3, stand: 0.13 } as const;

export const dimmed = (c: Rgba, k: number): Rgba => [Math.min(c[0] * k, 1), Math.min(c[1] * k, 1), Math.min(c[2] * k, 1), c[3]];
/** How much of the stucco's light its ground and the shield's field have: the vision tells them from the carving by its shades and its pen, here a relief of one tone was lost on the wall. */
const DEPTH = { ground: 0.8, field: 0.13 } as const;

/** The cartouche with its middle at (u, y), as high as the vision's `h`. */
export const cartouche = (fr: Front, u: number, y: number, h: number, colors: FrontColors, lite = false): void => {
  const s = h / 2;
  const [a, b] = [0.4 * s, 0.52 * s];
  // A small one is a pale stone on a dark wall, or from across the square it was a lamp.
  const color = dimmed(colors.stucco, 1.3);
  const [ground, field] = [dimmed(colors.stucco, DEPTH.ground), dimmed(colors.stucco, DEPTH.field)];
  // The ground: the skin's wavy edge, its rim rounded over; before the old string course, which cut it in two.
  const n = lite ? 8 : 16;
  const base = CREST.stand;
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
    fr.keep("crest", u - 0.66 * s, u + 0.66 * s, y - 0.8 * s, y + 0.8 * s, 0, base + CREST.out * s);
    return;
  }
  const [sides, steps] = [12, 3];
  cushion(fr, u, y, a * 0.97, b * 0.97, foot, 0.05 * s, field, sides, 3);
  const ring = (k: number, out: number): Corner[] => Array.from({ length: sides }, (_, i) => [u + a * k * Math.cos((2 * i * Math.PI) / sides), y + b * k * Math.sin((2 * i * Math.PI) / sides), out]);
  fr.shell([ring(1.1, foot), ring(1.04, foot + 0.08 * s), ring(0.97, foot + 0.02 * s)], GILT, true, fr.gilded);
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
  // A rose of eight petals.
  fr.shell([0.37, 0.18].map((r, j) => Array.from({ length: 16 }, (_, i): Corner => [u + Math.cos((i * Math.PI) / 8) * r * s * (j || i % 2 ? 1 : 0.68), y + Math.sin((i * Math.PI) / 8) * r * s * (j || i % 2 ? 1 : 0.68), foot + (j ? 0.13 : 0.075) * s])), GILT, true, fr.gilded);
  cushion(fr, u, y, 0.11 * s, 0.11 * s, foot + 0.09 * s, 0.07 * s, GILT, 8, 2, fr.gilded);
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
      cartouche(fr, u, y, h, colors, lite);
      // It stands on a short shelf where the door is plain; its shell goes up between the feet of the arches beside it.
      if (plated) fr.box("crest", u - half - 0.14, u + half + 0.14, y - down - 0.03, y - down + 0.04, 0.2, dimmed(colors.stucco, 1.3), { faces: lite ? "" : "lrb" });
      fr.taken.hold({ what: "crest", u0: u - half - 0.02, u1: u + half + 0.02, y0: y - down, y1: plated ? Math.min(y + up, fr.ground[0]!.y1) : y + up, from: 0, to: 0.32 });
      return true;
    }
  }
  return false;
};
