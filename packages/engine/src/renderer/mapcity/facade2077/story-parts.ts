import { paneMeta } from "../../../npr/toon-panes";
import { frameWallMeta } from "../facade-frame";
import { wallDecoded } from "../door-slots";
import { hexColor } from "../../mesh-sink";
import { hashes } from "./capsule";
import { tube } from "./crown-parts";
import type { FrontColors } from "./family";
import type { Front } from "./front";
import type { StoryDesign } from "./story";

/** What only the story's own buildings have on their fronts (ADR-0143, P3a-2): the ramen's flue, the window of Neon Koi kept lit. */

/** The kitchen's flue: its radius, how far out its middle stands (past the cornice) and its foot over the ledge (m). */
export const FLUE = { radius: 0.16, out: 0.7, over: 0.75 } as const;

/** A flue out of the kitchen's wall, up before the cornice and over the roof, on a bracket at every storey; a ring of light under its cowl. */
export const flue = (fr: Front, { u, over }: NonNullable<StoryDesign["flue"]>, colors: FrontColors, lite: boolean): void => {
  const [y0, y1] = [fr.f.ground + FLUE.over, fr.f.top - fr.f.b.base + over];
  const { radius: r, out } = FLUE;
  const n = lite ? 4 : 8;
  tube(fr, "flue", u, out, r, y0, y1 - 0.4, colors.light, n);
  tube(fr, "flue", u, out, r + 0.08, y1 - 0.3, y1, colors.dark, n, 0);
  if (lite) return;
  tube(fr, "glow", u, out, r + 0.02, y1 - 0.5, y1 - 0.42, colors.glow, n);
  // Its elbow into the wall, beside the frame of the window there.
  fr.box("flue", u - 0.14, u + 0.03, y0 - 0.02, y0 + 0.24, out, colors.metal);
  for (let y = y0 + 1.6; y < fr.f.eave - fr.f.b.base - 0.8; y += fr.f.storey) {
    fr.box("flue", u - 0.03, u + 0.03, y, y + 0.06, out - r, colors.dark, { faces: "lrtb" });
    tube(fr, "flue", u, out, r + 0.02, y - 0.04, y + 0.1, colors.dark, n);
  }
};

/**
 * A bay of the shader's own row whose shutter is up at night (`facadeGlass` pulls it over 0.8): the first out from the
 * wall's corner whose hash is far under that. Near the corner, for the hash's sine errs the more the larger its argument.
 */
export const openBay = (seed: number): number =>
  Array.from({ length: 41 }, (_, k) => (k % 2 ? -(k + 1) / 2 : k / 2)).find((c) => hashes(c, Math.fround(seed * 7)).every((h) => h < 0.5)) ?? 0;

/** How far before the wall the pane kept lit stands (m): past what a depth buffer confuses from across the street, behind the frames round it. */
export const PANE_OUT = 0.02;

/** The shop window over `u` again, a hair before the wall, painted as another bay whose shutter is up. */
export const openPane = (fr: Front, u: number): void => {
  const g = fr.ground.find((p) => !p.gate && p.u0 < u && p.u1 > u);
  if (!g) return;
  const { seed } = wallDecoded(fr.f, fr.w);
  // The bay of a shop window, its glass the middle nine tenths.
  const wide = fr.ground[1]!.u0 - fr.ground[0]!.u0;
  const shift = (openBay(seed) - Math.floor(u / wide)) * wide;
  const [a, b] = [g.u0 + shift, g.u1 + shift];
  fr.face([[g.u0, g.y0, PANE_OUT], [g.u1, g.y0, PANE_OUT], [g.u1, g.y1, PANE_OUT], [g.u0, g.y1, PANE_OUT]], [0, 0, 1], hexColor(fr.f.style.plaster), { uv: [[a, g.y0], [b, g.y0], [b, g.y1], [a, g.y1]], meta: frameWallMeta(fr.f, fr.w, false) });
  fr.keep("pane", g.u0, g.u1, g.y0, g.y1, 0, PANE_OUT);
};

/** Every whole window of a ground floor without shop fronts again, a hair before the wall, as a pane of the superstructures' kind (`npr/toon-panes.ts`) with one bar behind them all. */
export const lampPanes = (fr: Front, color: string): void => {
  const [r, g, b] = hexColor(color);
  for (const [k, p] of fr.ground.filter((q) => !q.gate && !q.cut).entries()) {
    const [mid, half] = [(p.u0 + p.u1) / 2, (p.u1 - p.u0) / 2];
    const { meta, alpha } = paneMeta({ half, high: p.y1 - p.y0, shape: "rect", room: "bar", lit: true, seed: 3 + k, bars: 1, transom: true, left: half + 1.2, right: half + 1.2, under: p.y0 });
    const high = p.y1 - p.y0;
    fr.face([[p.u0, p.y0, PANE_OUT], [p.u1, p.y0, PANE_OUT], [p.u1, p.y1, PANE_OUT], [p.u0, p.y1, PANE_OUT]], [0, 0, 1], [r, g, b, alpha], { uv: [[p.u0 - mid, 0], [p.u1 - mid, 0], [p.u1 - mid, high], [p.u0 - mid, high]], meta });
    fr.keep("pane", p.u0, p.u1, p.y0, p.y1, 0, PANE_OUT);
  }
};
